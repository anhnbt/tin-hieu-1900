import { RUN, type Run } from '../sim/run'
import { back, span } from './ease'
import { drawForest } from './forest'
import { GROUND } from './ostrich'
import { part, type G, type PartId } from './parts'
import { BIRD_HIP, BOAR_HIP, drawBirdSide, drawBoarSide, drawMiner, type BirdPose, type Pose } from './puppet'

/** Where in a film the picture changes, in ms after the blow. */
export const CUTS = { flungFrom: 110, flungTo: 1400, honey: 700, faint: 170 }

/** A pose standing on the ground, that squashes when it appears and then breathes. */
function pose(g: G, id: PartId, x: number, since: number, still: boolean): void {
  const land = still ? 0 : Math.exp(-since / 130) * Math.cos(since / 45)
  const breath = still ? 0 : Math.sin(since / 190) * 0.008
  const s = 1 + land * 0.14 - breath
  part(g, id, x, GROUND + 3, 0.5, 1, 0, s, 1 - land * 0.16 + breath)
}

function shadow(g: G, x: number, wide: number): void {
  g.fillStyle = 'rgb(6 14 14 / 0.45)'
  g.beginPath()
  g.ellipse(x, GROUND + 1, wide, 7, 0, 0, 7)
  g.fill()
}

const RIDER = 0.62
const STANDING: BirdPose = { turn: 0, neck: 0, shocked: false, near: [0, 0], far: [0, 0], wing: null }
const SEATED: Pose = { turn: 0, head: 0, near: [-30, -40], far: [-46, -30], nearLeg: [-34, 44], farLeg: null, scarf: 190, face: 0, hat: [0, 0, 0] }

/** The bird on the ground at `x`, facing right (1) or left (-1), `up` px in the air. */
function bird(g: G, x: number, up: number, facing: number, p: BirdPose, rider?: () => void): void {
  g.save()
  g.translate(x, GROUND - BIRD_HIP - up)
  g.scale(facing, 1)
  drawBirdSide(g, p, rider)
  g.restore()
}
function rides(g: G, p: Pose, facing: 1 | -1 = 1, over?: () => void): void {
  g.scale(RIDER * facing, RIDER)
  drawMiner(g, p, over)
}
/** A leg in full run: down it goes back, up it comes forward folded. */
const stride = (p: number): [number, number] => [34 * Math.sin(p), -14 + 62 * Math.max(0, -Math.cos(p))]

/** The two of them while something befalls them. False: nothing special, draw them as always. */
export function drawFilm(g: G, r: Run, x: number, way: number, still: boolean): boolean {
  const t = r.sinceMs
  if (r.status === 'tired' && t > 500) {
    shadow(g, x, 66)
    pose(g, 'faint', x, t - 500, still)
    return true
  }
  // The last moments of every film belong to the start of the run.
  if (r.status !== 'hit' || r.lastsMs - t <= RUN.windupMs) return false
  if (r.met === 'bamboo') {
    if (t < CUTS.flungFrom) return false
    if (t < CUTS.flungTo) {
      const u = span(t, CUTS.flungFrom, CUTS.flungTo - CUTS.flungFrom)
      shadow(g, x, 44)
      // The bird looks after him, and flaps as if that could help.
      const flap = still ? 0 : Math.sin(t / 48)
      const hop = still ? 0 : Math.abs(Math.sin(t / 96)) * 7
      bird(g, x, hop, 1, { ...STANDING, neck: -14 + 5 * Math.sin(t / 110), shocked: true, wing: -28 + 34 * flap, near: [8 * flap, hop], far: [-8 * flap, hop] })
      g.save()
      g.translate(x - 6, GROUND - BIRD_HIP - 31 - (still ? 60 : 290 * u * (1 - u)))
      const size = RIDER * (1 + 0.45 * Math.sin(u * Math.PI))
      g.scale(size, size)
      const k = still ? 0 : t / 58
      drawMiner(g, {
        turn: still ? -20 : 740 * u - 20 * Math.sin(u * Math.PI), head: 10 * Math.sin(k * 0.7),
        near: [120 + 50 * Math.sin(k), 20 * Math.sin(k - 1)], far: [-120 + 50 * Math.sin(k), 20 * Math.sin(k - 1)],
        nearLeg: [30 + 34 * Math.sin(k), 26 + 26 * Math.sin(k - 1)], farLeg: [-30 + 34 * Math.sin(k + 2), 26 + 26 * Math.sin(k + 1)],
        scarf: 40 * Math.sin(k * 0.6), face: 2, hat: [0, -34 * Math.sin(u * Math.PI), 720 * u],
      })
      g.restore()
      return true
    }
    if (r.ending) return false
    // Back in the saddle, the wrong way round.
    const since = t - CUTS.flungTo
    const land = still ? 0 : Math.exp(-since / 170) * Math.cos(since / 62)
    const breath = still ? 0 : Math.sin(since / 230)
    const looks = still ? 1 : span(since, 420, 180)
    shadow(g, x, 44)
    bird(g, x, -Math.max(0, land) * 9, 1, { ...STANDING, neck: land * 16 - 16 * looks + breath * 2, near: [-14 * land, 26 * land], far: [14 * land, 26 * land] }, () =>
      rides(g, { ...SEATED, turn: -9 * land, head: 16 * land - 12 * looks + 6 * Math.sin(since / 170) * looks, near: [-34 + 50 * land, -46], far: [-120 * looks - 30, -30 + 24 * Math.sin(since / 90) * looks], scarf: 190 + 30 * land, face: since < 380 ? 3 : 1, hat: [0, -24 * Math.max(0, land), 0] }, -1))
    return true
  }
  if (r.met === 'hive') {
    if (r.ending && t >= CUTS.honey) {
      const since = t - CUTS.honey
      drawForest(g, way, 0)
      g.fillStyle = 'rgb(8 18 18 / 0.35)'
      g.fillRect(-8, -8, 336, 256)
      // Each lick pushes his face over a little.
      const lick = still ? 0 : Math.max(0, Math.sin(since / 125))
      part(g, 'honey', 160 - lick * 7, 243, 0.5, 1, -lick * 0.05, (1 + 0.12 * lick) * (0.86 + 0.14 * back(span(since, 0, 200))), 1.02 - 0.04 * lick)
      return true
    }
    // Neither of them sees where it runs: to and fro across the road.
    const k = still ? 0 : t / 52
    const way2 = still ? 0 : t / 330
    const bob = still ? 0 : Math.abs(Math.sin(k)) * 9
    const facing = still ? 1 : Math.tanh(5 * Math.cos(way2))
    shadow(g, 160 + 74 * Math.sin(way2), 44)
    bird(g, 160 + 74 * Math.sin(way2), bob, facing, { turn: 6 + 3 * Math.sin(k * 2), neck: 14 + 10 * Math.sin(k * 2 - 1), shocked: true, near: stride(k), far: stride(k + Math.PI), wing: -10 + 22 * Math.sin(k * 2) }, () =>
      rides(g, {
        ...SEATED, turn: -8 + 6 * Math.sin(k * 2 - 0.8), head: 9 * Math.sin(k * 2 - 1.6), hat: null,
        near: [120 + 40 * Math.sin(k * 1.3), -40 + 30 * Math.sin(k * 1.3 - 1)], far: [-120 + 40 * Math.sin(k * 1.3 + 1), 40 + 30 * Math.sin(k * 1.3)],
        nearLeg: [-34 + 12 * Math.sin(k * 2 - 1), 44 + 14 * Math.sin(k * 2 - 2)], scarf: -70 + 14 * Math.sin(k * 1.7),
      }, 1, () => part(g, 'hive', 0, 34, 0.5, 1, still ? 0 : Math.sin(t / 26) * 0.09, 1)))
    return true
  }
  if (r.met === 'boar' && r.ending) {
    // The boar has stopped right in front of him and is sorry.
    const other = x - r.lane * 96
    shadow(g, other, 30)
    part(g, 'boarFront', other, GROUND + 2, 0.5, 1, still ? 0 : Math.sin(t / 210) * 0.05)
    if (t < CUTS.faint) return false
    shadow(g, x, 66)
    pose(g, 'faint', x, t - CUTS.faint, still)
    return true
  }
  if (r.met === 'boar') {
    // The camera goes along with the boar.
    const k = still ? 0.6 : t / 58
    const off = still ? 0 : 330 * span(t, 1500, 420) ** 2
    const enter = still ? 1 : back(span(t, 0, 260))
    const jump = Math.max(0, Math.sin(k))
    // What sits on it comes up later and goes on when it is down again.
    const late = Math.max(0, Math.sin(k - 0.9))
    const x0 = 160 + off - (1 - enter) * 60
    shadow(g, x0, 60 - jump * 10)
    g.save()
    g.translate(x0, GROUND - (BOAR_HIP + jump * 13) * 1.12)
    g.scale(1.12, 1.12)
    drawBoarSide(g, -7 * Math.cos(k), [44 * Math.sin(k + 0.5), 44 * Math.sin(k), -44 * Math.sin(k - 0.3), -44 * Math.sin(k + 0.2)], () => {
      g.translate(0, -late * 9)
      rides(g, {
        ...SEATED, turn: 12 + 9 * Math.cos(k - 0.9), head: -8 + 10 * Math.cos(k - 1.8), near: [-62 - 16 * late, -8 + 20 * late], far: [-70 - 16 * late, -6 + 20 * late],
        nearLeg: [-26 + 14 * Math.sin(k - 1), 30 + 22 * Math.sin(k - 1.8)], scarf: -88 + 16 * Math.sin(k * 1.4), face: Math.floor(t / 420) % 3 === 2 ? 3 : 2, hat: [0, -13 * Math.max(0, Math.sin(k - 1.7)), 0],
      })
    })
    g.restore()
    return true
  }
  return false
}
