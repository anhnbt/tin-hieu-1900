import { expect, test } from 'vitest'
import { poseFrame } from '../src/render/mine'

const at = (pose: string, from: string, since: number, status = 'riding') =>
  poseFrame({ pose, from, poseSince: 1000, timeMs: 1000 + since, status } as never)

test('moves through a half pose for 0.12 s, both ways', () => {
  expect(at('left', 'sit', 50)).toEqual({ name: 'leanHalf', side: -1 })
  expect(at('left', 'sit', 130)).toEqual({ name: 'lean', side: -1 })
  expect(at('right', 'sit', 130)).toEqual({ name: 'lean', side: 1 })
  expect(at('sit', 'right', 50)).toEqual({ name: 'leanHalf', side: 1 })
  expect(at('duck', 'sit', 50)).toEqual({ name: 'duckHalf', side: 0 })
  expect(at('duck', 'sit', 130)).toEqual({ name: 'duck', side: 0 })
  expect(at('sit', 'duck', 130)).toEqual({ name: 'sit', side: 0 })
})

test('a blow shows at once', () => {
  expect(at('left', 'sit', 500, 'stalled')).toEqual({ name: 'hit', side: 0 })
})
