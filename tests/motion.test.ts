import { describe, expect, test } from 'vitest'
import { createFlow } from '../src/flow'
import { createDirector } from '../src/render/director'
import { back, chance, easeOut, span } from '../src/render/ease'
import { routeUpTo } from '../src/render/way'
import { chosenDir, createRide, pendingAction, stepRide, type Ride } from '../src/sim/ride'
import { makeRng } from '../src/sim/rng'
import { DEFAULT_SAVE } from '../src/storage'

const ride = (delayMs = 400) => createRide({ seed: 1, delayMs, pressOnce: false })
const steps = (r: Ride, ms: number) => { for (let t = 0; t < ms; t += 10) stepRide(r, []) }

describe('a press shows before the line delivers it', () => {
  test('the action is pending until it arrives, also after a quick tap', () => {
    const r = ride()
    expect(pendingAction(r)).toBeNull()
    stepRide(r, [{ type: 'down', action: 'duck' }, { type: 'up', action: 'duck' }])
    expect(pendingAction(r)).toBe('duck')
    expect(r.pose).toBe('sit')
    steps(r, 400)
    expect(pendingAction(r)).toBeNull()
    expect(r.pose).toBe('duck')
  })

  test('the newest press wins, and letting go alone is nothing pending', () => {
    const r = ride()
    stepRide(r, [{ type: 'down', action: 'left' }])
    stepRide(r, [{ type: 'down', action: 'right' }])
    expect(pendingAction(r)).toBe('right')
    const s = ride()
    stepRide(s, [{ type: 'up', action: 'left' }])
    expect(pendingAction(s)).toBeNull()
  })

  test('without delay nothing is ever pending', () => {
    const r = ride(0)
    stepRide(r, [{ type: 'down', action: 'left' }])
    expect(pendingAction(r)).toBeNull()
    expect(r.pose).toBe('left')
  })

  test('at a fork the way just pressed counts at once; ducking does not', () => {
    const r = ride(750)
    r.trackMs = r.track.forks[0].windowAt
    r.nextItem = r.track.items.findIndex((i) => i.segment === 1)
    r.switchDir = 'left'
    expect(chosenDir(r)).toBe('left')
    stepRide(r, [{ type: 'down', action: 'right' }, { type: 'down', action: 'duck' }])
    expect(r.switchDir).toBe('left')
    expect(chosenDir(r)).toBe('right')
  })
})

describe('timing', () => {
  test('a span runs from 0 to 1 and stays there', () => {
    expect([span(-5, 0, 100), span(50, 0, 100), span(500, 0, 100), span(150, 100, 100)]).toEqual([0, 0.5, 1, 0.5])
  })

  test('curves start at 0 and end at 1; only `back` goes over', () => {
    for (const f of [easeOut, back]) {
      expect(f(0)).toBeCloseTo(0)
      expect(f(1)).toBeCloseTo(1)
    }
    expect(back(0.7)).toBeGreaterThan(1)
    expect(easeOut(0.7)).toBeLessThan(1)
  })
})

test('scattered bits are spread evenly, not in clumps', () => {
  for (const salt of [1, 3, 6, 8]) {
    const tenths = new Array(10).fill(0)
    for (let i = 0; i < 50; i++) tenths[Math.floor(chance(i, salt) * 10)]++
    expect(Math.min(...tenths)).toBeGreaterThan(0)
    expect(Math.max(...tenths)).toBeLessThan(13)
  }
})

test('the way on the map grows along its own corners', () => {
  const way: [number, number][] = [[0, 0], [10, 0], [10, 30]]
  expect(routeUpTo(way, 0)).toEqual([[0, 0]])
  expect(routeUpTo(way, 0.5)).toEqual([[0, 0], [10, 0], [10, 10]])
  expect(routeUpTo(way, 1)).toEqual(way)
})

test('events leave a trace that ages with the game and starts anew with a scene', () => {
  const f = createFlow(DEFAULT_SAVE(), () => 1)
  f.ride = ride()
  const d = createDirector(makeRng(1))
  expect(d.fx).toEqual({})
  f.ride.pose = 'left'
  d.onEvent({ type: 'gold' }, f)
  d.onEvent({ type: 'hit', kind: 'right', practice: false, lives: 2 }, f)
  d.tick(100)
  expect(d.fx.gold).toEqual({ age: 100, side: -1 })
  expect(d.fx.hit).toEqual({ age: 100, side: 1 })
  expect(d.fx.lost).toEqual({ age: 100, side: 2 })
  d.onEvent({ type: 'hit', kind: 'top', practice: true, lives: 2 }, f)
  expect(d.fx.hit).toEqual({ age: 0, side: 0 })
  expect(d.fx.lost?.age).toBe(100)
  d.onEvent({ type: 'scene', scene: 'RESULT' }, f)
  expect(d.fx).toEqual({})
})
