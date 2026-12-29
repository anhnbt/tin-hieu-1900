import type { Flow } from '../flow'
import { FALL_MS, KNOCKS_MS, LEAD_MS, LIVES } from '../sim/config'
import type { Ride } from '../sim/ride'
import type { Track } from '../sim/track'
import { drawArt, drawBackdrop, type ArtId } from './art'
import { drawGlass } from './glass'
import { drawCart, drawMine, drawRide, halo } from './mine'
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
      // The mine is already there, behind the snow of a tv without a signal.
      drawMine(g, 0, LEAD_MS[0])
      noise(g, reducedMotion ? 0 : Math.floor(performance.now() / 80))
      break
    case 'ON_AIR':
      drawMine(g, 0, LEAD_MS[0])
      drawCart(g, 92, 146)
      drawArt(g, beat(220) % 2 ? 'wave1' : 'wave0', 206, 208, 1, 'bottom')
      break
    case 'MAP':
      map(g, ride!.track)
      break
    case 'RIDING':
      if (ride!.status === 'falling') fall(g, ride!, reducedMotion)
      else riding(g, ride!, reducedMotion)
      break
    case 'TREASURE':
      drawBackdrop(g, 'treasure')
      halo(g, W / 2, 34, 74 + (beat(250) % 2) * 4, 1)
      // Jumps now and then, feet off the stone.
      if (beat(250) % 4 === 3) drawArt(g, 'win1', W / 2, 158, 1, 'bottom')
      else drawArt(g, 'win0', W / 2, 164, 1, 'bottom')
      break
    case 'KNOCK_SCREEN':
      drawMine(g, ride!.trackMs, LEAD_MS[0])
      drawArt(g, `knock${knockFrame(sceneMs, reducedMotion)}` as ArtId, W / 2 + 6, 22)
      drawGlass(g, sceneMs, reducedMotion)
      break
    case 'RESULT':
      drawBackdrop(g, ride!.status === 'finished' ? 'treasure' : 'abyss')
      g.fillStyle = 'rgb(12 12 20 / 0.72)'
      g.fillRect(0, 0, W, H)
      break
  }
  g.restore()
}

function knockFrame(ms: number, still: boolean): number {
  if (still) return 3
  if (ms < 1100) return KNOCKS_MS.some((t) => ms >= t && ms < t + 90) ? 1 : 0
  return Math.floor(ms / 160) % 2 ? 3 : 2
}

/** Tv snow. The same tick gives the same picture. */
function noise(g: G, tick: number): void {
  g.fillStyle = 'rgb(20 23 32 / 0.74)'
  g.fillRect(0, 0, W, H)
  let n = (tick % 97) * 7919 + 1
  for (let i = 0; i < 900; i++) {
    n = (n * 48271) % 2147483647
    g.fillStyle = n % 3 ? 'rgb(82 88 102 / 0.5)' : 'rgb(150 158 176 / 0.55)'
    g.fillRect((n >> 4) % W, (n >> 13) % H, 3, 2)
  }
}

/* ---------- the mine ---------- */

function riding(g: G, ride: Ride, still: boolean): void {
  const { trackMs, track } = ride
  const segment = Math.min(ride.nextFork, LEAD_MS.length - 1)
  drawRide(g, ride, LEAD_MS[segment], segment, still)

  // Into the dark behind a fork, then the eyes get used to it.
  const since = segment > 0 ? trackMs - track.forks[segment - 1].at : Infinity
  if (since < 300) {
    g.fillStyle = `rgb(5 7 12 / ${1 - since / 300})`
    g.fillRect(-8, -8, W + 16, H + 16)
  }
  for (let i = 0; i < LIVES; i++) drawArt(g, i < ride.lives ? 'life' : 'lifeLost', 18 + i * 22, 7)
}

function path(g: G, points: number[][]): void {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fill()
}

function fall(g: G, ride: Ride, still: boolean): void {
  const t = 1 - (ride.resumeAt - ride.timeMs) / FALL_MS
  drawBackdrop(g, 'abyss')
  if (still) {
    drawArt(g, 'fall0', 168, 80)
    return
  }
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(132 + 40 * t, 84 + 190 * t * t)
  const over = t > 0.45
  g.rotate(over ? (t - 0.6) * 1.6 : t * 1.4)
  const scale = 1 - t * 0.5
  drawArt(g, over ? 'fall1' : 'fall0', 0, -52 * scale, scale)
  g.restore()
}

/* ---------- the map ---------- */

const RIGHT_WAY = '#b3202c'

function map(g: G, track: Track): void {
  drawBackdrop(g, 'map')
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
  halo(g, x, y - 14, 26, 0.7)
  drawArt(g, 'gem', x, y + 4, 1, 'bottom')
}
