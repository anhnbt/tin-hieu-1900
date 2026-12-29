import type { Flow } from '../flow'
import { FALL_MS, LEAD_MS, LIVES } from '../sim/config'
import type { Ride } from '../sim/ride'
import type { Item, Track } from '../sim/track'
import { project } from './project'
import { COLORS, drawSprite, type SpriteId } from './sprites'
import { MAP_START, MAP_STEP, mapNodes } from './way'

type G = CanvasRenderingContext2D
const W = 320
const H = 240

export interface View {
  flow: Flow
  shake: number
  reducedMotion: boolean
}

export function render(g: G, { flow, shake, reducedMotion }: View): void {
  g.save()
  if (shake > 0 && !reducedMotion) {
    g.translate(Math.round(Math.sin(shake * 40) * 4 * shake), Math.round(Math.cos(shake * 31) * 3 * shake))
  }
  const { scene, sceneMs, ride } = flow
  const beat = (ms: number) => (reducedMotion ? 0 : Math.floor(sceneMs / ms))
  switch (scene) {
    case 'IDLE':
    case 'DIALING':
      noise(g, reducedMotion ? 0 : Math.floor(performance.now() / 80))
      break
    case 'ON_AIR':
      tunnel(g, 0, LEAD_MS[0])
      drawSprite(g, 'cart', 0, 96, 178)
      drawSprite(g, 'tulo_wave', beat(220), 190, 140)
      break
    case 'MAP':
      map(g, ride!.track)
      break
    case 'RIDING':
      if (ride!.status === 'falling') fall(g, ride!, reducedMotion)
      else riding(g, ride!, reducedMotion)
      break
    case 'TREASURE':
      drawSprite(g, 'bg_treasure', 0, W / 2, H / 2)
      drawSprite(g, 'tulo_win', beat(250), W / 2, 136)
      break
    case 'KNOCK_SCREEN':
      tunnel(g, ride!.trackMs, LEAD_MS[0])
      // Knocks at the times the sound does: twice, a pause, twice.
      drawSprite(g, 'tulo_knock', knockFrame(sceneMs, reducedMotion), W / 2, 118)
      break
    case 'RESULT':
      g.fillStyle = '#10141f'
      g.fillRect(0, 0, W, H)
      break
  }
  g.restore()
}

function knockFrame(ms: number, still: boolean): number {
  if (still) return 3
  if (ms < 1100) return [0, 180, 750, 930].some((t) => ms >= t && ms < t + 90) ? 1 : 0
  return Math.floor(ms / 160) % 2 ? 3 : 2
}

/** Tv snow. The same tick gives the same picture. */
function noise(g: G, tick: number): void {
  g.fillStyle = '#1b1f27'
  g.fillRect(0, 0, W, H)
  let n = (tick % 97) * 7919 + 1
  for (let i = 0; i < 900; i++) {
    n = (n * 48271) % 2147483647
    g.fillStyle = n % 3 ? '#343a46' : '#596172'
    g.fillRect((n >> 4) % W, (n >> 13) % H, 3, 2)
  }
}

/* ---------- the mine ---------- */

const RING_MS = 350
const SIGHT = 1.8

function path(g: G, points: number[][]): void {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fill()
}

/** Walls, floor, sleepers, rails and timber frames, moving with `trackMs`. */
function tunnel(g: G, trackMs: number, lead: number): void {
  const first = Math.ceil(trackMs / RING_MS)
  const count = Math.ceil((lead * SIGHT) / RING_MS)
  const wall = (n: number) => {
    const far = Math.max(0, n * RING_MS - trackMs) / (lead * SIGHT)
    const tone = (n % 2 ? 58 : 46) * (1 - 0.75 * Math.min(1, far))
    return `rgb(${tone * 1.15} ${tone * 0.92} ${tone * 0.95})`
  }
  // Rings already passed still fill the edges of the picture.
  g.fillStyle = wall(first - 2)
  g.fillRect(-8, -8, W + 16, H + 16)
  for (let i = -1; i < count; i++) {
    const n = first + i
    const { scale: s, x, y } = project(n * RING_MS - trackMs, lead)
    g.fillStyle = wall(n)
    if (s <= 0 || s > 4) {
      g.fillRect(-8, -8, W + 16, H + 16)
      continue
    }
    const [w, top, floor] = [150 * s, 118 * s, 96 * s]
    path(g, [[x - w, y + floor], [x - w, y - top * 0.55], [x - w * 0.6, y - top], [x + w * 0.6, y - top], [x + w, y - top * 0.55], [x + w, y + floor]])
  }
  const end = project(lead * SIGHT, lead)
  g.fillStyle = '#07090f'
  g.fillRect(end.x - 14, end.y - 10, 28, 20)

  g.fillStyle = COLORS.woodDark
  for (let i = count * 2; i >= -1; i--) {
    const p = project((first + i / 2) * RING_MS - trackMs, lead)
    if (p.scale <= 0 || p.scale > 2) continue
    g.fillRect(p.x - 52 * p.scale, p.y + 92 * p.scale, 104 * p.scale, Math.max(1, 7 * p.scale))
  }
  for (const side of [-1, 1]) {
    g.fillStyle = COLORS.metal
    const at = (s: number, dx: number) => [160 + side * dx * s, 100 + 32 * s + 91 * s]
    path(g, [at(1.4, 32), at(1.4, 38), at(end.scale, 38), at(end.scale, 32)])
  }
  for (let i = count - 1; i >= -1; i--) {
    if ((first + i) % 3) continue
    const p = project((first + i) * RING_MS - trackMs, lead)
    if (p.scale <= 0 || p.scale > 3) continue
    drawSprite(g, 'frame_timber', 0, p.x, p.y, p.scale)
  }
}

/** Some of each obstacle are beams, some rocks; the same one keeps its look. */
function drawItem(g: G, item: Item, remaining: number, frame: number): void {
  const { scale: s, x, y } = project(remaining, item.lead)
  const look = (item.at / 25) % 2 ? 'beam' : 'rock'
  if (item.kind === 'goldLeft' || item.kind === 'goldRight') {
    drawSprite(g, 'gold', frame, x + (item.kind === 'goldLeft' ? -74 : 74) * s, y + 10 * s, s * 1.2)
  } else if (item.kind === 'top') {
    drawSprite(g, `obs_top_${look}` as SpriteId, 0, x, y - 44 * s, s)
  } else {
    drawSprite(g, `obs_side_${look}` as SpriteId, 0, x + (item.kind === 'left' ? -78 : 78) * s, y + 18 * s, s, item.kind === 'right')
  }
}

/** Two ways ahead. The one the switch points to is lit and has an arrow. */
function drawFork(g: G, ride: Ride, remaining: number, lead: number): void {
  const { scale: s, x, y } = project(remaining, lead)
  g.fillStyle = '#4a3b35'
  path(g, [[x - 150 * s, y + 97 * s], [x - 150 * s, y - 118 * s], [x + 150 * s, y - 118 * s], [x + 150 * s, y + 97 * s]])
  for (const side of ['left', 'right'] as const) {
    const lit = ride.switchDir === side
    const sign = side === 'left' ? -1 : 1
    const mx = x + sign * 74 * s
    g.fillStyle = COLORS.woodDark
    path(g, [[mx - 58 * s, y + 97 * s], [mx - 58 * s, y - 62 * s], [mx + 58 * s, y - 62 * s], [mx + 58 * s, y + 97 * s]])
    g.fillStyle = lit ? '#3d3a3a' : '#07090f'
    path(g, [[mx - 48 * s, y + 97 * s], [mx - 48 * s, y - 50 * s], [mx + 48 * s, y - 50 * s], [mx + 48 * s, y + 97 * s]])
    g.fillStyle = lit ? COLORS.lamp : COLORS.metalDark
    for (const r of [-1, 1]) {
      const near = x + r * 36 * s
      const far = mx + r * 9 * s
      path(g, [[near - 4 * s, y + 97 * s], [near + 4 * s, y + 97 * s], [far + 2 * s, y + 20 * s], [far - 2 * s, y + 20 * s]])
    }
    if (lit) {
      g.fillStyle = COLORS.lamp
      const ay = y - 14 * s
      path(g, [[mx + sign * 30 * s, ay], [mx - sign * 14 * s, ay - 24 * s], [mx - sign * 14 * s, ay + 24 * s]])
    }
  }
  drawSprite(g, 'sign_fork', 0, x, y - 60 * s, s)
}

function riding(g: G, ride: Ride, still: boolean): void {
  const { trackMs, track, timeMs } = ride
  const segment = Math.min(ride.nextFork, LEAD_MS.length - 1)
  const lead = LEAD_MS[segment]
  const fork = track.forks[ride.nextFork]
  const frame = still ? 0 : Math.floor(timeMs / 120)

  g.save()
  if (fork && ride.switchDir) {
    // Lean into the chosen way just before the fork.
    const turn = Math.max(0, 1 - (fork.at - trackMs) / 400)
    g.translate((ride.switchDir === 'left' ? 70 : -70) * turn * turn, 0)
  }
  tunnel(g, trackMs, lead)
  if (fork && trackMs >= fork.windowAt) drawFork(g, ride, fork.at - trackMs, lead)
  const near = track.items.filter((i) => i.segment === segment && i.at - trackMs <= i.lead && i.at - trackMs > -120)
  for (const item of near.filter((i) => i.at >= trackMs).reverse()) drawItem(g, item, item.at - trackMs, frame)
  g.restore()

  driver(g, ride, frame)
  for (const item of near.filter((i) => i.at < trackMs)) drawItem(g, item, item.at - trackMs, frame)

  // Into the dark behind a fork, then the eyes get used to it.
  const since = segment > 0 ? trackMs - track.forks[segment - 1].at : Infinity
  if (since < 300) {
    g.fillStyle = `rgb(5 7 12 / ${1 - since / 300})`
    g.fillRect(-8, -8, W + 16, H + 16)
  }
  for (let i = 0; i < LIVES; i++) drawSprite(g, 'lamp_life', i < ride.lives ? 0 : 1, 14 + i * 18, 13)
}

function driver(g: G, ride: Ride, frame: number): void {
  const rattle = ride.status === 'riding' ? frame % 2 : 0
  const safe = ride.status === 'riding' && ride.timeMs < ride.safeUntil
  g.save()
  if (safe) g.globalAlpha = 0.6
  if (ride.status === 'stalled') drawSprite(g, 'tulo_hit', frame, 160, 168)
  else if (ride.pose === 'left' || ride.pose === 'right') {
    drawSprite(g, 'tulo_lean', rattle, ride.pose === 'left' ? 142 : 178, 172, 1, ride.pose === 'right')
  } else drawSprite(g, ride.pose === 'duck' ? 'tulo_duck' : 'tulo_sit', rattle, 160, ride.pose === 'duck' ? 172 : 164)
  drawSprite(g, 'cart', frame, 160, 212 + rattle)
  g.restore()
}

function fall(g: G, ride: Ride, still: boolean): void {
  const t = 1 - (ride.resumeAt - ride.timeMs) / FALL_MS
  drawSprite(g, 'bg_abyss', 0, W / 2, H / 2)
  if (still) {
    drawSprite(g, 'cart_fall', 0, 170, 130)
    return
  }
  g.save()
  g.translate(110 + 80 * t, 72 + 230 * t * t)
  g.rotate(t * 3)
  drawSprite(g, 'cart_fall', Math.floor(ride.timeMs / 120), 0, 0, 1 - t * 0.5)
  g.restore()
}

/* ---------- the map ---------- */

const RIGHT_WAY = '#b3202c'

function map(g: G, track: Track): void {
  drawSprite(g, 'bg_map', 0, W / 2, H / 2)
  g.lineWidth = 5
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const { x: startX, y: startY } = MAP_START
  let [x, y] = [startX, startY]
  const way = [[x, y + 10], [x, y]]
  const arrows: [number, number, number][] = []
  for (const node of mapNodes(track.forks)) {
    const { sign } = node
    g.setLineDash([3, 8])
    g.strokeStyle = '#8b7a58'
    g.beginPath()
    g.moveTo(node.x, node.y)
    g.lineTo(node.x - sign * MAP_STEP.x, node.y - MAP_STEP.y * 0.55)
    g.stroke()
    arrows.push([node.x + sign * 34, node.y - 6, sign])
    x = node.x + sign * MAP_STEP.x
    y = node.y - MAP_STEP.y
    way.push([x, node.y - MAP_STEP.y * 0.6], [x, y])
  }
  g.setLineDash([])
  g.strokeStyle = RIGHT_WAY
  g.beginPath()
  way.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)))
  g.stroke()
  g.fillStyle = RIGHT_WAY
  for (const [ax, ay, sign] of arrows) path(g, [[ax + sign * 12, ay], [ax, ay - 8], [ax, ay + 8]])
  drawSprite(g, 'gold', 0, x, y - 12, 0.9)
}
