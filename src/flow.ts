import { DELAYS, STEP_MS, type DelayId } from './sim/config'
import { clearInputs, createRide, resumeRide, stepRide, type Action, type RawInput, type Ride, type RideEvent } from './sim/ride'
import type { ObstacleKind } from './sim/track'
import type { Save } from './storage'

export type Scene = 'IDLE' | 'DIALING' | 'ON_AIR' | 'MAP' | 'RIDING' | 'TREASURE' | 'KNOCK_SCREEN' | 'RESULT'
type TimedScene = 'DIALING' | 'ON_AIR' | 'MAP' | 'TREASURE' | 'KNOCK_SCREEN'

export const SCENE_MS: Record<TimedScene, number> = {
  DIALING: 2500,
  ON_AIR: 2000,
  MAP: 5000,
  TREASURE: 4000,
  KNOCK_SCREEN: 3000,
}
const NEXT: Record<TimedScene, Scene> = {
  DIALING: 'ON_AIR',
  ON_AIR: 'MAP',
  MAP: 'RIDING',
  TREASURE: 'RESULT',
  KNOCK_SCREEN: 'RESULT',
}
export const SKIP_AFTER_MS = 500

export type FlowEvent = RideEvent | { type: 'scene'; scene: Scene } | { type: 'paused' } | { type: 'resumed' }

export interface Flow {
  scene: Scene
  sceneMs: number
  paused: boolean
  /** Made when the map opens, so that the map can show its forks. */
  ride: Ride | null
  save: Save
  newBest: boolean
  /** Practice obstacles that still show which key to press. */
  hints: ObstacleKind[]
  /** @internal */
  nextSeed: () => number
  /** @internal */
  inputs: RawInput[]
  /** @internal */
  pending: FlowEvent[]
}

export function createFlow(save: Save, nextSeed: () => number): Flow {
  return {
    scene: 'IDLE',
    sceneMs: 0,
    paused: false,
    ride: null,
    save,
    newBest: false,
    hints: [],
    nextSeed,
    inputs: [],
    pending: [],
  }
}

const isTimed = (scene: Scene): scene is TimedScene => scene in SCENE_MS

function enter(f: Flow, scene: Scene): void {
  f.scene = scene
  f.sceneMs = 0
  f.inputs = []
  f.pending.push({ type: 'scene', scene })
  if (scene === 'MAP') {
    const { delay, pressOnce, learned } = f.save
    f.ride = createRide({ seed: f.nextSeed(), delayMs: DELAYS[delay], pressOnce })
    f.hints = (['left', 'right', 'top'] as const).filter((k) => !learned.includes(k))
    f.newBest = false
  }
  if (scene === 'TREASURE' || scene === 'KNOCK_SCREEN') {
    const { score } = f.ride!
    f.newBest = score > f.save.best[f.save.delay]
    if (f.newBest) f.save.best[f.save.delay] = score
  }
}

export function call(f: Flow): void {
  if (f.scene === 'IDLE') enter(f, 'DIALING')
  else if (f.scene === 'RESULT') enter(f, 'MAP')
}

export function setDelay(f: Flow, delay: DelayId): void {
  if (f.scene !== 'IDLE' && f.scene !== 'RESULT') return
  if (f.save.delay !== delay) f.newBest = false
  f.save.delay = delay
}

/** `null` is a phone key that means nothing in the tunnel. */
export function press(f: Flow, action: Action | null): void {
  if (f.paused) {
    f.paused = false
    resumeRide(f.ride!)
    f.pending.push({ type: 'resumed' })
  } else if (f.scene === 'RIDING') {
    if (action) f.inputs.push({ type: 'down', action })
  } else if (isTimed(f.scene) && f.sceneMs >= SKIP_AFTER_MS) {
    enter(f, NEXT[f.scene])
  }
}

export function release(f: Flow, action: Action): void {
  if (f.scene === 'RIDING' && !f.paused) f.inputs.push({ type: 'up', action })
}

export function pause(f: Flow): void {
  if (f.scene !== 'RIDING' || f.paused) return
  f.paused = true
  f.inputs = []
  clearInputs(f.ride!)
  f.pending.push({ type: 'paused' })
}

/** Moves the show on by exactly one STEP_MS. */
export function stepFlow(f: Flow): FlowEvent[] {
  if (!f.paused) {
    f.sceneMs += STEP_MS
    if (f.scene === 'RIDING') {
      const ride = f.ride!
      ride.opts.pressOnce = f.save.pressOnce
      const inputs = f.inputs
      f.inputs = []
      for (const e of stepRide(ride, inputs)) {
        f.pending.push(e)
        if (e.type === 'dodge' && !f.save.learned.includes(e.kind)) f.save.learned.push(e.kind)
      }
      if (ride.status === 'finished') enter(f, 'TREASURE')
      else if (ride.status === 'dead') enter(f, 'KNOCK_SCREEN')
    } else if (isTimed(f.scene) && f.sceneMs >= SCENE_MS[f.scene]) {
      enter(f, NEXT[f.scene])
    }
  }
  const events = f.pending
  f.pending = []
  return events
}
