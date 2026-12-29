import { FORK_WINDOW_MS, GAP_MS, GOLD_RATE, LEAD_MS, SEGMENT_MS, SEGMENTS } from './config'
import { makeRng } from './rng'

export type Side = 'left' | 'right'
export type ObstacleKind = 'left' | 'right' | 'top'
export type ItemKind = ObstacleKind | 'goldLeft' | 'goldRight'

/** Times are positions on the track, in milliseconds of riding. */
export interface Item {
  at: number
  lead: number
  kind: ItemKind
  practice: boolean
  segment: number
}

export interface Fork {
  windowAt: number
  at: number
  correct: Side
  initial: Side
}

export interface Track {
  items: Item[]
  forks: Fork[]
  endAt: number
}

const OBSTACLES: ObstacleKind[] = ['left', 'right', 'top']
const PERIOD_MS = SEGMENT_MS + FORK_WINDOW_MS

export function makeTrack(seed: number): Track {
  const rng = makeRng(seed)
  const pick = <T>(from: readonly T[]): T => from[Math.floor(rng() * from.length)]
  const side = (): Side => pick(['left', 'right'] as const)

  const items: Item[] = []
  const obstacles: ObstacleKind[] = []
  for (let segment = 0; segment < SEGMENTS; segment++) {
    const start = segment * PERIOD_MS
    const lead = LEAD_MS[segment]
    for (let at = start + lead; at <= start + SEGMENT_MS; at += GAP_MS[segment]) {
      const practice = items.length < OBSTACLES.length
      let kind: ItemKind
      if (practice) kind = OBSTACLES[items.length]
      else if (rng() < GOLD_RATE) kind = side() === 'left' ? 'goldLeft' : 'goldRight'
      else {
        const [a, b] = obstacles.slice(-2)
        kind = pick(a === b ? OBSTACLES.filter((k) => k !== a) : OBSTACLES)
      }
      if (kind !== 'goldLeft' && kind !== 'goldRight') obstacles.push(kind)
      items.push({ at, lead, kind, practice, segment })
    }
  }

  const correct = Array.from({ length: SEGMENTS - 1 }, side)
  if (correct.every((s) => s === correct[0])) {
    const n = Math.floor(rng() * correct.length)
    correct[n] = correct[n] === 'left' ? 'right' : 'left'
  }
  const forks = correct.map((c, i) => {
    const windowAt = i * PERIOD_MS + SEGMENT_MS
    return { windowAt, at: windowAt + FORK_WINDOW_MS, correct: c, initial: side() }
  })

  return { items, forks, endAt: SEGMENTS * PERIOD_MS - FORK_WINDOW_MS }
}
