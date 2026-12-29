import { KNOCKS_MS } from '../sim/config'
import { makeRng } from '../sim/rng'

type G = CanvasRenderingContext2D
type Point = [number, number]
const W = 320
const H = 240

/** Where his fist meets the glass. */
export const HIT_AT: Point = [95, 158]
const RAYS = 12
/** Distances from the fist at which a ray bends. */
const BENDS = [0, 9, 20, 34, 58, 92, 140, 200, 290]
/** How many bends the cracks have passed after each knock. */
const REACH = [0, 2, 3, 5, BENDS.length - 1]
const SHARD_MS = 1300

const rng = makeRng(1900)
const rays: Point[][] = Array.from({ length: RAYS }, (_, i) => {
  const angle = ((i + rng() * 0.75) / RAYS) * Math.PI * 2
  return BENDS.map((bend) => {
    // Uneven on purpose: even rings look like a spider's web.
    const far = bend * (0.75 + rng() * 0.5)
    const a = angle + (rng() - 0.5) * 0.26
    return [Math.round(HIT_AT[0] + Math.cos(a) * far), Math.round(HIT_AT[1] + Math.sin(a) * far)]
  })
})
/** Slanting cracks from ray to ray, at the bend where they appear. */
const rungs = rays.flatMap((ray, i) =>
  BENDS.flatMap((_, bend) => {
    if (bend === 0 || bend > 6 || rng() > 0.3) return []
    const [from, to] = [ray[bend], rays[(i + 1) % RAYS][bend + (rng() < 0.5 ? 1 : -1)]]
    const slip = () => (rng() - 0.5) * BENDS[bend] * 0.25
    const middle: Point = [Math.round((from[0] + to[0]) / 2 + slip()), Math.round((from[1] + to[1]) / 2 + slip())]
    return [{ bend: bend + 1, line: [from, middle, to] }]
  }),
)
const shards = Array.from({ length: 22 }, () => {
  const a = rng() * Math.PI * 2
  return { a, far: 6 + rng() * 46, speed: 30 + rng() * 90, spin: (rng() - 0.5) * 12, size: 3 + rng() * 8 }
})

/** How many times he has knocked by now. */
export const knocksBy = (ms: number): number => KNOCKS_MS.filter((at) => ms >= at).length

/** The cracks after so many knocks, as lines. */
export function cracks(knocks: number): Point[][] {
  const reach = REACH[knocks]
  if (!reach) return []
  return [
    // Every third ray stays short until the glass gives way.
    ...rays.map((ray, i) => ray.slice(0, reach + (knocks < 4 && i % 3 === 0 ? 0 : 1))),
    ...rungs.filter(({ bend }) => bend <= (knocks < 4 ? reach - 1 : reach)).map(({ line }) => line),
  ]
}

/** The splinters in the air, thrown out by the last knock and pulled down. */
export function shardsAt(ms: number): { x: number; y: number; turn: number; size: number }[] {
  const t = (ms - KNOCKS_MS[KNOCKS_MS.length - 1]) / 1000
  if (t < 0 || t * 1000 > SHARD_MS) return []
  return shards.map(({ a, far, speed, spin, size }) => ({
    x: HIT_AT[0] + Math.cos(a) * (far + speed * t),
    y: HIT_AT[1] + Math.sin(a) * (far + speed * t) - 50 * t + 260 * t * t,
    turn: a + spin * t,
    size,
  }))
}

/** A line of whole pixels: the canvas would blur a stroke. */
function pixelLine(g: G, [x0, y0]: Point, [x1, y1]: Point, dx: number, dy: number): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n)
    const y = Math.round(y0 + ((y1 - y0) * i) / n)
    if (x < 0 || y < 0 || x >= W || y >= H) continue
    g.fillRect(x + dx, y + dy, 1, 1)
  }
}

function shape(g: G, points: Point[]): void {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
}

/** The broken glass in front of the picture. `still` leaves out all that flies and flashes. */
export function drawGlass(g: G, ms: number, still: boolean): void {
  const knocks = knocksBy(ms)
  if (!knocks) return
  const broken = knocks === KNOCKS_MS.length

  if (broken) {
    // Loose pieces sit a little askew, so the picture behind them jumps at their edges.
    rays.forEach((ray, i) => {
      const next = rays[(i + 1) % RAYS]
      const from = 2 + (i % 3)
      g.save()
      shape(g, [ray[from], ...ray.slice(from + 1), ...next.slice(from).reverse()])
      g.clip()
      g.drawImage(g.canvas, 0, 0, W, H, ((i * 2) % 5) - 2, ((i * 3) % 5) - 2, W, H)
      if (i % 3 === 0) {
        g.fillStyle = 'rgb(214 236 255 / 0.13)'
        g.fillRect(0, 0, W, H)
      }
      g.restore()
    })
  }

  const lines = cracks(knocks)
  for (const [colour, dx, dy] of [['rgb(10 14 24 / 0.65)', 1, 1], ['rgb(232 246 255 / 0.9)', 0, 0]] as const) {
    g.fillStyle = colour
    for (const line of lines) for (let i = 1; i < line.length; i++) pixelLine(g, line[i - 1], line[i], dx, dy)
  }
  if (broken) {
    // The hole his fist left, with a bright broken edge.
    const edge = rays.flatMap((ray, i) => [ray[2 + (i % 2)], ray[1]])
    g.fillStyle = '#080a10'
    shape(g, edge)
    g.fill()
    g.fillStyle = '#e8f6ff'
    edge.forEach((from, i) => pixelLine(g, from, edge[(i + 1) % edge.length], 0, 0))
  }
  if (still) return

  for (const { x, y, turn, size } of shardsAt(ms)) {
    const corner = (a: number, r: number): Point => [Math.round(x + Math.cos(turn + a) * r), Math.round(y + Math.sin(turn + a) * r)]
    const corners = [corner(0, size), corner(2.2, size * 0.7), corner(3.9, size * 0.8)]
    g.fillStyle = 'rgb(196 226 244 / 0.75)'
    shape(g, corners)
    g.fill()
    g.fillStyle = '#ffffff'
    pixelLine(g, corners[0], corners[1], 0, 0)
  }
}
