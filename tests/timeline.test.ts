import { expect, test } from 'vitest'
import moves from '../src/art/moves.json'
import { FALL_LINE, frameAt } from '../src/render/timeline'
import { FALL_MS } from '../src/sim/config'

test('the fall plays every drawing, in time, and ends on the last one', () => {
  const played = Array.from({ length: FALL_MS / 10 }, (_, i) => frameAt(FALL_LINE, i * 10))
  expect(new Set(played).size).toBe(moves.fall.length)
  expect(Math.max(...played)).toBe(moves.fall.length - 1)
  expect([played[0], played.at(-1)]).toEqual([0, 11])
  FALL_LINE.slice(1).forEach(([until], i) => expect(until).toBeGreaterThan(FALL_LINE[i][0]))
})
