import {
  FALL_MS, HINT_MS, INVULN_MS, LIVES, MIN_HOLD_MS, POINTS, PRACTICE_HOLD_MS, PRESS_ONCE_MS, RESUME_GRACE_MS, STALL_MS, STEP_MS,
} from './config'
import { makeTrack, type Item, type ItemKind, type ObstacleKind, type Side, type Track } from './track'

export type Action = 'left' | 'right' | 'duck'
export type Pose = 'sit' | Action
export interface RawInput {
  type: 'down' | 'up'
  action: Action
}
export type RideStatus = 'riding' | 'stalled' | 'falling' | 'dead' | 'finished'

export type RideEvent =
  | { type: 'dodge'; kind: ObstacleKind }
  | { type: 'gold' }
  | { type: 'hit'; kind: ObstacleKind; practice: boolean; lives: number }
  | { type: 'forkSeen'; index: number }
  | { type: 'forkRight'; index: number }
  | { type: 'fall'; index: number; lives: number }
  | { type: 'segment'; index: number }
  | { type: 'dead' }
  | { type: 'finished' }

export interface RideOptions {
  seed: number
  delayMs: number
  pressOnce: boolean
}

export interface Ride {
  readonly opts: RideOptions
  readonly track: Track
  /** Always runs: the line and the poses follow it. */
  timeMs: number
  /** Position of the cart. Stands still while stalled or falling. */
  trackMs: number
  status: RideStatus
  pose: Pose
  /** The pose before this one. */
  from: Pose
  /** When the pose began. */
  poseSince: number
  lives: number
  score: number
  /** Where the switch points, only while a fork is ahead. */
  switchDir: Side | null
  /** @internal A way pressed after the last obstacle, before the sign shows. */
  early: Side | null
  /** @internal */
  line: { input: RawInput; at: number }[]
  /** @internal */
  pressedAt: number
  /** @internal */
  poseUntil: number
  /** @internal */
  minHold: number
  /** @internal */
  resumeAt: number
  /** @internal */
  safeUntil: number
  /** @internal */
  nextItem: number
  /** @internal */
  nextFork: number
}

const ANSWER: Record<ItemKind, Action> = {
  left: 'right',
  right: 'left',
  top: 'duck',
  goldLeft: 'left',
  goldRight: 'right',
}

export function createRide(opts: RideOptions): Ride {
  return {
    opts,
    track: makeTrack(opts.seed),
    timeMs: 0,
    trackMs: 0,
    status: 'riding',
    pose: 'sit',
    from: 'sit',
    lives: LIVES,
    score: 0,
    switchDir: null,
    early: null,
    line: [],
    poseSince: 0,
    pressedAt: 0,
    poseUntil: 0,
    minHold: MIN_HOLD_MS,
    resumeAt: 0,
    safeUntil: 0,
    nextItem: 0,
    nextFork: 0,
  }
}

function strike(r: Ride, pose: Pose, at: number): void {
  if (r.pose === pose) return
  r.from = r.pose
  r.pose = pose
  r.poseSince = at
}

export function clearInputs(r: Ride): void {
  r.line = []
  strike(r, 'sit', r.timeMs)
}

const pressesOnLine = (r: Ride) => r.line.filter(({ input }) => input.type === 'down').map(({ input }) => input.action)

/** What the player pressed last, while the line has not delivered it yet. */
export const pendingAction = (r: Ride): Action | null => pressesOnLine(r).at(-1) ?? null

/** The way the cart will take. A press still on the line counts: the line is late, not the player. */
export const chosenDir = (r: Ride): Side | null =>
  pressesOnLine(r).filter((a) => a !== 'duck').at(-1) ?? r.switchDir

/** After a pause: time to press again what the pause took off the line. */
export function resumeRide(r: Ride): void {
  r.safeUntil = Math.max(r.safeUntil, r.timeMs + r.opts.delayMs + RESUME_GRACE_MS)
  if (r.switchDir) r.trackMs = r.track.forks[r.nextFork].windowAt
}

/** Moves the ride on by exactly one STEP_MS. */
export function stepRide(r: Ride, inputs: RawInput[]): RideEvent[] {
  if (r.status === 'dead' || r.status === 'finished') return []
  const events: RideEvent[] = []
  for (const input of inputs) r.line.push({ input, at: r.timeMs + r.opts.delayMs })
  r.timeMs += STEP_MS
  while (r.line.length && r.line[0].at <= r.timeMs) {
    const { input, at } = r.line.shift()!
    receive(r, input, at)
  }
  if (r.pose !== 'sit' && r.timeMs >= r.poseUntil) strike(r, 'sit', r.timeMs)

  if (r.status !== 'riding') {
    if (r.timeMs < r.resumeAt) return events
    if (r.lives === 0) {
      r.status = 'dead'
      events.push({ type: 'dead' })
      return events
    }
    if (r.status === 'falling') {
      clearInputs(r)
      events.push({ type: 'segment', index: r.nextFork })
    }
    r.status = 'riding'
    return events
  }

  r.trackMs += STEP_MS
  passItems(r, events)
  if (r.status === 'riding') passFork(r, events)
  if (r.status === 'riding' && r.trackMs >= r.track.endAt) {
    r.status = 'finished'
    r.score += POINTS.finish + POINTS.perLife * r.lives
    events.push({ type: 'finished' })
  }
  return events
}

/** A press or release comes out at the far end of the line. */
function receive(r: Ride, input: RawInput, at: number): void {
  if (input.type === 'down') {
    strike(r, input.action, at)
    r.pressedAt = at
    const next: Item | undefined = r.track.items[r.nextItem]
    const hinted = next?.practice && next.at - r.trackMs <= HINT_MS + STEP_MS
    r.minHold = hinted ? PRACTICE_HOLD_MS : MIN_HOLD_MS
    r.poseUntil = r.opts.pressOnce ? at + Math.max(PRESS_ONCE_MS, r.minHold) : Infinity
    if (input.action !== 'duck') {
      if (r.switchDir) r.switchDir = input.action
      else if (!next || next.segment > r.nextFork) r.early = input.action
    }
  } else if (!r.opts.pressOnce && input.action === r.pose) {
    r.poseUntil = Math.max(at, r.pressedAt + r.minHold)
  }
}

function passItems(r: Ride, events: RideEvent[]): void {
  const item: Item | undefined = r.track.items[r.nextItem]
  if (!item || r.trackMs < item.at) return
  r.nextItem++
  const right = r.pose === ANSWER[item.kind]
  if (item.kind === 'goldLeft' || item.kind === 'goldRight') {
    if (!right) return
    r.score += POINTS.gold
    events.push({ type: 'gold' })
  } else if (right) {
    r.score += POINTS.dodge
    events.push({ type: 'dodge', kind: item.kind })
  } else if (r.timeMs >= r.safeUntil) {
    if (!item.practice) r.lives--
    events.push({ type: 'hit', kind: item.kind, practice: item.practice, lives: r.lives })
    r.status = 'stalled'
    r.resumeAt = r.timeMs + STALL_MS
    r.safeUntil = r.resumeAt + INVULN_MS
  }
}

function passFork(r: Ride, events: RideEvent[]): void {
  const fork = r.track.forks[r.nextFork]
  if (!fork || r.trackMs < fork.windowAt) return
  if (r.switchDir === null) {
    // Whoever leans already has chosen.
    r.switchDir = r.pose === 'left' || r.pose === 'right' ? r.pose : (r.early ?? fork.initial)
    r.early = null
    events.push({ type: 'forkSeen', index: r.nextFork })
  }
  if (r.trackMs < fork.at) return
  const right = chosenDir(r) === fork.correct
  const index = r.nextFork++
  r.switchDir = null
  if (right) {
    r.score += POINTS.fork
    events.push({ type: 'forkRight', index }, { type: 'segment', index: r.nextFork })
  } else {
    r.lives--
    events.push({ type: 'fall', index, lives: r.lives })
    clearInputs(r)
    r.status = 'falling'
    r.resumeAt = r.timeMs + FALL_MS
  }
}
