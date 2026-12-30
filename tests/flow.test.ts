import { describe, expect, test } from 'vitest'
import { again, begin, bestOf, choose, createFlow, played, pause, press, release, takeInvite, setDelay, stepFlow, type Flow, type FlowEvent, SCENE_MS } from '../src/flow'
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
  begin(f)
  choose(f, 'cart')
  wait(f, SCENE_MS.ON_AIR + SCENE_MS.MAP)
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

  test('playing leads through the menu, on air and the map into the tunnel', () => {
    const f = start()
    begin(f)
    expect(scenes(wait(f, 10))).toEqual(['MENU'])
    expect(scenes(wait(f, 20000))).toEqual([])
    choose(f, 'cart')
    expect(scenes(wait(f, 10))).toEqual(['ON_AIR'])
    expect(scenes(wait(f, SCENE_MS.ON_AIR))).toEqual(['MAP'])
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

  test('another game is chosen in the menu, and gets a new map', () => {
    const f = toRide(start())
    const first = f.ride!.track
    wait(f, 80000)
    begin(f)
    expect(scenes(wait(f, 10))).toEqual(['MENU'])
    choose(f, 'cart')
    wait(f, SCENE_MS.ON_AIR + 10)
    expect(f.scene).toBe('MAP')
    expect(f.ride!.track).not.toEqual(first)
    expect(f.ride!.lives).toBe(3)
  })

  test('the buttons do nothing in the middle of a game', () => {
    const f = toRide(start())
    begin(f)
    again(f)
    takeInvite(f)
    wait(f, 100)
    expect(f.scene).toBe('RIDING')
  })

  test('playing again skips the menu: the cart opens a new map, the others start at once', () => {
    const f = toRide(start())
    const first = f.ride!.track
    wait(f, 80000)
    again(f)
    expect(scenes(wait(f, 10))).toEqual(['MAP'])
    expect(f.ride!.track).not.toEqual(first)
    for (const [game, scene] of [['ostrich', 'RUNNING'], ['rope', 'CLIMBING']] as const) {
      f.scene = 'RESULT'
      f.game = game
      again(f)
      expect(scenes(wait(f, 10))).toEqual([scene])
    }
  })
})

describe('skipping', () => {
  test('works only after half a second, with any key', () => {
    const f = start()
    begin(f)
    choose(f, 'cart')
    wait(f, 400)
    press(f, null)
    wait(f, 10)
    expect(f.scene).toBe('ON_AIR')
    wait(f, 100)
    press(f, null)
    wait(f, 10)
    expect(f.scene).toBe('MAP')
  })

  test('the key that skips never becomes a command in the tunnel', () => {
    const f = start({ ...DEFAULT_SAVE(), delay: 'cable' })
    begin(f)
    wait(f, 10)
    choose(f, 'cart')
    wait(f, SCENE_MS.ON_AIR + 600)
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
    begin(f)
    pause(f)
    expect(f.paused).toBe(false)
  })
})

describe('records', () => {
  test('are kept per line and only go up', () => {
    const f = toRide(start({ ...DEFAULT_SAVE(), delay: 'phone' }))
    playPerfectly(f)
    const best = f.ride!.score
    expect(f.save.best).toEqual({ cable: 0, phone: best, busy: 0 })
    expect(f.newBest).toBe(true)
    wait(f, SCENE_MS.TREASURE + 10)
    begin(f)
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
    setDelay(f, 'phone')
    expect(f.newBest).toBe(false)
  })
})

describe('the ostrich', () => {
  function toRun(save = DEFAULT_SAVE()): Flow {
    const f = start(save)
    begin(f)
    wait(f, 10)
    choose(f, 'ostrich')
    wait(f, 10)
    expect(f.scene).toBe('RUNNING')
    return f
  }

  test('the page for friends has no menu and stops after one junction', () => {
    const f = createFlow(DEFAULT_SAVE(), () => 1, { games: ['ostrich'], short: true })
    begin(f)
    expect(scenes(wait(f, 100))).toEqual(['RUNNING'])
    f.run!.legs[0].length = 0
    while (f.run!.status !== 'junction') stepFlow(f)
    wait(f, 600)
    const { exits, correct } = f.run!.maze.junctions[0]
    press(f, null, exits.find((d) => d !== correct)!)
    expect(scenes(wait(f, 4000))).toEqual(['RESULT'])
    expect(f.newBest).toBe(false)
    again(f)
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
    expect([f.newBest, bestOf(f).cable, f.save.best.cable, played(f).score]).toEqual([true, 700, 0, 700])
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
  const toClimb = (save = DEFAULT_SAVE()) => {
    const f = start(save)
    begin(f)
    wait(f, 10)
    choose(f, 'rope')
    wait(f, 10)
    expect(f.scene).toBe('CLIMBING')
    return f
  }

  test('to the top, a record of its own, and back to the menu', () => {
    const f = toClimb()
    f.climb!.rows.length = 0
    expect(scenes(wait(f, 60000))).toEqual(['GOAL', 'RESULT'])
    expect([f.newBest, bestOf(f).cable, f.save.bestClimb.cable, f.save.best.cable, f.save.bestRun.cable]).toEqual([true, 1400, 1400, 0, 0])
    begin(f)
    wait(f, 10)
    expect(f.scene).toBe('MENU')
  })

  test('hanging still ends at the window', () => {
    expect(scenes(wait(toClimb(), 90000))).toEqual(['KNOCK_SCREEN', 'RESULT'])
  })

  test('the keys of the phone move him, other keys do not, and a pause forgets what was on its way', () => {
    const f = toClimb({ ...DEFAULT_SAVE(), delay: 'phone' })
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

describe('the invitation to the old line', () => {
  const win = (save = DEFAULT_SAVE()) => {
    const f = start(save)
    begin(f)
    choose(f, 'rope')
    wait(f, 10)
    f.climb!.status = 'finished'
    wait(f, SCENE_MS.GOAL + 30)
    expect(f.scene).toBe('RESULT')
    return f
  }

  test('comes once, after the first win without delay', () => {
    const f = win()
    expect([f.invited, f.save.invited]).toEqual([true, true])
    again(f)
    expect(f.invited).toBe(false)
    expect(win(f.save).invited).toBe(false)
  })

  test('does not come with a delay, or after losing', () => {
    expect(win({ ...DEFAULT_SAVE(), delay: 'phone' }).invited).toBe(false)
    const f = toRide(start())
    wait(f, 80000)
    expect([f.scene, f.invited, f.save.invited]).toEqual(['RESULT', false, false])
  })

  test('taken, the same game starts with the delay of the old days', () => {
    const f = win()
    takeInvite(f)
    wait(f, 10)
    expect([f.scene, f.save.delay, f.climb!.opts.delayMs, f.invited]).toEqual(['CLIMBING', 'phone', 400, false])
  })

  test('is gone once a line is chosen by hand', () => {
    const f = win()
    setDelay(f, 'busy')
    expect(f.invited).toBe(false)
    takeInvite(f)
    expect([f.scene, f.save.delay]).toEqual(['RESULT', 'busy'])
  })
})
