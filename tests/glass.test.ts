import { describe, expect, test } from 'vitest'
import { KNOCKS_MS } from '../src/sim/config'
import { cracks, HIT_AT, knocksBy, shardsAt } from '../src/render/glass'

const reach = (knocks: number) =>
  Math.max(...cracks(knocks).flat().map(([x, y]) => Math.hypot(x - HIT_AT[0], y - HIT_AT[1])))

describe('the glass of the tv', () => {
  test('is whole before the first knock, and gets one step worse with each', () => {
    expect(knocksBy(-1)).toBe(0)
    KNOCKS_MS.forEach((at, i) => {
      expect(knocksBy(at)).toBe(i + 1)
      expect(knocksBy(at - 1)).toBe(i)
    })
    expect(knocksBy(2999)).toBe(4)
    expect(cracks(0)).toEqual([])
  })

  test('cracks only ever grow, and the last knock carries them to the far edge', () => {
    for (let k = 2; k <= 4; k++) {
      expect(reach(k)).toBeGreaterThan(reach(k - 1))
      expect(cracks(k).length).toBeGreaterThanOrEqual(cracks(k - 1).length)
    }
    expect(Math.max(...cracks(4).flat().map(([x]) => x))).toBeGreaterThan(320)
    expect(reach(1)).toBeLessThan(45)
  })

  test('the same knock always draws the same cracks', () => {
    expect(cracks(3)).toEqual(cracks(3))
  })

  test('splinters fly at the last knock and have dropped out of the picture before the scene ends', () => {
    const last = KNOCKS_MS[3]
    expect(shardsAt(last - 1)).toEqual([])
    expect(shardsAt(last + 200).length).toBeGreaterThan(8)
    expect(shardsAt(2900)).toEqual([])
  })
})
