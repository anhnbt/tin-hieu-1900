import { describe, expect, test } from 'vitest'
import { DELAYS, STEP_MS } from '../src/sim/config'
import { createRun, forgetPresses, LEG_MS, RUN, stepRun, type Run, type RunAction, type RunEvent } from '../src/sim/run'

const make = (delayMs = 0, seed = 1) => createRun({ seed, delayMs })
const over = (r: Run) => ['dead', 'spent', 'finished'].includes(r.status)
function wait(r: Run, ms: number): RunEvent[] {
  const events: RunEvent[] = []
  for (let t = 0; t < ms; t += STEP_MS) events.push(...stepRun(r, []))
  return events
}
const press = (r: Run, a: RunAction | null) => stepRun(r, [a])
/** An empty road, so that only the junctions matter. */
function bare(delayMs = 0, seed = 1): Run {
  const r = make(delayMs, seed)
  for (const leg of r.legs) leg.length = 0
  return r
}
function until(r: Run, status: Run['status']): RunEvent[] {
  const events: RunEvent[] = []
  for (let i = 0; i < 20000 && r.status !== status && !over(r); i++) events.push(...stepRun(r, []))
  expect(r.status).toBe(status)
  return events
}
/** Reacts 400 ms after seeing a row, knows the way, and looks at the map if told to. */
function playWell(r: Run, look: boolean): RunEvent[] {
  const events: RunEvent[] = []
  let answered = -1
  let looked = -1
  let sent = r.lane
  while (!over(r)) {
    const now: (RunAction | null)[] = []
    const row = r.legs[r.leg][r.nextRow]
    if (r.status === 'running' && row && row.at - r.legMs <= row.lead - 400) {
      const want = row.block ? -row.block as -1 | 1 : row.gem ?? sent
      if (want !== sent) now.push(want < 0 ? 'left' : 'right')
      sent = want
    }
    if (r.status === 'junction' && r.sinceMs > 600) {
      if (look && looked < r.leg) { looked = r.leg; now.push('map') }
      else if ((!look || looked === r.leg) && answered < r.leg && r.line.length === 0) { answered = r.leg; now.push(r.maze.junctions[r.leg].correct) }
    }
    if (look && r.status === 'junction' && looked === r.leg && answered === r.leg && r.line.length === 0) now.push(r.maze.junctions[r.leg].correct)
    events.push(...stepRun(r, now))
  }
  return events
}

describe('running', () => {
  test('a press changes the lane when the line delivers it', () => {
    const r = make(400)
    press(r, 'left')
    wait(r, 380)
    expect(r.lane).toBe(1)
    wait(r, 20)
    expect(r.lane).toBe(-1)
  })

  test('the first two rows teach both keys and cost nothing', () => {
    const r = make()
    const [a, b] = r.legs[0]
    expect([a.practice, b.practice, a.block, b.block]).toEqual([true, true, 1, -1])
    const hit = wait(r, a.at).find((e) => e.type === 'bump')
    expect(hit).toMatchObject({ practice: true, lives: 3 })
    expect([r.status, r.lives, r.stamina]).toEqual(['hit', 3, 100])
  })

  test('a real bump costs a life and stamina, and stops the road', () => {
    const r = bare()
    r.legs[0].push({ at: 1000, lead: 2600, block: 1, kind: 'bamboo', gem: null, melon: null, practice: false })
    wait(r, 1000)
    expect([r.status, r.lives, r.stamina]).toEqual(['hit', 2, 90])
    const at = r.legMs
    wait(r, 500)
    expect(r.legMs).toBe(at)
    until(r, 'running')
    expect(r.lives).toBe(2)
  })

  test('gems give points and melons give strength, never above 100', () => {
    const r = bare()
    r.legs[0].push(
      { at: 500, lead: 2600, block: null, kind: 'bamboo', gem: 1, melon: null, practice: false },
      { at: 900, lead: 2600, block: null, kind: 'bamboo', gem: null, melon: 1, practice: false },
    )
    r.stamina = 95
    wait(r, 1000)
    expect([r.score, r.stamina]).toEqual([RUN.gem, 100])
  })

  test('any key shortens a film, but not in its first half second', () => {
    const r = bare()
    r.legs[0].push({ at: 100, lead: 2600, block: 1, kind: 'camel', gem: null, melon: null, practice: false })
    wait(r, 200)
    press(r, null)
    wait(r, 1000)
    expect(r.status).toBe('hit')
    press(r, null)
    wait(r, 700)
    expect(r.status).toBe('running')
  })
})

describe('junctions', () => {
  test('he waits there, and nothing on the line is taken for an answer', () => {
    const r = bare(750)
    wait(r, LEG_MS - 100)
    press(r, r.maze.junctions[0].exits[0] === 'up' ? 'left' : r.maze.junctions[0].exits[0])
    wait(r, 3000)
    expect([r.status, r.leg]).toEqual(['junction', 0])
  })

  test('the right way gives points and the next leg', () => {
    const r = bare()
    until(r, 'junction')
    wait(r, 600)
    press(r, r.maze.junctions[0].correct)
    until(r, 'running')
    expect([r.leg, r.score, r.lives, r.stamina]).toEqual([1, RUN.right, 3, 95])
  })

  test('a wrong way costs a life and leads back to the same junction', () => {
    const r = bare()
    until(r, 'junction')
    wait(r, 600)
    const { exits, correct } = r.maze.junctions[0]
    press(r, exits.find((d) => d !== correct)!)
    expect([r.status, r.lives]).toEqual(['deadEnd', 2])
    until(r, 'junction')
    expect(r.leg).toBe(0)
  })

  test('a key without a way does nothing', () => {
    let r = bare()
    for (let seed = 1; r.maze.junctions[0].exits.length === 3; seed++) r = bare(0, seed)
    until(r, 'junction')
    wait(r, 600)
    const none = (['left', 'up', 'right'] as const).find((d) => !r.maze.junctions[0].exits.includes(d))!
    expect(press(r, none)).toEqual([{ type: 'noWay' }])
    expect([r.status, r.lives]).toEqual(['junction', 3])
  })

  test('the map costs 8, closes by itself or with any key, and that key is no answer', () => {
    const r = bare()
    until(r, 'junction')
    wait(r, 600)
    press(r, 'map')
    expect([r.status, r.stamina]).toEqual(['map', 87])
    wait(r, 600)
    press(r, r.maze.junctions[0].correct)
    expect([r.status, r.leg]).toEqual(['junction', 0])
    press(r, 'map')
    wait(r, RUN.mapMs + 10)
    expect([r.status, r.stamina]).toEqual(['junction', 79])
  })

  test('pressing 0 twice does not close the map at once', () => {
    const r = bare(400)
    until(r, 'junction')
    wait(r, 600)
    press(r, 'map')
    wait(r, 100)
    press(r, 'map')
    wait(r, 900)
    expect([r.status, r.stamina]).toEqual(['map', 87])
  })

  test('standing longer than four seconds tires him', () => {
    const r = bare()
    until(r, 'junction')
    wait(r, 4000)
    expect(r.stamina).toBe(95)
    wait(r, 2000)
    expect(r.stamina).toBe(89)
  })
})

describe('the end', () => {
  test('out of strength he lies down', () => {
    const r = bare()
    until(r, 'junction')
    until(r, 'spent')
    expect(r.stamina).toBe(0)
  })

  test('three wrong ways end the run', () => {
    const r = bare()
    until(r, 'junction')
    const { exits, correct } = r.maze.junctions[0]
    for (let i = 0; i < 3; i++) {
      wait(r, 600)
      press(r, exits.find((d) => d !== correct)!)
      if (i < 2) until(r, 'junction')
    }
    until(r, 'dead')
  })

  test('looking at every junction still arrives with 30 left', () => {
    const r = bare()
    playWell(r, true)
    expect([r.status, r.lives, r.stamina]).toEqual(['finished', 3, 30])
    expect(r.score).toBe(5 * RUN.right + RUN.finish + 3 * RUN.perLife + 30 * RUN.perStamina)
  })

  test.each(Object.entries(DELAYS))('every road can be run without a scratch on the %s line', (_, delay) => {
    for (let seed = 0; seed < 150; seed++) {
      const r = make(delay, seed)
      playWell(r, seed % 2 === 0)
      expect([seed, r.status, r.lives]).toEqual([seed, 'finished', 3])
      expect(r.timeMs).toBeLessThan(95000)
    }
  })
})

test('after a pause nothing hurts until a new press can arrive', () => {
  const r = bare(750)
  r.legs[0].push({ at: 1000, lead: 2600, block: 1, kind: 'hive', gem: null, melon: null, practice: false })
  wait(r, 900)
  press(r, 'left')
  forgetPresses(r)
  expect(r.line).toEqual([])
  wait(r, 500)
  expect([r.status, r.lives]).toEqual(['running', 3])
})
