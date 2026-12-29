import { FALL_MS } from '../src/sim/config'
import { describe, expect, test } from 'vitest'
import { clearInputs, createRide, stepRide, type Ride } from '../src/sim/ride'
import type { Side } from '../src/sim/track'
import { down, perfectPlan, run, up } from './helpers'

const ride = (delayMs = 0, seed = 1, pressOnce = false) => createRide({ seed, delayMs, pressOnce })
const other = (s: Side): Side => (s === 'left' ? 'right' : 'left')
/** Puts the cart on the track at `ms`, with everything before it already passed. */
function jumpTo(r: Ride, ms: number): Ride {
  r.track.items = r.track.items.filter((i) => i.at > ms)
  r.trackMs = ms
  return r
}

describe('line delay', () => {
  test.each([0, 400, 750])('a press takes effect after %i ms', (delay) => {
    const r = ride(delay)
    const plan = [down(1000, 'left')]
    run(r, plan, 990 + delay)
    expect(r.pose).toBe('sit')
    run(r, plan, 1010 + delay)
    expect(r.pose).toBe('left')
  })
})

describe('pose', () => {
  test('a tap keeps the pose for 600 ms', () => {
    const r = ride()
    const plan = [down(100, 'duck'), up(150, 'duck')]
    run(r, plan, 680)
    expect(r.pose).toBe('duck')
    run(r, plan, 720)
    expect(r.pose).toBe('sit')
  })

  test('holding keeps the pose until the release', () => {
    const r = ride()
    const plan = [down(100, 'left'), up(1500, 'left')]
    run(r, plan, 1490)
    expect(r.pose).toBe('left')
    run(r, plan, 1520)
    expect(r.pose).toBe('sit')
  })

  test('press-once keeps 900 ms and ignores the release', () => {
    const r = ride(0, 1, true)
    const plan = [down(100, 'left'), up(150, 'left')]
    run(r, plan, 980)
    expect(r.pose).toBe('left')
    run(r, plan, 1020)
    expect(r.pose).toBe('sit')
  })

  test('press-once lets go after 900 ms even while the key is held', () => {
    const r = ride(0, 1, true)
    run(r, [down(100, 'left')], 1020)
    expect(r.pose).toBe('sit')
  })

  test('releasing the old key keeps the new pose', () => {
    const r = ride()
    run(r, [down(100, 'left'), down(300, 'right'), up(400, 'left')], 1600)
    expect(r.pose).toBe('right')
  })

  test('clearInputs drops waiting presses and sits up', () => {
    const r = ride(400)
    run(r, [down(100, 'left'), down(500, 'duck')], 600)
    expect(r.pose).toBe('left')
    clearInputs(r)
    expect(r.pose).toBe('sit')
    run(r, [], 1500)
    expect(r.pose).toBe('sit')
  })
})

describe('obstacles', () => {
  test('practice hits cost no life', () => {
    const r = ride()
    const events = run(r, [], 8500)
    expect(events.filter((e) => e.type === 'hit')).toEqual([
      { type: 'hit', kind: 'left', practice: true, lives: 3 },
      { type: 'hit', kind: 'right', practice: true, lives: 3 },
      { type: 'hit', kind: 'top', practice: true, lives: 3 },
    ])
  })

  test('leaning into an obstacle is a hit too', () => {
    const r = ride()
    const events = run(r, [down(2000, 'left')], 2700)
    expect(events).toContainEqual({ type: 'hit', kind: 'left', practice: true, lives: 3 })
  })

  test('a hit stops the cart for 600 ms, then the next obstacle within 1.5 s does no harm', () => {
    const r = jumpTo(ride(), 8000)
    r.track.items = [9000, 10000, 10900].map((at) => ({ at, lead: 2600, kind: 'top', practice: false, segment: 0 }))
    const events = run(r, [], 1010)
    expect(events).toEqual([{ type: 'hit', kind: 'top', practice: false, lives: 2 }])
    expect(r.status).toBe('stalled')
    const stoppedAt = r.trackMs
    run(r, [], 1590)
    expect(r.trackMs).toBe(stoppedAt)
    const later = run(r, [], 3600)
    expect(later).toEqual([{ type: 'hit', kind: 'top', practice: false, lives: 1 }])
    expect(r.score).toBe(0)
  })

  test('the third hit ends the ride once, after the stall', () => {
    const r = jumpTo(ride(), 8000)
    r.lives = 1
    r.track.items = [{ at: 9000, lead: 2600, kind: 'top', practice: false, segment: 0 }]
    expect(run(r, [], 1500)).toEqual([{ type: 'hit', kind: 'top', practice: false, lives: 0 }])
    expect(run(r, [], 5000)).toEqual([{ type: 'dead' }])
    expect(r.status).toBe('dead')
  })

  test('gold is taken only when leaning towards it', () => {
    for (const [pose, gold] of [['left', 50], ['right', 0], ['duck', 0]] as const) {
      const r = jumpTo(ride(), 8000)
      r.track.items = [{ at: 9000, lead: 2600, kind: 'goldLeft', practice: false, segment: 0 }]
      const events = run(r, [down(700, pose)], 1500)
      expect(r.score).toBe(gold)
      expect(events).toEqual(gold ? [{ type: 'gold' }] : [])
      expect(r.lives).toBe(3)
    }
  })
})

describe('forks', () => {
  const atFork = (delay = 0) => jumpTo(ride(delay), 10900)
  const LATER = 3300

  test('the right way scores 200', () => {
    const r = atFork()
    const events = run(r, [down(500, r.track.forks[0].correct)], LATER)
    expect(events).toEqual([{ type: 'forkSeen', index: 0 }, { type: 'forkRight', index: 0 }, { type: 'segment', index: 1 }])
    expect(r.score).toBe(200)
  })

  test('the wrong way costs a life and the ride goes on behind the fork', () => {
    const r = atFork()
    const events = run(r, [down(500, other(r.track.forks[0].correct))], LATER)
    expect(events).toEqual([{ type: 'forkSeen', index: 0 }, { type: 'fall', index: 0, lives: 2 }])
    expect(r.status).toBe('falling')
    expect(r.trackMs).toBe(14000)
    expect(run(r, [], 3200 + FALL_MS)).toEqual([{ type: 'segment', index: 1 }])
    expect(r.status).toBe('riding')
    expect(r.pose).toBe('sit')
    expect(r.trackMs).toBeGreaterThan(14000)
    expect(r.score).toBe(0)
  })

  test('without a press the switch decides', () => {
    for (const initial of ['left', 'right'] as const) {
      const r = atFork()
      const fork = r.track.forks[0]
      fork.initial = initial
      const types = run(r, [], LATER).map((e) => e.type)
      expect(types).toContain(initial === fork.correct ? 'forkRight' : 'fall')
    }
  })

  test('the last press inside the window counts', () => {
    const r = atFork()
    const { correct } = r.track.forks[0]
    run(r, [down(500, other(correct)), down(2000, correct)], LATER)
    expect(r.score).toBe(200)
  })

  test('the switch is known only inside the window', () => {
    const r = atFork()
    expect(r.switchDir).toBeNull()
    run(r, [], 300)
    expect(r.switchDir).toBe(r.track.forks[0].initial)
    run(r, [], 5700)
    expect(r.switchDir).toBeNull()
  })

  test('falling with the last life ends the ride', () => {
    const r = atFork()
    r.lives = 1
    const events = run(r, [down(500, other(r.track.forks[0].correct))], 7000)
    expect(events.slice(-2)).toEqual([{ type: 'fall', index: 0, lives: 0 }, { type: 'dead' }])
  })
})

describe('whole rides', () => {
  test('a perfect ride scores every point and then stands still', () => {
    const r = ride(400, 5)
    const gold = r.track.items.filter((i) => i.kind.startsWith('gold')).length
    const events = run(r, perfectPlan(r), 67100)
    expect(r.status).toBe('finished')
    expect(events.at(-1)).toEqual({ type: 'finished' })
    expect(r.score).toBe(20 * (r.track.items.length - gold) + 50 * gold + 800 + 500 + 900)
    const { trackMs, score } = r
    expect(stepRide(r, [{ type: 'down', action: 'left' }])).toEqual([])
    expect([r.trackMs, r.score]).toEqual([trackMs, score])
  })

  test('the same seed and presses give the same ride', () => {
    const play = () => {
      const r = ride(400, 9)
      const events = run(r, [down(3000, 'left'), up(3500, 'left'), down(13000, 'right')], 60000)
      return { events, score: r.score }
    }
    expect(play()).toEqual(play())
  })

  test.each([0, 400, 750])('every track can be ridden without a scratch at %i ms delay', (delay) => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = ride(delay, seed)
      run(r, perfectPlan(r), 67100)
      expect([seed, r.status, r.lives]).toEqual([seed, 'finished', 3])
    }
  })
})

describe('holding a way before the fork shows', () => {
  test.each([0, 400, 750])('counts at %i ms delay, whatever the switch says', (delayMs) => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = createRide({ seed, delayMs, pressOnce: false })
      r.track.items = []
      const fork = r.track.forks[0]
      run(r, [down(fork.windowAt - 1000, fork.correct)], fork.at + 50)
      expect([seed, r.lives]).toEqual([seed, 3])
    }
  })
})

describe('pressing the right way never ends in the abyss', () => {
  for (const delayMs of [0, 400, 750]) {
    test.each([3600, 3200, 2900, 1000, 700, 300, 50])(`${delayMs} ms delay: a tap %i ms before the fork`, (before) => {
      for (let seed = 1; seed <= 30; seed++) {
        const r = createRide({ seed, delayMs, pressOnce: false })
        r.track.items = []
        const fork = r.track.forks[0]
        run(r, [down(fork.at - before, fork.correct), up(fork.at - before + 40, fork.correct)], fork.at + 50)
        expect([seed, r.lives, r.nextFork]).toEqual([seed, 3, 1])
      }
    })
  }

  test('a tap before the sign counts once the last obstacle is behind', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = createRide({ seed, delayMs: 0, pressOnce: false })
      r.track.items = r.track.items.filter((i) => i.segment > 0)
      const fork = r.track.forks[0]
      run(r, [down(fork.windowAt - 1500, fork.correct), up(fork.windowAt - 1400, fork.correct)], fork.at + 50)
      expect([seed, r.lives]).toEqual([seed, 3])
    }
  })

  test('dodging the last obstacle chooses nothing', () => {
    const r = createRide({ seed: 1, delayMs: 0, pressOnce: false })
    const fork = r.track.forks[0]
    r.track.items = [{ at: fork.windowAt - 1000, lead: 2600, kind: 'left', practice: false, segment: 0 }]
    fork.initial = 'left'
    run(r, [down(fork.windowAt - 1100, 'right'), up(fork.windowAt - 1000, 'right')], fork.windowAt + 20)
    expect(r.switchDir).toBe('left')
  })

  test('of two late presses the last one counts', () => {
    const r = createRide({ seed: 1, delayMs: 750, pressOnce: false })
    r.track.items = []
    const fork = r.track.forks[0]
    const wrong = fork.correct === 'left' ? 'right' : 'left'
    run(r, [down(fork.at - 500, fork.correct), down(fork.at - 200, wrong)], fork.at + 50)
    expect(r.lives).toBe(2)
  })
})

test('a pose remembers what it came from and when', () => {
  const r = createRide({ seed: 1, delayMs: 0, pressOnce: false })
  r.track.items = []
  run(r, [down(100, 'left'), up(150, 'left')], 200)
  expect([r.pose, r.from]).toEqual(['left', 'sit'])
  run(r, [], 750)
  expect([r.pose, r.from]).toEqual(['sit', 'left'])
  expect(r.timeMs - r.poseSince).toBeLessThan(100)
})
