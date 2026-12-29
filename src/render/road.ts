import { span } from './ease'

/** How much road goes by in a millisecond at his usual pace. */
export const PACE = 0.03
const [RUSH_FROM, RUSH_TO, RUSH] = [11600, 17000, 1.7]
/** How fast the road goes by, against its usual pace. */
export const paceAt = (leg: number, ms: number): number => (leg ? 1 : 1 + (RUSH - 1) * span(ms, RUSH_FROM, RUSH_TO - RUSH_FROM))
/** The road behind him, `ms` into a leg: the sum of the pace. */
export function roadAt(leg: number, ms: number): number {
  if (leg || ms <= RUSH_FROM) return ms * PACE
  const rise = Math.min(ms, RUSH_TO) - RUSH_FROM
  return (ms + (RUSH - 1) * ((rise * rise) / (2 * (RUSH_TO - RUSH_FROM)) + Math.max(0, ms - RUSH_TO))) * PACE
}
