import type { Side } from '../sim/track'

/** Where the map shows each fork, on the 320×240 picture. */
export const MAP_START = { x: 160, y: 186 }
export const MAP_STEP = { x: 32, y: 38 }

export function mapNodes(forks: { correct: Side }[]): { x: number; y: number; sign: number }[] {
  let { x } = MAP_START
  return forks.map(({ correct }, i) => {
    const node = { x, y: MAP_START.y - i * MAP_STEP.y, sign: correct === 'left' ? -1 : 1 }
    x += node.sign * MAP_STEP.x
    return node
  })
}
