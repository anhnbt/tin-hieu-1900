import { describe, expect, test } from 'vitest'
import { call, createFlow, pause, press, release, setDelay, stepFlow, type Flow, type FlowEvent } from '../src/flow'
import { STEP_MS } from '../src/sim/config'
import { DEFAULT_SAVE } from '../src/storage'
import { perfectPlan } from './helpers'

function start(save = DEFAULT_SAVE()): Flow {
  let seed = 0
  return createFlow(save, () => ++seed)
}
function wait(f: Flow, ms: number): FlowEvent[] {
  const events: FlowEvent[] = []
  for (let t = 0; t < ms; t += STEP_MS) events.push(...stepFlow(f))
  return events
}
const scenes = (events: FlowEvent[]) => events.flatMap((e) => (e.type === 'scene' ? [e.scene] : []))

/** From IDLE into the tunnel, without skipping. */
function toRide(f: Flow): Flow {
  call(f)
  wait(f, 9500)
  expect(f.scene).toBe('RIDING')
  return f
}
function playPerfectly(f: Flow): FlowEvent[] {
  const plan = perfectPlan(f.ride!)
  const events: FlowEvent[] = []
  while (f.scene === 'RIDING') {
    const now = f.ride!.timeMs
    for (const p of plan) {
      if (p.t < now || p.t >= now + STEP_MS) continue
      if (p.input.type === 'down') press(f, p.input.action)
      else release(f, p.input.action)
    }
    events.push(...stepFlow(f))
  }
  return events
}

describe('scenes', () => {
  test('nothing happens before the call', () => {
    const f = start()
    press(f, 'left')
    expect(wait(f, 3000)).toEqual([])
    expect(f.scene).toBe('IDLE')
  })

  test('the call leads through dialling, on air and the map into the tunnel', () => {
    const f = start()
    call(f)
    expect(scenes(wait(f, 2490))).toEqual(['DIALING'])
    expect(scenes(wait(f, 20))).toEqual(['ON_AIR'])
    expect(scenes(wait(f, 2000))).toEqual(['MAP'])
    expect(f.ride!.track.forks).toHaveLength(4)
    expect(scenes(wait(f, 5000))).toEqual(['RIDING'])
  })

  test('doing nothing ends at the window knock, then the result', () => {
    const f = toRide(start())
    expect(scenes(wait(f, 80000))).toEqual(['KNOCK_SCREEN', 'RESULT'])
  })

  test('a perfect ride ends at the treasure, then the result', () => {
    const f = toRide(start())
    expect(scenes(playPerfectly(f))).toEqual(['TREASURE'])
    expect(scenes(wait(f, 4010))).toEqual(['RESULT'])
  })

  test('calling again goes straight to a new map', () => {
    const f = toRide(start())
    const first = f.ride!.track
    wait(f, 80000)
    call(f)
    expect(scenes(wait(f, 10))).toEqual(['MAP'])
    expect(f.ride!.track).not.toEqual(first)
    expect(f.ride!.lives).toBe(3)
  })

  test('the call button does nothing in the middle of a call', () => {
    const f = toRide(start())
    call(f)
    wait(f, 100)
    expect(f.scene).toBe('RIDING')
  })
})

describe('skipping', () => {
  test('works only after half a second, with any key', () => {
    const f = start()
    call(f)
    wait(f, 400)
    press(f, null)
    wait(f, 10)
    expect(f.scene).toBe('DIALING')
    wait(f, 100)
    press(f, null)
    wait(f, 10)
    expect(f.scene).toBe('ON_AIR')
  })

  test('the key that skips never becomes a command in the tunnel', () => {
    const f = start({ ...DEFAULT_SAVE(), delay: 'cable' })
    call(f)
    wait(f, 5100)
    expect(f.scene).toBe('MAP')
    press(f, 'left')
    for (let t = 0; t < 1000; t += STEP_MS) {
      stepFlow(f)
      if (t === 500) release(f, 'left')
      if (f.scene === 'RIDING') expect(f.ride!.pose).toBe('sit')
    }
    expect(f.scene).toBe('RIDING')
  })
})

describe('pause', () => {
  test('stops the cart, forgets held keys and goes on with any key', () => {
    const f = toRide(start({ ...DEFAULT_SAVE(), delay: 'cable' }))
    press(f, 'left')
    wait(f, 200)
    expect(f.ride!.pose).toBe('left')
    pause(f)
    const { trackMs } = f.ride!
    expect(wait(f, 60000)).toEqual([{ type: 'paused' }])
    expect(f.ride!.trackMs).toBe(trackMs)
    press(f, 'right')
    expect(wait(f, 100)).toEqual([{ type: 'resumed' }])
    expect(f.ride!.pose).toBe('sit')
    expect(f.ride!.trackMs).toBe(trackMs + 100)
  })

  test('drops presses still on the line', () => {
    const f = toRide(start())
    press(f, 'left')
    wait(f, 100)
    pause(f)
    press(f, null)
    wait(f, 1000)
    expect(f.ride!.pose).toBe('sit')
  })

  test('is only for the tunnel', () => {
    const f = start()
    call(f)
    pause(f)
    expect(f.paused).toBe(false)
  })
})

describe('records', () => {
  test('are kept per line and only go up', () => {
    const f = toRide(start())
    playPerfectly(f)
    const best = f.ride!.score
    expect(f.save.best).toEqual({ cable: 0, phone: best, busy: 0 })
    expect(f.newBest).toBe(true)
    wait(f, 4010)
    call(f)
    wait(f, 90000)
    expect(f.scene).toBe('RESULT')
    expect(f.save.best.phone).toBe(best)
    expect(f.newBest).toBe(false)
  })

  test('zero points are no record', () => {
    const f = toRide(start())
    f.ride!.lives = 0
    f.ride!.status = 'dead'
    f.ride!.score = 0
    wait(f, 20)
    expect(f.newBest).toBe(false)
  })

  test('dodged kinds are learned and hints follow what was known at the start', () => {
    const f = toRide(start({ ...DEFAULT_SAVE(), learned: ['top'] }))
    expect(f.hints).toEqual(['left', 'right'])
    playPerfectly(f)
    expect([...f.save.learned].sort()).toEqual(['left', 'right', 'top'])
    expect(f.hints).toEqual(['left', 'right'])
  })

  test('the line can change only between calls', () => {
    const f = start()
    setDelay(f, 'busy')
    toRide(f)
    expect(f.ride!.opts.delayMs).toBe(750)
    setDelay(f, 'cable')
    expect(f.save.delay).toBe('busy')
  })
})
