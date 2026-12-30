import { played, type Flow } from '../flow'
import { FALL_MS, KNOCKS_MS, LEAD_MS, LIVES, TIMING } from '../sim/config'
import type { Ride } from '../sim/ride'
import type { Track } from '../sim/track'
import { drawArt, drawBackdrop, type ArtId } from './art'
import type { Fx } from './director'
import { back, easeOut, span } from './ease'
import { drawBursts, drawConfetti, drawGlitter, drawLostLamp, drawRays, drawRush, drawStars } from './effects'
import { drawForest } from './forest'
import { drawTree, type ClimbView } from './climb'
import { drawGlass } from './glass'
import { drawFall } from './fall'
import { drawCart, drawMine, drawRide, halo } from './mine'
import type { RunView } from './run'
import { MAP_START, MAP_STEP, MAP_DRAW_MS, mapNodes, routeUpTo } from './way'

type G = CanvasRenderingContext2D
const W = 320
const H = 240

export interface View {
  flow: Flow
  shake: number
  fx: Fx
  reducedMotion: boolean
  runView: RunView
  climbView: ClimbView
}

export function render(g: G, { flow, shake, fx, reducedMotion, runView, climbView }: View): void {
  g.save()
  if (shake > 0 && !reducedMotion) {
    g.translate(Math.round(Math.sin(shake * 40) * 4 * shake), Math.round(Math.cos(shake * 31) * 3 * shake))
  }
  const { scene, sceneMs, ride } = flow
  /** The clock of whatever only moves for show. */
  const show = reducedMotion ? 60000 : sceneMs
  const beat = (ms: number) => (reducedMotion ? 0 : Math.floor(sceneMs / ms))
  switch (scene) {
    case 'IDLE':
    case 'DIALING':
    case 'MENU':
      // The mine is already there, behind the snow of a tv without a signal.
      drawMine(g, reducedMotion ? 0 : performance.now() * 0.25, LEAD_MS[0])
      snow(g, reducedMotion ? 0 : performance.now())
      if (scene === 'IDLE') sleeper(g, show, fx, reducedMotion)
      break
    case 'ON_AIR':
      drawMine(g, 0, LEAD_MS[0])
      drawCart(g, 92 - 200 * (1 - easeOut(span(show, 80, 520))), 146)
      drawArt(g, beat(220) % 2 ? 'wave1' : 'wave0', 206, 208 + 190 * (1 - back(span(show, 260, 480))), 1, 'bottom')
      break
    case 'MAP':
      map(g, ride!.track, show, reducedMotion)
      break
    case 'RIDING':
      if (ride!.status === 'falling') fall(g, ride!, reducedMotion)
      else riding(g, ride!, reducedMotion)
      if (!reducedMotion) {
        drawBursts(g, fx)
        if (ride!.status !== 'falling') drawStars(g, fx)
        drawLostLamp(g, fx)
      }
      break
    case 'RUNNING':
      runView.draw(g, flow.run!, reducedMotion)
      if (!reducedMotion) {
        drawBursts(g, fx)
        drawLostLamp(g, fx)
      }
      break
    case 'CLIMBING':
      climbView.draw(g, flow.climb!, reducedMotion)
      if (!reducedMotion) {
        drawBursts(g, fx)
        drawLostLamp(g, fx)
      }
      break
    case 'GOAL':
      if (flow.game === 'rope') climbView.drawGoal(g, sceneMs, reducedMotion)
      else runView.drawGoal(g, sceneMs, reducedMotion)
      if (!reducedMotion) drawConfetti(g, sceneMs)
      break
    case 'TREASURE':
      if (sceneMs >= TIMING.drop) {
        const since = sceneMs - TIMING.drop
        if (!reducedMotion && since < 200) g.translate(0, Math.round(4 * (1 - since / 200)))
        drawBackdrop(g, 'treasure')
        halo(g, 206, 150, 40, 0.3)
        // Hop, hop, hop.
        drawArt(g, 'foot', W / 2, 166 - (reducedMotion ? 0 : Math.abs(Math.sin(since / 130)) * 11), 1, 'bottom')
        break
      }
      drawBackdrop(g, 'treasure')
      if (!reducedMotion) drawRays(g, W / 2, 34, sceneMs)
      halo(g, W / 2, 34, 74 + (beat(250) % 2) * 4, 1)
      // Jumps now and then, feet off the stone.
      if (beat(250) % 4 === 3) drawArt(g, 'win1', W / 2, 158, 1, 'bottom')
      else drawArt(g, 'win0', W / 2, 164 + 170 * (1 - back(span(show, 0, 520))), 1, 'bottom')
      if (!reducedMotion) drawGlitter(g, sceneMs, ['#ffd400', '#fff6c2'])
      break
    case 'KNOCK_SCREEN':
      if (!reducedMotion) jolt(g, sceneMs)
      if (flow.game === 'cart') drawMine(g, ride!.trackMs, LEAD_MS[0])
      else if (flow.game === 'ostrich') drawForest(g, 0, 0)
      else drawTree(g, 0)
      if (sceneMs < TIMING.oops) drawArt(g, `knock${knockFrame(sceneMs, reducedMotion)}` as ArtId, W / 2 + 6, 22)
      else if (sceneMs < TIMING.taunt) drawArt(g, 'oops', W / 2 + 6 + (reducedMotion ? 0 : beat(60) % 2), 22)
      else drawArt(g, 'taunt', W / 2 + 6 + [0, -5, 0, 5][beat(110) % 4], 22 + (beat(110) % 2) * 3)
      drawGlass(g, sceneMs, reducedMotion)
      break
    case 'RESULT':
      if (flow.game === 'ostrich') drawForest(g, 0, reducedMotion ? 0 : Math.sin(sceneMs / 2600) * 10, reducedMotion ? 0 : sceneMs)
      else if (flow.game === 'rope') drawTree(g, flow.climb!.status === 'finished' ? 1 : 0, reducedMotion ? 0 : Math.sin(sceneMs / 2600) * 7)
      else drawBackdrop(g, ride!.status === 'finished' ? 'treasure' : 'abyss', reducedMotion ? 0 : Math.sin(sceneMs / 2600) * 7, reducedMotion ? 0 : Math.cos(sceneMs / 3100) * 5)
      g.fillStyle = 'rgb(12 12 20 / 0.72)'
      g.fillRect(0, 0, W, H)
      if (played(flow).status !== 'finished') drawArt(g, 'sulk', 48, 234 + 110 * (1 - back(span(show, 500, 450))) - (beat(700) % 2), 1, 'bottom')
      if (reducedMotion) break
      if (flow.newBest) drawConfetti(g, sceneMs)
      else drawGlitter(g, sceneMs, ['#7fb9bb', '#8d8f9c'], 14)
      break
  }
  // Every cut between scenes is a flick of the channel.
  const flick = 1 - span(sceneMs, 0, FLICK_MS)
  if (!reducedMotion && flick > 0 && (scene === 'MAP' || scene === 'TREASURE' || scene === 'RESULT')) snow(g, sceneMs, flick)
  g.restore()
}

/** The whole picture jumps under his fist. */
function jolt(g: G, ms: number): void {
  const last = KNOCKS_MS.filter((at) => ms >= at).at(-1)
  const force = last === undefined ? 0 : 1 - span(ms, last, 150)
  const hard = last === KNOCKS_MS[KNOCKS_MS.length - 1] ? 2 : 1
  if (force) g.translate(Math.round(-3 * hard * force), Math.round(2 * hard * force))
}

/** He dozes in a corner of the picture until somebody touches the phone. */
function sleeper(g: G, ms: number, fx: Fx, still: boolean): void {
  const poked = fx.poke && fx.poke.age < 2600 ? fx.poke.age : null
  const up = poked === null ? back(span(ms, 1200, 500)) : 1
  const breath = still ? 0 : Math.sin(ms / 520) * 2
  const jump = poked === null || still ? 0 : 14 * Math.max(0, Math.sin(span(poked, 0, 260) * Math.PI))
  const id = poked === null ? 'dozeSmall' : poked < 900 ? 'oopsSmall' : 'laughSmall'
  drawArt(g, id, 278, 144 + 100 * (1 - up) + breath - jump)
}

function knockFrame(ms: number, still: boolean): number {
  if (still) return 1
  return KNOCKS_MS.some((t) => ms >= t && ms < t + 90) ? 1 : 0
}

const FLICK_MS = 220

/** Tv snow, with the bright bar that rolls over a picture without a signal. */
function snow(g: G, ms: number, strength = 1): void {
  g.save()
  g.globalAlpha = strength
  noise(g, Math.floor(ms / 80))
  g.fillStyle = 'rgb(190 200 220 / 0.09)'
  g.fillRect(0, (ms / 9) % (H + 80) - 60, W, 44)
  g.restore()
}

/** The same tick gives the same picture. */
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
  const since = segment > 0 ? trackMs - track.forks[segment - 1].at : still ? Infinity : trackMs / 2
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
  const since = FALL_MS - (ride.resumeAt - ride.timeMs)
  drawBackdrop(g, 'abyss')
  // Nothing falls before it has noticed; then it falls away from us, slowly at first.
  const t = still ? 0 : span(since, TIMING.hang, FALL_MS - TIMING.hang)
  if (t > 0) drawRush(g, since)
  const bob = still || t > 0 ? 0 : Math.sin(since / 90) * 2
  const flutter = t > 0 ? Math.sin(since / 47) * 1.5 : 0
  g.save()
  g.translate(W / 2 + flutter, 150 + bob + 46 * t * t - 14 * Math.sin(t * Math.PI))
  g.rotate(Math.sin(t * 5) * 0.08)
  const size = 1 - 0.42 * t * t
  g.scale(size, size)
  drawFall(g, still ? 900 : since)
  g.restore()
}

/* ---------- the map ---------- */

const RIGHT_WAY = '#b3202c'

/** The whole way is there from the start, pale; the red line then shows how to read it. */
function map(g: G, track: Track, ms: number, still: boolean): void {
  drawBackdrop(g, 'map')
  g.lineWidth = 5
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const { x: startX, y: startY } = MAP_START
  let [x, y] = [startX, startY]
  const way: [number, number][] = [[x, y + 10], [x, y]]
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
  const line = (points: [number, number][]) => {
    g.beginPath()
    points.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)))
    g.stroke()
  }
  g.strokeStyle = 'rgb(179 32 44 / 0.4)'
  line(way)
  g.strokeStyle = RIGHT_WAY
  const drawn = routeUpTo(way, span(ms, 0, MAP_DRAW_MS))
  line(drawn)
  g.fillStyle = RIGHT_WAY
  arrows.forEach(([ax, ay, sign], i) => {
    const s = back(span(ms, ((i + 0.6) / arrows.length) * MAP_DRAW_MS, 260))
    if (s > 0) path(g, [[ax + sign * 12 * s, ay], [ax, ay - 8 * s], [ax, ay + 8 * s]])
  })
  if (!still && ms > MAP_DRAW_MS) {
    // Then a light keeps running along it, again and again.
    const [px, py] = routeUpTo(way, ((ms - MAP_DRAW_MS) % 1300) / 1300).at(-1)!
    g.fillStyle = '#fff6e0'
    g.beginPath()
    g.arc(px, py, 4, 0, Math.PI * 2)
    g.fill()
  }
  halo(g, x, y - 14, still ? 26 : 26 + Math.sin(ms / 180) * 3, 0.7)
  drawArt(g, 'gem', x, y + 4, 1, 'bottom')
}
