import { chosenDir, pendingAction, type Pose, type Ride } from '../sim/ride'
import type { Item } from '../sim/track'
import { drawArt, textures, type ArtId } from './art'
import { chance, easeOut, span } from './ease'
import { project } from './project'
import { paintTunnel, VIEW } from './tunnel'

type G = CanvasRenderingContext2D

const FRAME_MS = 700
const PROP_MS = 330
/** How far ahead things are drawn, in lead times. */
const SIGHT = 1.9
const HALF_POSE_MS = 120
const TURN_MS = 450
/** Middle of each opening in the picture of the fork. */
const OPENING = 71
const PALE = '#f4e3a8'

let layer: { canvas: HTMLCanvasElement; g: G; pixels: ImageData; words: Uint32Array } | null = null
let actor: { canvas: HTMLCanvasElement; g: G } | null = null
let glow: HTMLCanvasElement | null = null

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; g: G } {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return { canvas, g: canvas.getContext('2d')! }
}

/** A halo in rings, not a smooth one. */
export function halo(g: G, x: number, y: number, r: number, strength: number): void {
  if (!glow) {
    const made = makeCanvas(64, 64)
    for (const [size, alpha] of [[31, 0.1], [24, 0.12], [17, 0.15], [10, 0.22]]) {
      made.g.fillStyle = `rgb(255 205 120 / ${alpha})`
      made.g.beginPath()
      made.g.arc(32, 32, size, 0, Math.PI * 2)
      made.g.fill()
    }
    glow = made.canvas
  }
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.globalAlpha = strength
  g.drawImage(glow, Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2))
  g.restore()
}

/** Every second frame carries a lamp, left and right in turn. */
const lampSide = (n: number) => (n % 2 ? 0 : (n / 2) % 2 ? 1 : -1)

/** Rock, track and light. `forkMs` is the time until the fork ahead. */
function tunnel(g: G, trackMs: number, lead: number, forkMs: number | null, turning = false): void {
  if (!layer) {
    const made = makeCanvas(VIEW.w, VIEW.h)
    const pixels = made.g.createImageData(VIEW.w, VIEW.h)
    layer = { ...made, pixels, words: new Uint32Array(pixels.data.buffer) }
  }
  const lamps = []
  for (let n = Math.floor((trackMs - 700) / FRAME_MS); n * FRAME_MS < trackMs + lead * SIGHT; n++) {
    const ms = n * FRAME_MS - trackMs
    if (lampSide(n) && (forkMs === null || ms < forkMs)) lamps.push({ ms, side: lampSide(n) })
  }
  paintTunnel(layer.words, textures, { trackMs, lead, lamps, forkMs }, turning)
  layer.g.putImageData(layer.pixels, 0, 0)
  g.drawImage(layer.canvas, -VIEW.dx, -VIEW.dy)
}

interface Thing {
  ms: number
  draw(): void
}

/** Frames, lamps and what lies beside the track. */
function scenery(g: G, trackMs: number, lead: number, until: number): Thing[] {
  const things: Thing[] = []
  const behind = -lead / 12
  for (let n = Math.ceil((trackMs + behind) / FRAME_MS); n * FRAME_MS - trackMs < until; n++) {
    const ms = n * FRAME_MS - trackMs
    const { scale: s, x, y } = project(ms, lead)
    things.push({
      ms,
      draw() {
        drawArt(g, 'frame', x, y - 119 * s, s)
        const side = lampSide(n)
        if (!side) return
        const lx = x + side * 84 * s
        drawArt(g, 'lamp', lx, y - 98 * s, s)
        halo(g, lx, y - 62 * s, 58 * s, 1)
      },
    })
  }
  for (let n = Math.ceil((trackMs + behind) / PROP_MS); n * PROP_MS - trackMs < until; n++) {
    const pick = chance(n, 1)
    if (pick > 0.62) continue
    const id: ArtId = pick < 0.3 ? 'boulders' : pick < 0.48 ? 'crystals' : 'crate'
    const side = chance(n, 2) < 0.5 ? -1 : 1
    const ms = n * PROP_MS - trackMs + 90
    const { scale: s, x, y } = project(ms, lead)
    things.push({ ms, draw: () => drawArt(g, id, x + side * (128 + 12 * chance(n, 3)) * s, y + 99 * s, s, 'bottom', side > 0) })
  }
  return things
}

function dust(g: G, trackMs: number, lead: number, until: number): void {
  g.fillStyle = 'rgb(255 232 180 / 0.55)'
  const span = lead * 1.1
  for (let i = 0; i < 26; i++) {
    const ms = (((chance(i, 7) * span - trackMs) % span) + span) % span
    if (ms > until) continue
    const { scale: s, x, y } = project(ms, lead)
    const size = s > 0.6 ? 2 : 1
    g.fillRect(Math.round(x + (chance(i, 8) * 260 - 130) * s), Math.round(y + (chance(i, 9) * 170 - 100) * s), size, size)
  }
}

/** Some of each obstacle are beams, some rocks; the same one keeps its look. */
function drawItem(g: G, item: Item, ms: number, frame: number): void {
  const { scale: s, x, y } = project(ms, item.lead)
  const beam = (item.at / 25) % 2 === 1
  switch (item.kind) {
    case 'goldLeft':
    case 'goldRight': {
      const gx = x + (item.kind === 'goldLeft' ? -72 : 72) * s
      halo(g, gx, y + 12 * s, 34 * s, 0.8)
      drawArt(g, `gold${frame % 4}` as ArtId, gx, y - 6 * s, s)
      break
    }
    case 'top':
      drawArt(g, beam ? 'topBeam' : 'topRock', x, y - (beam ? 114 : 118) * s, s)
      break
    default: {
      const side = item.kind === 'left' ? -1 : 1
      const [id, reach, top]: [ArtId, number, number] = beam ? ['sideBeam', 82, 14] : ['sideRock', 87, 60]
      // Once more further out: its cut edge must not show when the view sways.
      if (s > 0.6) drawArt(g, id, x + side * (reach + 16) * s, y - top * s, s, 'top', side > 0)
      drawArt(g, id, x + side * reach * s, y - top * s, s, 'top', side > 0)
    }
  }
}

/** Two ways ahead. The one the switch points to is lit and has an arrow. */
function drawFork(g: G, ride: Ride, ms: number, lead: number): void {
  const { scale: s, x, y } = project(ms, lead)
  const top = y - 118 * s
  const way = chosenDir(ride)
  drawArt(g, 'fork', x, top, s)
  for (const side of [-1, 1]) {
    const lit = way === (side < 0 ? 'left' : 'right')
    const mx = x + side * OPENING * s
    // The rails run on over the threshold.
    g.strokeStyle = lit ? '#c9b98f' : '#5a5550'
    g.lineWidth = Math.max(1, 5 * s)
    for (const rail of [-1, 1]) {
      g.beginPath()
      g.moveTo(x + side * 74 * s + rail * 60 * s, top + 215 * s)
      g.lineTo(mx + rail * 22 * s, top + 164 * s)
      g.stroke()
    }
    if (!lit) continue
    halo(g, mx, top + 112 * s, 62 * s, 1)
    halo(g, mx, top + 120 * s, 40 * s, 1)
    // Gone before it would cover the driver.
    if (ms < 280) continue
    const ay = top + 106 * s
    g.beginPath()
    g.moveTo(mx + side * 27 * s, ay)
    g.lineTo(mx - side * 15 * s, ay - 23 * s)
    g.lineTo(mx - side * 15 * s, ay + 23 * s)
    g.closePath()
    g.fillStyle = PALE
    g.fill()
    g.lineWidth = Math.max(1, 2.5 * s)
    g.strokeStyle = '#17120f'
    g.stroke()
  }
}

/** The tunnel without a ride in it, for the scenes before and after. */
export function drawMine(g: G, trackMs: number, lead: number): void {
  const until = lead * SIGHT
  tunnel(g, trackMs, lead, null)
  for (const t of scenery(g, trackMs, lead, until).sort((a, b) => b.ms - a.ms)) t.draw()
}

export function drawCart(g: G, x: number, y: number, driver?: () => void): void {
  drawArt(g, 'cartBack', x, y)
  driver?.()
  drawArt(g, 'cartFront', x, y + 30)
}

export function poseFrame(r: Pick<Ride, 'pose' | 'from' | 'poseSince' | 'timeMs' | 'status'>): { name: ArtId; side: number } {
  if (r.status === 'stalled') return { name: 'hit', side: 0 }
  const half = r.timeMs - r.poseSince < HALF_POSE_MS
  const shown = r.pose === 'sit' && half ? r.from : r.pose
  if (shown === 'sit') return { name: 'sit', side: 0 }
  if (shown === 'duck') return { name: half ? 'duckHalf' : 'duck', side: 0 }
  return { name: half ? 'leanHalf' : 'lean', side: shown === 'left' ? -1 : 1 }
}

const LEAN_PX = { lean: 22, leanHalf: 9 } as Partial<Record<ArtId, number>>

/** Where the driver will be once the line has delivered the last press. */
function ghost(g: G, ride: Ride): void {
  const next = pendingAction(ride)
  if (!next || next === ride.pose || ride.status !== 'riding') return
  const { name, side } = poseFrame({ status: 'riding', pose: next, from: next, poseSince: -HALF_POSE_MS, timeMs: 0 })
  g.save()
  g.globalAlpha = 0.45
  drawArt(g, name, 160 + side * (LEAN_PX[name] ?? 0), 218, 1, 'bottom', side > 0)
  g.restore()
}

function driver(g: G, ride: Ride, frame: number): void {
  // Pale after a blow, as one picture: the driver must not show through the cart.
  const pale = ride.status === 'riding' && ride.timeMs < ride.safeUntil
  if (pale) actor ??= makeCanvas(320, 260)
  const a = pale ? actor!.g : g
  if (pale) a.clearRect(0, 0, 320, 260)
  const { name, side } = poseFrame(ride)
  const rattle = ride.status === 'riding' ? frame % 2 : 0
  const lean = side * (LEAN_PX[name] ?? 9)
  const jolt = ride.status === 'stalled' ? [0, 3, -2, 1][frame % 4] : 0
  drawCart(a, 160 + Math.sign(lean) * 2 + jolt, 174 + rattle, () => drawArt(a, name, 160 + lean + jolt, 218 - rattle, 1, 'bottom', side > 0))
  if (!pale) return
  g.save()
  g.globalAlpha = 0.65
  g.drawImage(actor!.canvas, 0, 0)
  g.restore()
}

const sideOf = (pose: Pose) => (pose === 'left' ? -1 : pose === 'right' ? 1 : 0)

/** The eye goes along a little with the driver. */
function sway(g: G, r: Ride): void {
  const t = easeOut(span(r.timeMs, r.poseSince, 240))
  const mix = (from: number, to: number) => from + (to - from) * t
  const dip = (pose: Pose) => (pose === 'duck' ? 3 : 0)
  g.translate(Math.round(-9 * mix(sideOf(r.from), sideOf(r.pose))), Math.round(-mix(dip(r.from), dip(r.pose))))
}

export function drawRide(g: G, ride: Ride, lead: number, segment: number, still: boolean): void {
  const { trackMs, track, timeMs } = ride
  const fork = track.forks[ride.nextFork]
  const forkMs = fork && trackMs >= fork.windowAt ? fork.at - trackMs : null
  const until = Math.min(lead * SIGHT, forkMs ?? Infinity)
  const frame = still ? 0 : Math.floor(timeMs / 120)

  g.save()
  if (!still) sway(g, ride)
  const way = forkMs === null ? null : chosenDir(ride)
  const turning = forkMs !== null && forkMs < TURN_MS && way !== null
  if (turning) {
    // Drive into the chosen opening.
    const turn = (1 - forkMs / TURN_MS) ** 2
    const zoom = 1 + 0.5 * turn
    g.translate(160, 130)
    g.scale(zoom, zoom)
    g.translate(-160 + (way === 'left' ? 74 : -74) * turn, -130)
  }
  tunnel(g, trackMs, lead, forkMs, turning)
  const things = scenery(g, trackMs, lead, until)
  if (forkMs !== null) things.push({ ms: forkMs, draw: () => drawFork(g, ride, forkMs, lead) })
  for (const item of track.items) {
    const ms = item.at - trackMs
    if (item.segment === segment && ms <= item.lead && ms > -120) things.push({ ms, draw: () => drawItem(g, item, ms, frame) })
  }
  things.sort((a, b) => b.ms - a.ms)
  for (const t of things) if (t.ms >= 0) t.draw()
  dust(g, trackMs, lead, until)
  g.restore()

  ghost(g, ride)
  driver(g, ride, frame)
  for (const t of things) if (t.ms < 0) t.draw()
}
