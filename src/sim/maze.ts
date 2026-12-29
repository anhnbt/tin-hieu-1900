import { makeRng } from './rng'

/** The keys of a junction: 4, 2, 6. */
export type Dir = 'left' | 'up' | 'right'
export interface Junction {
  x: number
  y: number
  /** The way he looks: 0 north, 1 east, 2 south, 3 west. North is up. */
  heading: number
  exits: Dir[]
  correct: Dir
}
/** A wrong way, cell by cell to its dead end. */
export interface Branch { from: number; dir: Dir; way: [number, number][] }
export interface Maze {
  start: { x: number; y: number }
  junctions: Junction[]
  goal: { x: number; y: number }
  branches: Branch[]
}

export const JUNCTIONS = 5
const DIRS: Dir[] = ['left', 'up', 'right']
const TURN: Record<Dir, number> = { left: 3, up: 0, right: 1 }
const STEP: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]]

/** Turns a step on the map so that the way he looks points up. */
export function turnUp(x: number, y: number, heading: number): [number, number] {
  for (let i = 0; i < heading; i++) [x, y] = [-y, x]
  return [x, y]
}

export function makeMaze(seed: number): Maze {
  const rng = makeRng(seed ^ 0x5eed)
  const start = { x: 0, y: 0 }
  for (;;) {
    const taken = new Set(['0,0'])
    const free = (x: number, y: number) => !taken.has(`${x},${y}`)
    const junctions: Junction[] = []
    let [x, y, heading] = [0, 1, 0]
    while (junctions.length < JUNCTIONS && free(x, y)) {
      taken.add(`${x},${y}`)
      const correct = DIRS[Math.floor(rng() * 3)]
      const others = DIRS.filter((d) => d !== correct)
      if (rng() < 0.6) others.splice(Math.floor(rng() * 2), 1)
      junctions.push({ x, y, heading, correct, exits: DIRS.filter((d) => d === correct || others.includes(d)) })
      heading = (heading + TURN[correct]) % 4
      x += STEP[heading][0]
      y += STEP[heading][1]
    }
    // It ran into itself, or it hardly turns: draw another.
    if (junctions.length < JUNCTIONS || !free(x, y) || new Set(junctions.map((j) => j.correct)).size < 2) continue
    taken.add(`${x},${y}`)
    // A way that starts towards a place it does not reach would be a lie on the map.
    let clear = true
    const branches = junctions.flatMap((j, from) => j.exits.filter((d) => d !== j.correct).map((dir): Branch => {
      let h = (j.heading + TURN[dir]) % 4
      let [bx, by] = [j.x + STEP[h][0], j.y + STEP[h][1]]
      clear &&= free(bx, by)
      const way: [number, number][] = []
      for (let i = 0; i < 3 && free(bx, by); i++) {
        way.push([bx, by])
        taken.add(`${bx},${by}`)
        h = (h + [3, 0, 1][Math.floor(rng() * 3)]) % 4
        bx += STEP[h][0]
        by += STEP[h][1]
      }
      return { from, dir, way }
    }))
    if (clear) return { start, junctions, goal: { x, y }, branches }
  }
}
