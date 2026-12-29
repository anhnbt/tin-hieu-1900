import { STEP_MS } from '../src/sim/config'
import { stepRide, type Action, type RawInput, type Ride, type RideEvent } from '../src/sim/ride'
import type { ItemKind } from '../src/sim/track'

export interface Planned { t: number; input: RawInput }

export const down = (t: number, action: Action): Planned => ({ t, input: { type: 'down', action } })
export const up = (t: number, action: Action): Planned => ({ t, input: { type: 'up', action } })

/** Steps until `timeMs` reaches `until` or the ride is over, feeding each input at its time. */
export function run(ride: Ride, plan: Planned[], until: number): RideEvent[] {
  const events: RideEvent[] = []
  while (ride.timeMs < until && ride.status !== 'dead' && ride.status !== 'finished') {
    const now = ride.timeMs
    events.push(...stepRide(ride, plan.filter((p) => p.t >= now && p.t < now + STEP_MS).map((p) => p.input)))
  }
  return events
}

export const ANSWER: Record<ItemKind, Action> = {
  left: 'right', right: 'left', top: 'duck', goldLeft: 'left', goldRight: 'right',
}

export const REACTION_MS = 400

/** The presses of a player who reacts 400 ms after seeing a thing and never errs. */
export function perfectPlan(ride: Ride): Planned[] {
  const { delayMs } = ride.opts
  const plan: Planned[] = []
  for (const item of ride.track.items) {
    const t = Math.max(item.at - item.lead + REACTION_MS, item.at - delayMs - 100)
    plan.push(down(t, ANSWER[item.kind]), up(t + 100, ANSWER[item.kind]))
  }
  for (const fork of ride.track.forks) {
    const t = fork.windowAt + REACTION_MS
    plan.push(down(t, fork.correct), up(t + 100, fork.correct))
  }
  return plan
}
