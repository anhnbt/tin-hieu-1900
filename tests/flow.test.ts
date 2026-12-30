import { describe, expect, test } from 'vitest'
import { bestOf, call, choose, createFlow, played, pause, press, release, setDelay, stepFlow, type Flow, type FlowEvent, SCENE_MS } from '../src/flow'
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
  wait(f, 2500)
  choose(f, 'cart')
  wait(f, 7000)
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
    expect(scenes(wait(f, 20))).toEqual(['MENU'])
    expect(scenes(wait(f, 20000))).toEqual([])
    choose(f, 'cart')
    expect(scenes(wait(f, 10))).toEqual(['ON_AIR'])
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
    expect(scenes(wait(f, SCENE_MS.TREASURE + 10))).toEqual(['RESULT'])
  })

  test('calling again goes back to the menu, then to a new map', () => {
    const f = toRide(start())
    const first = f.ride!.track
    wait(f, 80000)
    call(f)
    expect(scenes(wait(f, 10))).toEqual(['MENU'])
    choose(f, 'cart')
    wait(f, 2010)
    expect(f.scene).toBe('MAP')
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
    expect(f.scene).toBe('MENU')
  })

  test('the key that skips never becomes a command in the tunnel', () => {
    const f = start({ ...DEFAULT_SAVE(), delay: 'cable' })
    call(f)
    wait(f, 2510)
    choose(f, 'cart')
    wait(f, 2600)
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
    wait(f, SCENE_MS.TREASURE + 10)
    call(f)
    choose(f, 'cart')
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

describe('going on after a pause is fair', () => {
  const lines = ['cable', 'phone', 'busy'] as const
  for (const delay of lines) {
    test.each([100, 300, 600, 900])(`${delay}: paused %i ms before an obstacle, pressing again saves the life`, (before) => {
      const f = toRide(start({ ...DEFAULT_SAVE(), delay }))
      const ride = f.ride!
      ride.track.items = [{ at: 5000, lead: 2600, kind: 'top', practice: false, segment: 0 }]
      while (ride.trackMs < 5000 - before) stepFlow(f)
      pause(f)
      press(f, null)
      wait(f, 250)
      press(f, 'duck')
      wait(f, 3000)
      expect(ride.lives).toBe(3)
    })

    test(`${delay}: paused at the end of a fork, the whole choice comes back`, () => {
      const f = toRide(start({ ...DEFAULT_SAVE(), delay }))
      const ride = f.ride!
      ride.track.items = []
      const fork = ride.track.forks[0]
      while (ride.trackMs < fork.at - 100) stepFlow(f)
      ride.switchDir = fork.correct === 'left' ? 'right' : 'left'
      pause(f)
      press(f, null)
      wait(f, 400)
      press(f, fork.correct)
      wait(f, 3500)
      expect([ride.nextFork, ride.lives]).toEqual([1, 3])
    })
  }

  test('a pause away from forks does not move the cart back', () => {
    const f = toRide(start())
    wait(f, 1000)
    const at = f.ride!.trackMs
    pause(f)
    press(f, null)
    expect(f.ride!.trackMs).toBe(at)
  })
})

describe('settings changed at an odd time', () => {
  test('one-press mode works in the ride that is already going', () => {
    const f = toRide(start())
    f.save.pressOnce = true
    stepFlow(f)
    expect(f.ride!.opts.pressOnce).toBe(true)
  })

  test('a new record belongs to the line it was made on', () => {
    const f = start()
    f.scene = 'RESULT'
    f.newBest = true
    setDelay(f, 'cable')
    expect(f.newBest).toBe(false)
  })
})

describe('the ostrich', () => {
  function toRun(save = DEFAULT_SAVE()): Flow {
    const f = start(save)
    call(f)
    wait(f, 2510)
    choose(f, 'ostrich')
    wait(f, 10)
    expect(f.scene).toBe('RUNNING')
    return f
  }

  test('the page for friends has no menu and stops after one junction', () => {
    const f = createFlow(DEFAULT_SAVE(), () => 1, { games: ['ostrich'], short: true })
    call(f)
    expect(scenes(wait(f, 2600))).toEqual(['DIALING', 'RUNNING'])
    f.run!.legs[0].length = 0
    while (f.run!.status !== 'junction') stepFlow(f)
    wait(f, 600)
    const { exits, correct } = f.run!.maze.junctions[0]
    press(f, null, exits.find((d) => d !== correct)!)
    expect(scenes(wait(f, 4000))).toEqual(['RESULT'])
    expect(f.newBest).toBe(false)
    call(f)
    expect(scenes(wait(f, 10))).toEqual(['RUNNING'])
  })

  test('is only chosen in the menu', () => {
    const f = start()
    choose(f, 'ostrich')
    expect(f.scene).toBe('IDLE')
    expect(toRun().game).toBe('ostrich')
  })

  test('doing nothing ends at the glass, then the result', () => {
    const f = toRun()
    expect(scenes(wait(f, 200000))).toEqual(['KNOCK_SCREEN', 'RESULT'])
  })

  test('arriving leads to the goal and keeps its own record', () => {
    const f = toRun()
    f.run!.status = 'finished'
    f.run!.score = 700
    // A finished run gives no more events; the flow still moves on.
    expect(scenes(wait(f, SCENE_MS.GOAL + 20))).toEqual(['GOAL', 'RESULT'])
    expect([f.newBest, bestOf(f).phone, f.save.best.phone, played(f).score]).toEqual([true, 700, 0, 700])
  })

  test('a pause stops the road and drops what is on the line', () => {
    const f = toRun()
    wait(f, 500)
    press(f, null, 'left')
    wait(f, 100)
    pause(f)
    const { legMs } = f.run!
    wait(f, 5000)
    expect(f.run!.legMs).toBe(legMs)
    press(f, 'left', 'left')
    wait(f, 1000)
    expect([f.paused, f.run!.lane]).toEqual([false, 1])
  })
})

describe('the climb', () => {
  const toClimb = () => {
    const f = start()
    call(f)
    wait(f, 2510)
    choose(f, 'rope')
    wait(f, 10)
    expect(f.scene).toBe('CLIMBING')
    return f
  }

  test('to the top, a record of its own, and back to the menu', () => {
    const f = toClimb()
    f.climb!.rows.length = 0
    expect(scenes(wait(f, 60000))).toEqual(['GOAL', 'RESULT'])
    expect([f.newBest, bestOf(f).phone, f.save.bestClimb.phone, f.save.best.phone, f.save.bestRun.phone]).toEqual([true, 1400, 1400, 0, 0])
    call(f)
    wait(f, 10)
    expect(f.scene).toBe('MENU')
  })

  test('hanging still ends at the window', () => {
    expect(scenes(wait(toClimb(), 90000))).toEqual(['KNOCK_SCREEN', 'RESULT'])
  })

  test('the keys of the phone move him, other keys do not, and a pause forgets what was on its way', () => {
    const f = toClimb()
    f.climb!.rows.length = 0
    press(f, 'left', 'left')
    press(f, null, 'map')
    wait(f, 450)
    expect(f.climb!.rope).toBe(0)
    press(f, 'right', 'right')
    wait(f, 100)
    pause(f)
    wait(f, 1000)
    press(f, null)
    wait(f, 1000)
    expect([f.paused, f.climb!.rope]).toEqual([false, 0])
  })
})
