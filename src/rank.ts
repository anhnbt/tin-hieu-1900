import type { Ride } from './sim/ride'
import { RANKS } from './text'

export function rankOf({ status, score, lives }: Pick<Ride, 'status' | 'score' | 'lives'>): string {
  if (status === 'finished') return lives >= 3 ? RANKS.won3 : lives === 2 ? RANKS.won2 : RANKS.won1
  return score < 200 ? RANKS.lost : score < 700 ? RANKS.lostFar : RANKS.lostNear
}
