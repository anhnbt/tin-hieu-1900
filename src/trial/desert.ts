import { drawArt } from '../render/art'
import { chance } from '../render/ease'
import type { G } from './parts'

const [W, H, HORIZON] = [320, 240, 92]
const SKY = ['#5b3a5e', '#8a4a5c', '#b96253', '#d98355', '#eba768', '#f3c583']
const ground = new ImageData(W, H - HORIZON)
const px = new Uint32Array(ground.data.buffer)
const rgb = (r: number, g: number, b: number) => (255 << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

function ridge(g: G, colour: string, base: number, tall: number, seed: number, shift: number, wide: number): void {
  g.fillStyle = colour
  for (let i = -1; i < 9; i++) {
    const x = Math.round(i * wide - shift)
    const h = Math.round(tall * (0.35 + 0.65 * chance(i, seed)))
    const w = Math.round(wide * (0.5 + 0.5 * chance(i, seed + 1)))
    // Flat-topped rocks in steps.
    g.fillRect(x, base - h, w, h + 2)
    g.fillRect(x - 5, base - Math.round(h * 0.62), w + 11, h)
    g.fillRect(x - 12, base - Math.round(h * 0.25), w + 26, h)
  }
}

export function drawDesert(g: G, way: number, view: number): void {
  for (let y = 0; y < HORIZON; y++) {
    const f = (y / HORIZON) * (SKY.length - 1)
    g.fillStyle = SKY[Math.min(SKY.length - 1, Math.floor(f + (y % 2 ? 0.25 : -0.25) + 0.5))]
    g.fillRect(0, y, W, 1)
  }
  const sun = Math.round(214 - view * 0.1)
  g.fillStyle = '#f7d79a'
  g.beginPath()
  g.arc(sun, 66, 21, 0, 7)
  g.fill()
  g.fillStyle = '#fbe9c0'
  g.beginPath()
  g.arc(sun, 66, 16, 0, 7)
  g.fill()
  ridge(g, '#a45a55', HORIZON, 34, 11, 30 + view * 0.15, 52)
  ridge(g, '#7b4350', HORIZON, 19, 31, 12 + view * 0.3, 44)

  for (let y = 0; y < H - HORIZON; y++) {
    const depth = 1 / (y + 3)
    const z = 900 * depth
    const across = 2.1 * depth
    const vz = z + way
    const row = Math.floor(vz * 5)
    const haze = Math.max(0, 1 - y / 46)
    for (let x = 0; x < W; x++) {
      const u = (x - 160 + view * (y / 148)) * across
      const edge = Math.abs(u) - 1.72 - 0.12 * Math.sin(vz * 0.35 + (u > 0 ? 2 : 0)) - 0.06 * Math.sin(vz * 1.1)
      const road = edge < 0
      const speck = chance(row * 131 + Math.floor(u * 11), 5)
      let l = road ? 0.93 : 0.74
      if (speck > 0.965) l *= road ? 0.84 : 0.7
      else if (speck < 0.025) l *= 1.13
      // Old wheel tracks, and the shaded edge of the road.
      if (road && Math.abs(Math.abs(u) - 0.95) < 0.13) l *= 0.87
      if (road && edge > -0.12) l *= 0.8
      l += (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 0.004
      l = Math.round(l * 16) / 16
      px[y * W + x] = rgb(214 * l + 40 * haze, 152 * l + 46 * haze, 100 * l + 30 * haze)
    }
  }
  g.putImageData(ground, 0, HORIZON)

  // What stands along the road, far things first.
  const STEP = 26
  const first = Math.floor(way / STEP)
  for (let i = 11; i >= 0; i--) {
    const n = first + i
    const z = n * STEP - way + 6
    if (z < 6.6) continue
    const y = 900 / z - 3
    const s = y / 125
    for (const side of [-1, 1]) {
      const pick = chance(n, side + 7)
      if (pick < 0.25) continue
      const x = 160 - view * (y / 148) + side * (1.72 + 0.55 + chance(n, side + 20) * 1.2) * (y + 3) / 2.1
      drawArt(g, pick < 0.55 ? 'boulders' : pick < 0.75 ? 'crate' : 'crystals', x, HORIZON + y, Math.max(0.12, s * 0.95), 'bottom', side < 0)
    }
  }
}
