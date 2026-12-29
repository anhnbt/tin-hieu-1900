import { FAR, NEAR } from './project'

/**
 * The tunnel as a box around the viewer. Every pixel looks up its place on a wall once; per frame
 * only the distance along the tunnel and the light change. Knows nothing about canvases.
 */
export const LEFT = 0
export const RIGHT = 1
export const CEILING = 2
export const FLOOR = 3
/** Distance from the middle to each side, where the scale is 1. */
export const HALF_WIDTH = 150
const TOP = 118 - (NEAR.y - FAR.y)
const BOTTOM = 97 + (NEAR.y - FAR.y)

/** The picture with a margin, for shaking and for turning into a fork. */
export const VIEW = { w: 400, h: 256, dx: 40, dy: 8 }

/** Distance of the scale-1 slice from the eye, in texels. */
const FOCUS = 160
const VOID_SCALE = 0.05
/** Depth is kept as scale, in this many steps up to `MAX_SCALE`. */
const STEPS = 320
const MAX_SCALE = 1.6

export interface Texture {
  w: number
  /** Copies averaged by 1, 2, 4… along each axis: levels[across][along]. */
  levels: { data: Uint32Array; w: number; h: number }[][]
}
/** `u` runs across the tunnel, `v` along it. */
export interface Textures {
  wall: Texture
  ceiling: Texture
  floor: Texture
}
export interface Paint {
  trackMs: number
  lead: number
  /** Lamps by the time until the cart reaches them; side -1 is left. */
  lamps: { ms: number; side: number }[]
  /** Time until the fork ahead, or null. */
  forkMs: number | null
}

const ACROSS = 4
const ALONG = 6

function halve(src: Uint32Array, w: number, h: number, dx: number, dy: number): Uint32Array {
  const nw = w >> dx
  const nh = h >> dy
  const out = new Uint32Array(nw * nh)
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const a = src[(y << dy) * w + (x << dx)]
      const b = src[((y << dy) + dy) * w + (x << dx) + dx]
      // Average of each byte without carrying into the next one.
      out[y * nw + x] = (((a ^ b) & 0xfefefefe) >>> 1) + (a & b)
    }
  }
  return out
}

export function makeTexture(w: number, h: number, data: Uint32Array): Texture {
  const levels: Texture['levels'] = []
  let first = data
  for (let a = 0; a < ACROSS; a++) {
    if (a) first = halve(first, w >> (a - 1), h, 1, 0)
    const row = [{ data: first, w: w >> a, h }]
    for (let l = 1; l < ALONG; l++) {
      const p = row[l - 1]
      row.push({ data: halve(p.data, p.w, p.h, 0, 1), w: p.w, h: p.h >> 1 })
    }
    levels.push(row)
  }
  return { w, levels }
}

export function planeAt(x: number, y: number): { side: number; scale: number; across: number } {
  const dx = x - FAR.x
  const dy = y - FAR.y
  const sx = Math.abs(dx) / HALF_WIDTH
  const sy = dy > 0 ? dy / BOTTOM : -dy / TOP
  if (sx > sy) return { side: dx < 0 ? LEFT : RIGHT, scale: sx, across: dy / sx }
  return { side: dy > 0 ? FLOOR : CEILING, scale: sy, across: sy ? dx / sy : 0 }
}

const texelsPerMs = (lead: number) => (7 * FOCUS) / lead
const REACH = [HALF_WIDTH, HALF_WIDTH, TOP, BOTTOM]

/* ---------- looked up once ---------- */

const N = VIEW.w * VIEW.h
const sideOf = new Uint8Array(N)
const stepOf = new Uint16Array(N)
const acrossOf = new Int16Array(N)
const depthOf = new Float32Array(N)
const levelAcross = new Uint8Array(N)
const levelAlong = new Uint8Array(N)
for (let i = 0; i < N; i++) {
  const x = (i % VIEW.w) - VIEW.dx + 0.5
  const y = Math.floor(i / VIEW.w) - VIEW.dy + 0.5
  const { side, scale, across } = planeAt(x, y)
  const z = FOCUS / Math.max(scale, VOID_SCALE)
  sideOf[i] = side
  stepOf[i] = scale < VOID_SCALE ? 0 : Math.min(STEPS - 1, Math.round((scale / MAX_SCALE) * STEPS))
  acrossOf[i] = Math.floor(across)
  depthOf[i] = z
  levelAcross[i] = Math.min(ACROSS - 1, Math.max(0, Math.floor(Math.log2(1 / scale))))
  // How many texels along the tunnel one pixel covers here.
  levelAlong[i] = Math.min(ALONG - 1, Math.max(0, Math.round(Math.log2((z * z) / (FOCUS * REACH[side])))))
}

/* ---------- light ---------- */

const SHADES = 14
/** For each side, depth and dither: how much red, green and blue is left, of 256. */
const shade = new Uint16Array(4 * STEPS * 2 * 3)
const haze = new Uint8Array(STEPS)

function light(p: Paint): void {
  const k = texelsPerMs(p.lead)
  for (let step = 1; step < STEPS; step++) {
    const z = (FOCUS * STEPS) / (step * MAX_SCALE)
    haze[step] = Math.round(22 * (1 - Math.exp(-z / 1300)))
    const fade = Math.exp(-Math.max(0, z - FOCUS) / 900)
    const helmet = 0.28 * Math.exp(-(((z - 330) / 260) ** 2))
    for (let side = 0; side < 4; side++) {
      let warm = helmet
      for (const lamp of p.lamps) {
        const far = (z - FOCUS - lamp.ms * k) / 125
        const same = side === CEILING ? 0.8 : side === FLOOR ? 0.75 : (side === LEFT) === lamp.side < 0 ? 1 : 0.45
        warm += 0.95 * same * Math.exp(-far * far)
      }
      const seen = 0.2 + 0.8 * Math.exp(-z / 1500)
      warm = Math.min(1.1, warm) * seen
      const cool = 0.56 * fade
      for (let d = 0; d < 2; d++) {
        const step01 = (v: number) => Math.floor(v * SHADES + (d ? 0.75 : 0.25)) / SHADES
        const at = ((side * STEPS + step) * 2 + d) * 3
        const [w, c] = [step01(warm), step01(cool)]
        shade[at] = Math.min(380, 256 * (c * 0.86 + w * 0.92))
        shade[at + 1] = Math.min(380, 256 * (c * 0.92 + w * 0.8))
        shade[at + 2] = Math.min(380, 256 * (c * 1.2 + w * 0.58))
      }
    }
  }
}

/* ---------- every frame ---------- */

/** Length of the curve in which the track parts, and how far apart it ends, in texels. */
const CURVE = 420
const PART = 74
const VOID = 0xff0f0a0a

/** Everything about a pixel that never changes, packed for the loop below. */
const shadeAt = new Uint16Array(N)
const copyOf = new Uint8Array(N)
for (let i = 0; i < N; i++) {
  shadeAt[i] = ((sideOf[i] * STEPS + stepOf[i]) * 2 + ((i + Math.floor(i / VIEW.w)) & 1)) * 3
  copyOf[i] = (sideOf[i] * ACROSS + levelAcross[i]) * ALONG + levelAlong[i]
}

/** `margin` false leaves out the edges that only show while the picture turns. */
export function paintTunnel(out: Uint32Array, t: Textures, p: Paint, margin = true): void {
  light(p)
  const k = texelsPerMs(p.lead)
  // Positive, so that cutting off the fraction rounds down.
  const moved = ((p.trackMs * k) % 512) + 512 - FOCUS
  const curveZ = p.forkMs === null ? Infinity : FOCUS + p.forkMs * k - CURVE
  const copies = [t.wall, t.wall, t.ceiling, t.floor].flatMap((tex) => tex.levels.flat())
  const half = [t.wall, t.wall, t.ceiling, t.floor].map((tex) => tex.w >> 1)
  const spare = margin ? 0 : VIEW.dx - 8
  for (let y = 0; y < VIEW.h; y++) {
    const end = (y + 1) * VIEW.w - spare
    for (let i = y * VIEW.w + spare; i < end; i++) {
      if (!stepOf[i]) {
        out[i] = VOID
        continue
      }
      const side = sideOf[i]
      const z = depthOf[i]
      let u = acrossOf[i]
      if (side === FLOOR && z > curveZ) {
        const c = Math.min(1, (z - curveZ) / CURVE)
        u = Math.abs(u) - ((PART * c * c) | 0)
      }
      const copy = copies[copyOf[i]]
      const w = copy.w
      const c = copy.data[(((moved + z) >> levelAlong[i]) & (copy.h - 1)) * w + (((u + half[side]) >> levelAcross[i]) & (w - 1))]
      const at = shadeAt[i]
      const h = haze[stepOf[i]]
      const r = (((c & 255) * shade[at]) >> 8) + h
      const g = ((((c >> 8) & 255) * shade[at + 1]) >> 8) + h
      const b = ((((c >> 16) & 255) * shade[at + 2]) >> 8) + h + (h >> 1)
      out[i] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)
    }
  }
}
