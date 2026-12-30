/** The miner's measures, in his own pixels from the middle of his hips, and the arithmetic of reaching for things. */
export type Point = readonly [x: number, y: number]
export type Pair = readonly [number, number]
export const SHOULDER: { near: Point; far: Point } = { near: [-19, -33], far: [17, -36] }
export const ELBOW: Point = [-4, 19]
const PALM: Point = [5, 32]
const RAD = Math.PI / 180
const UPPER = Math.hypot(...ELBOW)
const FORE = Math.hypot(...PALM)

export const turned = ([x, y]: Point, deg: number): Point => {
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]
  return [x * c - y * s, x * s + y * c]
}
const degrees = (rad: number) => ((((rad / RAD) % 360) + 540) % 360) - 180

/** The two angles of an arm that put its palm on `to`, or as near as it gets; `side` says which way the elbow points, `long` how much longer than usual the arm is. */
export function reach(arm: 'near' | 'far', to: Point, side: 1 | -1, long = 1): Pair {
  const [dx, dy] = [(to[0] - SHOULDER[arm][0]) / long, (to[1] - SHOULDER[arm][1]) / long]
  const d = Math.min(UPPER + FORE - 0.01, Math.max(FORE - UPPER + 0.01, Math.hypot(dx, dy)))
  const inner = Math.acos((UPPER ** 2 + d ** 2 - FORE ** 2) / (2 * UPPER * d))
  const along = Math.atan2(dy, dx)
  const up = along + side * inner
  const elbow: Point = [UPPER * Math.cos(up), UPPER * Math.sin(up)]
  const fore = Math.atan2(d * Math.sin(along) - elbow[1], d * Math.cos(along) - elbow[0])
  const a = up - Math.atan2(ELBOW[1], ELBOW[0])
  return [degrees(a), degrees(fore - Math.atan2(PALM[1], PALM[0]) - a)]
}

/** Where the palm is, for the angles of an arm. */
export function palm(arm: 'near' | 'far', [a, b]: Pair, long = 1): Point {
  const elbow = turned(ELBOW, a)
  const hand = turned(PALM, a + b)
  return [SHOULDER[arm][0] + (elbow[0] + hand[0]) * long, SHOULDER[arm][1] + (elbow[1] + hand[1]) * long]
}
