import { describe, expect, test } from 'vitest'
import { airOf, gusts } from '../src/ambience'
import { begin, choose, createFlow, pause, stepFlow } from '../src/flow'
import { DEFAULT_SAVE } from '../src/storage'

describe('gusts', () => {
  test('swell between 0 and 1, never jump, and join up at the end', () => {
    for (let seed = 1; seed < 20; seed++) {
      const g = gusts(4100, 9, seed)
      expect(Math.min(...g)).toBeGreaterThanOrEqual(0)
      expect(Math.max(...g)).toBeLessThanOrEqual(1)
      expect(Math.max(...g) - Math.min(...g)).toBeGreaterThan(0.35)
      g.forEach((v, i) => expect(Math.abs(v - g[(i + 1) % g.length])).toBeLessThan(0.02))
    }
  })

  test('the same seed blows the same wind', () => {
    expect(gusts(500, 5, 3)).toEqual(gusts(500, 5, 3))
    expect(gusts(500, 5, 3)).not.toEqual(gusts(500, 5, 4))
  })
})

describe('the air of a place', () => {
  const at = (game: 'cart' | 'ostrich' | 'rope') => {
    const f = createFlow(DEFAULT_SAVE(), () => 1)
    begin(f)
    choose(f, game)
    while (!['RIDING', 'RUNNING', 'CLIMBING'].includes(f.scene)) stepFlow(f)
    return f
  }

  test('every game has its own, and before it there is the line', () => {
    expect(airOf(createFlow(DEFAULT_SAVE(), () => 1), false).place).toBe('line')
    expect(airOf(at('cart'), false).place).toBe('mine')
    expect(airOf(at('ostrich'), false).place).toBe('forest')
    expect(airOf(at('rope'), false).place).toBe('tree')
  })

  test('the wind grows with the height', () => {
    const f = at('rope')
    const low = airOf(f, false).strength
    f.climb!.upMs = 52000
    expect([low, airOf(f, false).strength]).toEqual([0, 1])
  })

  test('a pause or a hidden page is silent', () => {
    const f = at('cart')
    expect(airOf(f, true).place).toBeNull()
    pause(f)
    expect(airOf(f, false).place).toBeNull()
  })
})
