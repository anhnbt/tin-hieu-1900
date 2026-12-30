import { reach, turned, type Pair, type Point } from './bones'
import { easeOut, span } from './ease'
import type { Pose } from './puppet'

/** How he holds on: his hips and both palms in the picture, and everything that hangs from him. */
export interface Hold {
  hips: Point
  near: Point
  far: Point
  turn: number
  head: number
  nearLeg: Pair
  farLeg: Pair
}
export const SIZE = 0.75
/** To pull himself up beside a rope he needs longer arms, and to stay beside it so that we see his face. */
const LONG = 1.28
const BESIDE = 15
/** One hand and then the other. */
const CYCLE_MS = 840
/** The part of the cycle in which a hand holds the rope, and how far the rope carries it down meanwhile. */
const HELD = 0.6
export const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixPair = (a: Pair, b: Pair, t: number): Pair => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

export const between = (a: Hold, b: Hold, t: number): Hold => ({
  hips: mixPair(a.hips, b.hips, t), near: mixPair(a.near, b.near, t), far: mixPair(a.far, b.far, t),
  turn: mix(a.turn, b.turn, t), head: mix(a.head, b.head, t),
  nearLeg: mixPair(a.nearLeg, b.nearLeg, t), farLeg: mixPair(a.farLeg, b.farLeg, t),
})

/** Hand over hand up a rope that comes down at `pace` px per ms; `fist` is the height that counts in the rules. */
export function climbing(ms: number, fist: number, pace: number, ropeAt: (y: number) => number): Hold {
  const p = (ms / CYCLE_MS) % 1
  const path = CYCLE_MS * HELD * pace
  const hand = (shift: number, side: number): Point => {
    const q = (p + shift) % 1
    const up = span(q, HELD, 1 - HELD)
    const y = fist - 8 + path * (q < HELD ? q / HELD : 1 - smooth(up))
    return [ropeAt(y) + side * 7 * Math.sin(up * Math.PI), y]
  }
  const tuck = (1 - Math.cos(p * 4 * Math.PI)) / 2
  const sway = Math.sin(p * 2 * Math.PI)
  const y = fist + 62 + 3 * Math.cos(p * 4 * Math.PI)
  return {
    hips: [ropeAt(y) - BESIDE - sway * 2, y],
    near: hand(0, -1), far: hand(0.5, 1),
    turn: sway * 5, head: -sway * 6,
    nearLeg: [26 + 34 * tuck, -30 - 52 * tuck], farLeg: [-24 - 34 * tuck, 28 + 52 * tuck],
  }
}

/** From one rope (`a`) to another (`b`): the leading hand lets go first, the other holds on as long as it can. */
export function leaping(a: Hold, b: Hold, u: number): Hold {
  const dir = Math.sign(b.hips[0] - a.hips[0]) || 1
  const first = smooth(span(u, 0.04, 0.5))
  const second = smooth(span(u, 0.42, 0.54))
  const body = smooth(span(u, 0.06, 0.9))
  const fly = Math.sin(u * Math.PI)
  const m = between(a, b, body)
  const lift = (p: Point, t: number): Point => [p[0], p[1] - 10 * Math.sin(t * Math.PI)]
  return {
    hips: [m.hips[0], m.hips[1] - 12 * fly],
    near: lift(mixPair(a.near, b.near, dir > 0 ? second : first), dir > 0 ? second : first),
    far: lift(mixPair(a.far, b.far, dir > 0 ? first : second), dir > 0 ? first : second),
    turn: m.turn + dir * 20 * fly, head: m.head - dir * 8 * fly,
    // The legs come after.
    nearLeg: [m.nearLeg[0] + dir * 38 * fly, m.nearLeg[1] + dir * 14 * fly], farLeg: [m.farLeg[0] + dir * 38 * fly, m.farLeg[1] + dir * 14 * fly],
  }
}

/** After a blow: by one hand, swinging under it, the rest of him all over the place and then limp. */
export function dangling(t: number, hand: Point, dropped: number): Hold {
  const wild = Math.exp(-t / 900)
  const swing = 30 * Math.sin(t / 165) * Math.exp(-t / 1500) + 5 * Math.sin(t / 330)
  const late = 30 * Math.sin((t - 120) / 165) * Math.exp(-t / 1500) + 5 * Math.sin((t - 120) / 330)
  const turn = swing + dropped * 0.5
  const [dx, dy] = turned([0, 72], swing)
  const hips: Point = [hand[0] + dx - BESIDE + 2, hand[1] + dy + dropped]
  const kick = Math.sin(t / 62)
  const free = turned([-46 - 8 * Math.cos(t / 70), -8 + (30 * wild + 4) * Math.sin(t / 84)], turn)
  const falls = Math.min(1, dropped / 20)
  const flail = turned([42 + 10 * Math.cos(t / 66), -78 + 14 * Math.sin(t / 58)], turn)
  return {
    hips, turn, head: (late - swing) * 0.6 + 12 * wild * Math.sin(t / 95),
    near: [hips[0] + free[0] * SIZE, hips[1] + free[1] * SIZE],
    far: [mix(hand[0], hips[0] + flail[0] * SIZE, falls), mix(hand[1], hips[1] + flail[1] * SIZE, falls)],
    nearLeg: [12 + (late - swing) + (38 * wild + 24 * falls) * kick, -14 - 26 * wild * Math.sin(t / 62 - 1)],
    farLeg: [-12 + (late - swing) - (38 * wild + 24 * falls) * kick, 14 + 26 * wild * Math.sin(t / 62 - 1)],
  }
}

/** From the picture to his joints. */
export function poseOf(h: Hold, more: Pick<Pose, 'face' | 'hat' | 'scarf' | 'fists'>): Pose {
  const own = ([x, y]: Point): Point => turned([(x - h.hips[0]) / SIZE, (y - h.hips[1]) / SIZE], -h.turn)
  return { turn: h.turn, head: h.head, near: reach('near', own(h.near), 1, LONG), far: reach('far', own(h.far), -1, LONG), long: LONG, nearLeg: h.nearLeg, farLeg: h.farLeg, ...more }
}

/** His hat in a film: the monkey takes it and gives it back at the end; the jackfruit and the snake only knock it up. */
export function hatIn(met: string, t: number, rest: number, catchMs: number): Pose['hat'] {
  if (met !== 'monkey') return [0, -26 * Math.sin(span(t, 0, 420) * Math.PI), 0]
  if (rest < catchMs) return [0, -110 * (1 - easeOut(1 - span(rest, 60, catchMs - 60))), 0]
  const u = span(t, 60, 480)
  return u < 1 ? [70 * u, -150 * u, 300 * u] : null
}
