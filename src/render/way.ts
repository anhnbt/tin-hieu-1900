import type { Side } from '../sim/track'

/** The first part of a way, `share` of its length. */
export function routeUpTo(way: [number, number][], share: number): [number, number][] {
  if (share >= 1) return way
  const lengths = way.slice(1).map(([x, y], i) => Math.hypot(x - way[i][0], y - way[i][1]))
  let left = lengths.reduce((a, b) => a + b, 0) * share
  const out = [way[0]]
  for (let i = 0; i < lengths.length && left > 0; i++) {
    const t = Math.min(1, left / lengths[i])
    out.push([way[i][0] + (way[i + 1][0] - way[i][0]) * t, way[i][1] + (way[i + 1][1] - way[i][1]) * t])
    left -= lengths[i]
  }
  return out
}

/** Where the map shows each fork, on the 320×240 picture. */
export const MAP_START = { x: 160, y: 186 }
export const MAP_STEP = { x: 32, y: 38 }
/** How long the red line takes from the start to the stone. */
export const MAP_DRAW_MS = 1400

export function mapNodes(forks: { correct: Side }[]): { x: number; y: number; sign: number }[] {
  let { x } = MAP_START
  return forks.map(({ correct }, i) => {
    const node = { x, y: MAP_START.y - i * MAP_STEP.y, sign: correct === 'left' ? -1 : 1 }
    x += node.sign * MAP_STEP.x
    return node
  })
}
