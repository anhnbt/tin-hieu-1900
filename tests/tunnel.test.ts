import { describe, expect, test } from 'vitest'
import { project } from '../src/render/project'
import { CEILING, FLOOR, LEFT, makeTexture, paintTunnel, planeAt, RIGHT, VIEW, type Paint, type Textures } from '../src/render/tunnel'

const flat = (size: number, colour: (u: number, v: number) => number) =>
  makeTexture(size, size, Uint32Array.from({ length: size * size }, (_, i) => colour(i % size, Math.floor(i / size))))
const grey = () => 0xff808080
const textures: Textures = { wall: flat(256, grey), ceiling: flat(256, grey), floor: flat(512, grey) }
const still: Paint = { trackMs: 0, lead: 2600, lamps: [], forkMs: null }
const at = (out: Uint32Array, x: number, y: number) => out[(y + VIEW.dy) * VIEW.w + x + VIEW.dx]
const light = (c: number) => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255)
function paint(p: Partial<Paint>, t = textures): Uint32Array {
  const out = new Uint32Array(VIEW.w * VIEW.h)
  paintTunnel(out, t, { ...still, ...p })
  return out
}

describe('the shape of the tunnel', () => {
  test('its four sides are where the obstacles expect them', () => {
    for (const ms of [0, 500, 1500, 2600]) {
      const { scale, x, y } = project(ms, 2600)
      expect(planeAt(x, y + 97 * scale)).toMatchObject({ side: FLOOR, scale: expect.closeTo(scale, 5) })
      expect(planeAt(x, y - 118 * scale)).toMatchObject({ side: CEILING, scale: expect.closeTo(scale, 5) })
      expect(planeAt(x - 150 * scale, y)).toMatchObject({ side: LEFT, scale: expect.closeTo(scale, 5) })
      expect(planeAt(x + 150 * scale, y)).toMatchObject({ side: RIGHT, scale: expect.closeTo(scale, 5) })
    }
  })
})

describe('the picture', () => {
  test('covers everything, margins included', () => {
    expect(paint({}).every((c) => c >>> 24 === 255)).toBe(true)
  })

  test('gets darker with distance', () => {
    const out = paint({})
    expect(light(at(out, 160, 225))).toBeGreaterThan(light(at(out, 160, 118)))
  })

  test('a lamp lights the wall it hangs on more than the other one', () => {
    const out = paint({ lamps: [{ ms: 300, side: -1 }] })
    const { scale, x, y } = project(300, 2600)
    const px = Math.round(150 * scale)
    expect(light(at(out, x - px, Math.round(y)))).toBeGreaterThan(light(at(out, x + px, Math.round(y))))
  })

  test('the ground comes towards the viewer', () => {
    // One bright line across the floor.
    const line = { ...textures, floor: flat(512, (_, v) => (v >= 200 && v < 216 ? 0xffffffff : 0xff000000)) }
    const brightest = (ms: number) => {
      const out = paint({ trackMs: ms }, line)
      let best = 0
      for (let y = 130; y < 240; y++) if (light(at(out, 160, y)) > light(at(out, 160, best || 130))) best = y
      return best
    }
    const rows = [0, 100, 200, 300].map(brightest)
    expect(rows).toEqual([...rows].sort((a, b) => a - b))
    expect(rows[3]).toBeGreaterThan(rows[0])
  })

  test('the track splits in two before a fork', () => {
    const rail = { ...textures, floor: flat(512, (u) => (Math.abs(u - 256) < 12 ? 0xffffffff : 0xff000000)) }
    const { scale, x, y } = project(120, 2600)
    const row = Math.floor(y + 97 * scale)
    const bright = (out: Uint32Array, dx: number) => light(at(out, Math.round(x + dx * scale), row))
    const straight = paint({}, rail)
    const split = paint({ forkMs: 125 }, rail)
    expect(bright(straight, 0)).toBeGreaterThan(bright(straight, 70))
    for (const side of [-70, 70]) expect(bright(split, side)).toBeGreaterThan(bright(split, 0))
  })
})
