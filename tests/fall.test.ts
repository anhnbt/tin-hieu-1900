import { expect, test } from 'vitest'
import { glide } from '../src/render/curve'
import { fallAt } from '../src/render/fall-moves'
import { FALL_MS } from '../src/sim/config'

test('a curve goes through every key, holds what is held, and never swings past', () => {
  const keys = [[0, 5], [100, 5], [200, 40], [300, 80], [400, 10]]
  for (const [ms, v] of keys) expect(glide(keys, ms)[0]).toBeCloseTo(v)
  expect(glide(keys, 50)[0]).toBe(5)
  expect([glide(keys, -10)[0], glide(keys, 999)[0]]).toEqual([5, 10])
  for (let ms = 0; ms <= 400; ms++) expect(glide(keys, ms)[0]).toBeLessThanOrEqual(80)
})

test('in the fall no joint jumps, and something moves all the time once he has noticed', () => {
  const joints = (ms: number) => {
    const { x, y, cart, pose: p } = fallAt(ms)
    return { place: [x, y, cart[0], cart[1], p.hat[0], p.hat[1]], angle: [cart[2], p.turn, p.head, ...p.near, ...p.far, ...p.nearLeg, ...p.farLeg, p.scarf, p.hat[2]] }
  }
  for (let ms = 10; ms < FALL_MS; ms += 10) {
    const [a, b] = [joints(ms - 10), joints(ms)]
    const most = (k: 'place' | 'angle') => Math.max(...b[k].map((v, i) => Math.abs(v - a[k][i])))
    expect(most('place'), `place at ${ms}`).toBeLessThan(4)
    expect(most('angle'), `angle at ${ms}`).toBeLessThan(15)
    if (ms > 1010) expect(most('place') + most('angle'), `alive at ${ms}`).toBeGreaterThan(0.02)
  }
})
