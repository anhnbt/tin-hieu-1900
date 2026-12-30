import { describe, expect, test } from 'vitest'
import { palm, reach, SHOULDER } from '../src/render/bones'
import { climbing, dangling, leaping, poseOf, type Hold } from '../src/render/climb-moves'

const [FIST, PACE] = [118, 0.075]
const on = (x: number) => (ms: number) => climbing(ms, FIST, PACE, () => x)

test('an arm puts its palm exactly where it should be, and stretches towards what is too far', () => {
  for (const arm of ['near', 'far'] as const) for (const [x, y] of [[20, -20], [-14, -30], [3, 38], [-30, 10]]) {
    const to = [SHOULDER[arm][0] + x, SHOULDER[arm][1] + y] as const
    const got = palm(arm, reach(arm, to, arm === 'near' ? 1 : -1))
    expect(got[0]).toBeCloseTo(to[0], 3)
    expect(got[1]).toBeCloseTo(to[1], 3)
  }
  const far = palm('near', reach('near', [SHOULDER.near[0] + 500, SHOULDER.near[1]], 1))
  expect(far[1]).toBeCloseTo(SHOULDER.near[1], 0)
  expect(far[0]).toBeGreaterThan(SHOULDER.near[0] + 45)
})

describe('climbing', () => {
  test('one hand at least holds the rope at any time, and goes down with it', () => {
    for (let ms = 10; ms < 1700; ms += 10) {
      const [a, b] = [on(172)(ms - 10), on(172)(ms)]
      const held = (['near', 'far'] as const).filter((k) => Math.abs(b[k][1] - a[k][1] - PACE * 10) < 0.01 && Math.abs(b[k][0] - 172) < 0.01)
      expect(held.length, `at ${ms}`).toBeGreaterThan(0)
    }
  })

  test('nothing jumps: hand over hand, from rope to rope, or after a blow', () => {
    const smoothly = (name: string, hold: (ms: number) => Hold, until: number, most: number) => {
      for (let ms = 10; ms <= until; ms += 10) {
        const [a, b] = [hold(ms - 10), hold(ms)]
        for (const k of ['hips', 'near', 'far'] as const) expect(Math.hypot(b[k][0] - a[k][0], b[k][1] - a[k][1]), `${name}: ${k} at ${ms}`).toBeLessThan(most)
        for (const k of ['nearLeg', 'farLeg'] as const) for (const n of [0, 1]) expect(Math.abs(b[k][n] - a[k][n]), `${name}: ${k} at ${ms}`).toBeLessThan(16)
      }
    }
    smoothly('climb', on(172), 1700, 2.5)
    smoothly('leap', (ms) => leaping(on(172)(400 + ms), on(248)(400 + ms), ms / 300), 300, 40)
    smoothly('blow', (ms) => dangling(ms, [172, 140], 0), 2700, 6)
  })

  test('the leap starts and ends in the usual hold', () => {
    const [a, b] = [on(172)(500), on(96)(500)]
    const close = (x: Hold, y: Hold) => (['hips', 'near', 'far', 'nearLeg', 'farLeg'] as const).forEach((k) => [0, 1].forEach((n) => expect(x[k][n]).toBeCloseTo(y[k][n], 5)))
    close(leaping(a, b, 0), a)
    close(leaping(a, b, 1), b)
  })

  test('the pose is made of numbers', () => {
    const { near, far } = poseOf(dangling(300, [172, 140], 0), { face: 0, hat: null, scarf: 0 })
    for (const v of [...near, ...far]) expect(Number.isFinite(v)).toBe(true)
  })
})
