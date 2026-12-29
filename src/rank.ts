import type { Ride } from './sim/ride'
import type { Run } from './sim/run'
import { RANKS, RUN_RANKS } from './text'

export function rankOf({ status, score, lives }: Pick<Ride, 'status' | 'score' | 'lives'>): string {
  if (status === 'finished') return lives >= 3 ? RANKS.won3 : lives === 2 ? RANKS.won2 : RANKS.won1
  return score < 200 ? RANKS.lost : score < 700 ? RANKS.lostFar : RANKS.lostNear
}

export function runRankOf({ status, score, lives }: Pick<Run, 'status' | 'score' | 'lives'>): string {
  if (status === 'finished') return lives >= 3 ? RUN_RANKS.won3 : lives === 2 ? RUN_RANKS.won2 : RUN_RANKS.won1
  return status === 'spent' ? RUN_RANKS.spent : score < 250 ? RUN_RANKS.lost : RUN_RANKS.lostFar
}
