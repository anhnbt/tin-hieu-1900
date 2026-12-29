import backUrl from '../art/bg_forest.webp?inline'
import { chance } from './ease'
import { grow, part, sizeOf, type G, type PartId } from './parts'

const [W, H, HORIZON] = [320, 240, 104]
const back = new Image()
export const loadForest = (): Promise<void> => {
  back.src = backUrl
  return back.decode()
}
const ground = new ImageData(W, H - HORIZON)
const px = new Uint32Array(ground.data.buffer)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Near the eye a row of the ground is `K / z` below the horizon. */
const K = 900

const [TU, TV, PER_U, PER_V] = [1024, 512, 64, 8]
/** The ground from above, 16 wide and 64 long, after which it repeats. */
let soil: Uint32Array | null = null

/** Smooth hills between 0 and 1, for patches of light and moss, repeating after `loop` hills along the way. */
function patches(u: number, v: number, salt: number, loop: number): number {
  const [i, j] = [Math.floor(u), Math.floor(v)]
  const [a, b] = [u - i, v - j]
  const [s, t] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)]
  const at = (x: number, y: number) => chance((x + 99) * 57 + (y % loop) * 131, salt)
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
}

function makeSoil(): Uint32Array {
  const out = new Uint32Array(TU * TV)
  for (let q = 0; q < TV; q++) for (let p = 0; p < TU; p++) {
    const u = (p - TU / 2) / PER_U
    const v = q / PER_V
    const moss = patches(u * 1.4, (v * 10) / 64, 3, 10)
    const edge = Math.abs(u) - 1.5 - moss * 0.5
    const leaf = chance(Math.floor(v * 4) * 1310 + Math.floor((u + 8) * 10), 5)
    const sun = Math.max(0, patches(u * 0.9, (v * 6) / 64, 8, 6) - 0.52) * 2.1
    let [r, g, b] = edge < 0 ? [92, 72, 50] : edge < 0.22 ? [62, 74, 44] : [32, 56, 42]
    let l = 0.86 + moss * 0.3
    if (edge < 0 && Math.abs(Math.abs(u) - 0.85) < 0.12) l *= 0.82
    if (leaf > 0.972) [r, g, b] = edge < 0 ? [150, 98, 48] : [84, 112, 54]
    else if (leaf < 0.03) l *= 0.68
    l *= 1.04 - Math.min(0.3, Math.max(0, edge) * 0.12)
    l = Math.round(l * 12) / 12
    const warm = Math.round(sun * 5) / 5
    out[q * TU + p] = ((b * l + warm * 14) << 16) | ((g * l + warm * 46) << 8) | (r * l + warm * 74)
  }
  return out
}

function floor(way: number, view: number, cross?: Crossing): void {
  soil ??= makeSoil()
  for (let y = 0; y < H - HORIZON; y++) {
    const depth = 1 / (y + 3)
    const row = (Math.floor((K * depth + way) * PER_V) & (TV - 1)) * TU
    const haze = Math.max(0, 1 - y / 30) ** 1.3
    const dark = (1 - 0.2 * Math.min(1, y / 90)) * (1 - haze)
    const du = 2.1 * depth * PER_U
    let p = (view * (y / 136) - 160) * du + TU / 2
    const z = K * depth + way
    const here = cross && z > cross.at && z < cross.at + DEEP ? cross : undefined
    const past = cross && !cross.up && z >= cross.at + DEEP
    for (let x = 0; x < W; x++, p += du) {
      let q = p | 0
      // Bare earth runs on to the open sides; behind a closed crossing there is no path at all.
      if (here && (q < TU / 2 ? here.left : here.right)) q = TU / 2 + (q & 63) - 32
      else if (past) q = TU / 2 + 200 + (q & 127)
      const c = soil[row + Math.max(0, Math.min(TU - 1, q))]
      const k = dark * (1 + (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 0.008)
      const glow = Math.max(0, 1 - Math.abs(x - 160) / 120) * haze
      const teal = haze - glow
      px[y * W + x] = (255 << 24) | ((((c >> 16) & 255) * k + 74 * teal + 96 * glow) << 16) | ((((c >> 8) & 255) * k + 72 * teal + 122 * glow) << 8) | ((c & 255) * k + 44 * teal + 158 * glow)
    }
  }
}

/** Draws a plant standing `row` below the horizon; `tall` is its width at the front of the picture. */
function plant(g: G, name: 'bamboo' | 'tree' | 'banana' | 'fern' | 'log' | 'canopy', x: number, y: number, wide: number, edge: 0 | 1, flip: boolean): void {
  const full = sizeOf(`${name}0` as PartId)[0]
  const k = Math.max(0, Math.min(7, Math.round(Math.log(wide / full) / Math.log(0.72))))
  const id = `${name}${k}` as PartId
  const s = wide / sizeOf(id)[0]
  if (name === 'tree') grow(g, id, Math.round(x), Math.round(y - sizeOf(id)[1] * s), wide, flip)
  part(g, id, Math.round(x), Math.round(y), 0.5, edge, 0, flip ? -s : s, s)
}

/** A place where ways part: `at` is its distance along the way. Closed sides stay forest. */
export interface Crossing { at: number; left: boolean; up: boolean; right: boolean }
const DEEP = 11

/** Where something standing on the path `far` away is on the picture, and its size against one at the front. */
export function onPath(far: number, side: number, view: number): { x: number; y: number; s: number } {
  const y = K / far - 3
  return { x: 160 - (view * y) / 136 + (side * y) / 118, y: HORIZON + y, s: (y + 3) / 121 }
}
/** How far away the ostrich's own feet are. */
export const FEET = K / 121

export function drawForest(g: G, way: number, view: number, ms = way * 22, cross?: Crossing): void {
  g.imageSmoothingEnabled = false
  g.drawImage(back, Math.round(-16 - view * 0.35), HORIZON - 108)
  floor(way, view, cross)
  g.putImageData(ground, 0, HORIZON)

  const STEP = 15
  const first = Math.floor(way / STEP)
  for (let i = 9; i >= 0; i--) {
    const n = first + i
    const z = n * STEP - way + 4
    if (z < 4.4) continue
    const y = K / z - 3
    const s = (y + 3) / 130
    const mid = 160 - view * (y / 136)
    // Leaves close the path overhead.
    if (n % 2 === 0 && s > 0.22) {
      g.globalAlpha = Math.min(1, (s - 0.22) * 6)
      // Low enough to be seen, high enough for a long neck to pass.
      for (const k of [-1, 0, 1]) plant(g, 'canopy', mid + (k * 1.02 + (chance(n, 4) - 0.5) * 0.4) * 300 * s, HORIZON - (k ? 62 : 92) * s - 30 * s * chance(n + k, 6), 310 * s, 1, chance(n + k, 5) > 0.5)
      g.globalAlpha = 1
    }
    const off = cross ? n * STEP + 4 - cross.at : -99
    if (cross && !cross.up && off > DEEP && off < 60) {
      for (const k of [-1, 0, 1]) plant(g, k ? 'tree' : 'bamboo', mid + k * 105 * s, HORIZON + y + 2, 230 * s, 1, k < 0)
      plant(g, 'fern', mid + 40 * s, HORIZON + y + 4, 130 * s, 1, false)
      plant(g, 'fern', mid - 60 * s, HORIZON + y + 4, 130 * s, 1, true)
    }
    for (const side of [-1, 1]) {
      if (cross && off > -6 && off < DEEP + 3 && (side < 0 ? cross.left : cross.right)) continue
      const pick = chance(n, side + 7)
      const out = (1.72 + 0.75 + chance(n, side + 20) * 0.9) * 62 * s
      const name = pick < 0.34 ? 'tree' : pick < 0.72 ? 'bamboo' : 'banana'
      const wide = { tree: 250, bamboo: 250, banana: 180 }[name] * s
      plant(g, name, mid + side * (out + wide * 0.42), HORIZON + y + 2, wide, 1, side < 0 !== chance(n, 30) > 0.8)
      const low = chance(n, side + 40)
      if (low > 0.25) plant(g, low > 0.88 ? 'log' : 'fern', mid + side * (1.9 + low * 0.5) * 66 * s, HORIZON + y + 5 * s, 105 * s, 1, low > 0.6)
    }
    // Thin mist between one row of trees and the next.
    if (i === 7 || i === 5 || i === 3) {
      g.fillStyle = `rgb(150 172 150 / ${0.05 + i * 0.012})`
      for (let k = 0; k < 5; k++) {
        const w = 90 + 60 * chance(k, i)
        g.fillRect(Math.round(((k * 83 + ms * 0.006 * (i + 2)) % 420) - 90), Math.round(HORIZON + y - 7 + 9 * chance(k, i + 9)), Math.round(w), 3)
      }
    }
  }
  // Fireflies float towards us and blink.
  for (let i = 0; i < 16; i++) {
    const z = 8 + ((((i * 11.7 - way * 1) % 120) + 120) % 120)
    const s = 60 / z
    const x = 160 + (chance(i, 60) - 0.5) * 210 * s + Math.sin(ms / 700 + i * 2) * 9
    const y = HORIZON + 6 - (chance(i, 61) - 0.35) * 70 * s + Math.cos(ms / 900 + i) * 6
    const on = Math.sin(ms / 330 + i * 1.7)
    if (on < -0.2) continue
    g.fillStyle = 'rgb(200 220 90 / 0.25)'
    const r = z < 26 ? 2 : 1
    g.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2 + 1, r * 2 + 1)
    g.fillStyle = '#ecf7a0'
    g.fillRect(Math.round(x), Math.round(y), 1, 1)
  }
}
