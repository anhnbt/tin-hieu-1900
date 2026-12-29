import { describe, expect, test } from 'vitest'
import { GAP_MS, LEAD_MS } from '../src/sim/config'
import { makeTrack, type Item } from '../src/sim/track'

const seeds = Array.from({ length: 300 }, (_, i) => i + 1)
const isGold = (i: Item) => i.kind === 'goldLeft' || i.kind === 'goldRight'

describe('makeTrack', () => {
  test('the same seed gives the same track, another seed a different one', () => {
    expect(makeTrack(7)).toEqual(makeTrack(7))
    expect(makeTrack(7)).not.toEqual(makeTrack(8))
  })

  test('has five segments, four forks and ends at 67 seconds', () => {
    const t = makeTrack(1)
    expect(t.endAt).toBe(67000)
    expect(t.forks.map((f) => [f.windowAt, f.at])).toEqual([
      [11000, 14000],
      [25000, 28000],
      [39000, 42000],
      [53000, 56000],
    ])
  })

  test('the right way is never the same side four times', () => {
    for (const s of seeds) expect(new Set(makeTrack(s).forks.map((f) => f.correct)).size).toBe(2)
  })

  test('the switch does not give the right way away', () => {
    const forks = seeds.flatMap((s) => makeTrack(s).forks)
    const same = forks.filter((f) => f.initial === f.correct).length / forks.length
    expect(same).toBeGreaterThan(0.4)
    expect(same).toBeLessThan(0.6)
  })

  test('starts with one practice item of each obstacle', () => {
    for (const s of seeds) {
      const { items } = makeTrack(s)
      expect(items.slice(0, 3).map((i) => i.kind)).toEqual(['left', 'right', 'top'])
      expect(items.map((i) => i.practice)).toEqual(items.map((_, n) => n < 3))
    }
  })

  test('nothing arrives while the player chooses a way', () => {
    for (const s of seeds) {
      const t = makeTrack(s)
      for (const f of t.forks) expect(t.items.some((i) => i.at > f.windowAt && i.at <= f.at)).toBe(false)
      expect(t.items.every((i) => i.at <= t.endAt)).toBe(true)
    }
  })

  test('lead and gap follow the segment', () => {
    for (const s of seeds) {
      const { items } = makeTrack(s)
      items.forEach((item, n) => {
        expect(item.lead).toBe(LEAD_MS[item.segment])
        const prev = items[n - 1]
        const start = item.segment * 14000
        if (prev?.segment === item.segment) expect(item.at - prev.at).toBe(GAP_MS[item.segment])
        else expect(item.at).toBe(start + item.lead)
      })
    }
  })

  test('never three obstacles of one kind in a row', () => {
    for (const s of seeds) {
      const kinds = makeTrack(s).items.filter((i) => !isGold(i)).map((i) => i.kind)
      kinds.forEach((k, n) => expect(k === kinds[n + 1] && k === kinds[n + 2]).toBe(false))
    }
  })

  test('about three items in ten are gold', () => {
    const items = seeds.flatMap((s) => makeTrack(s).items.filter((i) => !i.practice))
    const rate = items.filter(isGold).length / items.length
    expect(rate).toBeGreaterThan(0.25)
    expect(rate).toBeLessThan(0.35)
  })
})
