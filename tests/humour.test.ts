import { describe, expect, test } from 'vitest'
import { createFlow, SCENE_MS, type FlowEvent, type Scene } from '../src/flow'
import { PHONE_KEYS } from '../src/input'
import { rankOf } from '../src/rank'
import { createDirector } from '../src/render/director'
import { FALL_MS, KNOCKS_MS, STEP_MS, TIMING } from '../src/sim/config'
import { createRide } from '../src/sim/ride'
import { makeRng } from '../src/sim/rng'
import { DEFAULT_SAVE } from '../src/storage'
import { LINES, RANKS, type LineKey } from '../src/text'

const setup = () => {
  const f = createFlow(DEFAULT_SAVE(), () => 1)
  f.ride = createRide({ seed: 1, delayMs: 400, pressOnce: false })
  const d = createDirector(makeRng(1))
  const tick = (ms: number) => { for (let t = 0; t < ms; t += STEP_MS) d.tick(STEP_MS) }
  const enter = (scene: Scene) => d.onEvent({ type: 'scene', scene }, f)
  return { f, d, tick, enter }
}
const lines = (k: LineKey): readonly string[] => LINES[k]

describe('he does not wait in silence', () => {
  test('nags for a call again and again while the phone is not picked up', () => {
    const { d, tick } = setup()
    expect(d.bubble).toBeNull()
    tick(TIMING.nag)
    const first = d.bubble
    expect(lines('idle')).toContain(first)
    tick(TIMING.nag * 2)
    expect(d.bubble).not.toBe(first)
  })

  test('chats in the tunnel only when nothing else is being said', () => {
    const { d, f, tick, enter } = setup()
    enter('RIDING')
    tick(TIMING.chat - 500)
    d.onEvent({ type: 'gold' }, f)
    tick(600)
    expect(lines('gold')).toContain(d.bubble)
    tick(TIMING.chat + 1000)
    expect(lines('chat')).toContain(d.bubble)
  })
})

describe('keys that do nothing', () => {
  test('each has its own answer on the title screen, and startles him', () => {
    const answers = new Set<string>()
    for (const k of PHONE_KEYS) {
      const { d, f } = setup()
      d.poke(k, f)
      expect(d.bubble, k).not.toBeNull()
      expect(d.fx.poke, k).toEqual({ age: 0, side: 0 })
      answers.add(d.bubble!)
    }
    // 4, 6 and 8 steer, so they share one.
    expect(answers.size).toBe(10)
  })

  test('in the tunnel they never talk over him, and steering keys say nothing', () => {
    const { d, f, enter, tick } = setup()
    enter('RIDING')
    const said = d.bubble
    d.poke('5', f)
    expect(d.bubble).toBe(said)
    tick(1500)
    d.poke('4', f)
    expect(d.bubble).toBeNull()
    d.poke('5', f)
    expect(lines('key5')).toContain(d.bubble)
  })
})

describe('jokes in more than one beat', () => {
  test('over the edge: first he notices, then he falls', () => {
    const { d, f, tick } = setup()
    d.onEvent({ type: 'fall', index: 0, lives: 2 }, f)
    expect(lines('fallHang')).toContain(d.bubble)
    tick(TIMING.hang)
    expect(lines('fall')).toContain(d.bubble)
    expect(TIMING.hang).toBeLessThan(FALL_MS / 2)
  })

  test('at the glass: knock, oops, tongue', () => {
    const { d, tick, enter } = setup()
    enter('KNOCK_SCREEN')
    expect(lines('knock')).toContain(d.bubble)
    tick(TIMING.oops)
    expect(lines('smash')).toContain(d.bubble)
    tick(TIMING.taunt - TIMING.oops)
    expect(lines('knockDelay')).toContain(d.bubble)
    expect(KNOCKS_MS.at(-1)).toBeLessThan(TIMING.oops)
    expect(SCENE_MS.KNOCK_SCREEN - TIMING.taunt).toBeGreaterThanOrEqual(2000)
  })

  test('with the stone: joy, then his foot', () => {
    const { d, tick, enter } = setup()
    enter('TREASURE')
    expect(lines('treasure')).toContain(d.bubble)
    tick(TIMING.drop)
    expect(lines('treasureOops')).toContain(d.bubble)
  })

  test('a new scene drops what was still to be said', () => {
    const { d, tick, enter } = setup()
    enter('KNOCK_SCREEN')
    enter('RESULT')
    tick(TIMING.taunt)
    expect(lines('bye')).toContain(d.bubble)
  })
})

test('he notices the same rock twice, and a run of good dodges', () => {
  const { d, f } = setup()
  const hit: FlowEvent = { type: 'hit', kind: 'left', practice: false, lives: 2 }
  d.onEvent(hit, f)
  d.onEvent(hit, f)
  expect(lines('again')).toContain(d.bubble)
  for (let i = 0; i < 5; i++) d.onEvent({ type: 'dodge', kind: 'top' }, f)
  expect(lines('proud')).toContain(d.bubble)
})

test('every end has a title of honour', () => {
  const end = (status: 'dead' | 'finished', score: number, lives: number) => rankOf({ status, score, lives })
  expect([end('dead', 0, 0), end('dead', 300, 0), end('dead', 900, 0)]).toEqual([RANKS.lost, RANKS.lostFar, RANKS.lostNear])
  expect([end('finished', 2000, 1), end('finished', 2000, 2), end('finished', 2000, 3)]).toEqual([RANKS.won1, RANKS.won2, RANKS.won3])
})
