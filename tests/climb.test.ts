import { describe, expect, test } from 'vitest'
import { DELAYS, STEP_MS } from '../src/sim/config'
import { CLIMB, createClimb, forgetHops, ropeToBe, stepClimb, type Climb, type ClimbEvent, type Rope } from '../src/sim/climb'

const run = (c: Climb, ms: number): ClimbEvent[] => {
  const all: ClimbEvent[] = []
  for (let t = 0; t < ms; t += STEP_MS) all.push(...stepClimb(c, []))
  return all
}
/** Plays by eye: heads for a free rope once a row is in sight, and lets the line take its time. */
function careful(c: Climb): void {
  for (let i = 0; i < 20000 && !['finished', 'dead'].includes(c.status); i++) {
    const press: ('left' | 'right')[] = []
    const row = c.rows.find((r) => r.at - c.upMs >= c.opts.delayMs && r.at - c.upMs <= r.lead)
    if (c.status === 'climbing' && row) {
      const at = ropeToBe(c)
      if (row.blocks.some((b) => b.rope === at)) {
        const free = ([0, 1, 2] as Rope[]).filter((r) => !row.blocks.some((b) => b.rope === r)).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0]
        press.push(free < at ? 'left' : 'right')
      }
    }
    stepClimb(c, press)
  }
}

describe('the climb', () => {
  test('there is always a free rope, and a way to it, on every line', () => {
    for (const delayMs of Object.values(DELAYS)) for (let seed = 0; seed < 60; seed++) {
      const c = createClimb({ seed, delayMs })
      for (const row of c.rows) expect(new Set(row.blocks.map((b) => b.rope)).size).toBeLessThan(3)
      careful(c)
      expect([seed, delayMs, c.status, c.lives]).toEqual([seed, delayMs, 'finished', 3])
    }
  })

  test('the same seed gives the same tree', () => {
    expect(createClimb({ seed: 5, delayMs: 0 }).rows).toEqual(createClimb({ seed: 5, delayMs: 400 }).rows)
    expect(createClimb({ seed: 5, delayMs: 0 }).rows).not.toEqual(createClimb({ seed: 6, delayMs: 0 }).rows)
  })

  test('a press arrives after the delay, and the outer ropes are the last ones', () => {
    const c = createClimb({ seed: 1, delayMs: 400 })
    stepClimb(c, ['left'])
    expect([c.rope, ropeToBe(c)]).toEqual([1, 0])
    run(c, 380)
    expect(c.rope).toBe(1)
    run(c, 20)
    expect(c.rope).toBe(0)
    stepClimb(c, ['left', 'left', 'right'])
    expect(ropeToBe(c)).toBe(1)
    run(c, 400)
    expect(c.rope).toBe(1)
  })

  test('the first blows teach and cost nothing, later ones cost a lamp, three end it', () => {
    const c = createClimb({ seed: 2, delayMs: 0 })
    c.rows.forEach((r) => { r.blocks = [{ rope: 1, kind: 'monkey' }]; r.gem = null })
    const blows: number[] = []
    for (let i = 0; i < 12000 && c.status !== 'dead'; i++) for (const e of stepClimb(c, [])) if (e.type === 'thud') blows.push(e.lives)
    expect(blows).toEqual([3, 3, 2, 1, 0])
    expect(c.status).toBe('dead')
  })

  test('nothing moves while he recovers, and a press shortens it', () => {
    const c = createClimb({ seed: 2, delayMs: 0 })
    c.rows[0].blocks = [{ rope: 1, kind: 'fruit' }]
    run(c, c.rows[0].at)
    expect([c.status, c.met]).toEqual(['hit', 'fruit'])
    const { upMs } = c
    run(c, 600)
    expect(c.upMs).toBe(upMs)
    stepClimb(c, [null])
    run(c, CLIMB.catchMs)
    expect(c.status).toBe('climbing')
  })

  test('points: gems, the top and what is left of his lamps', () => {
    const c = createClimb({ seed: 3, delayMs: 0 })
    c.rows.forEach((r) => { r.blocks = []; r.gem = null })
    c.rows[1].gem = 1
    c.rows[2].gem = 0
    run(c, CLIMB.topMs + 10)
    expect([c.status, c.score]).toEqual(['finished', CLIMB.gem + CLIMB.finish + 3 * CLIMB.perLife])
  })

  test('after a pause nothing hurts until the line is back', () => {
    const c = createClimb({ seed: 2, delayMs: 400 })
    c.rows[0].blocks = [{ rope: 1, kind: 'snake' }]
    run(c, c.rows[0].at - 200)
    stepClimb(c, ['left'])
    forgetHops(c)
    run(c, 300)
    expect([c.status, c.rope]).toEqual(['climbing', 1])
  })
})
