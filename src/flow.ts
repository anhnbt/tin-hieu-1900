import { DELAYS, STEP_MS, type DelayId } from './sim/config'
import { clearInputs, createRide, resumeRide, stepRide, type Action, type RawInput, type Ride, type RideEvent } from './sim/ride'
import { createClimb, forgetHops, stepClimb, type Climb, type ClimbEvent, type Hop } from './sim/climb'
import { createRun, forgetPresses, stepRun, type Run, type RunAction, type RunEvent } from './sim/run'
import type { ObstacleKind } from './sim/track'
import type { Save } from './storage'

export type Game = 'cart' | 'ostrich' | 'rope'
export type Scene = 'IDLE' | 'MENU' | 'RUNNING' | 'CLIMBING' | 'GOAL' | 'ON_AIR' | 'MAP' | 'RIDING' | 'TREASURE' | 'KNOCK_SCREEN' | 'RESULT'
type TimedScene = 'GOAL' | 'ON_AIR' | 'MAP' | 'TREASURE' | 'KNOCK_SCREEN'

export const SCENE_MS: Record<TimedScene, number> = {
  ON_AIR: 2800,
  MAP: 5000,
  TREASURE: 5400,
  GOAL: 5200,
  KNOCK_SCREEN: 6600,
}
const NEXT: Record<TimedScene, Scene> = {
  GOAL: 'RESULT',
  ON_AIR: 'MAP',
  MAP: 'RIDING',
  TREASURE: 'RESULT',
  KNOCK_SCREEN: 'RESULT',
}
export const SKIP_AFTER_MS = 500

export type FlowEvent = RideEvent | RunEvent | ClimbEvent | { type: 'scene'; scene: Scene } | { type: 'paused' } | { type: 'resumed' }

export interface FlowOptions {
  /** With only one there is no menu. */
  games: Game[]
  /** The ostrich ends after the first junction. */
  short?: boolean
}

export interface Flow {
  scene: Scene
  sceneMs: number
  paused: boolean
  /** Made when the map opens, so that the map can show its forks. */
  ride: Ride | null
  /** The ride on the ostrich. */
  run: Run | null
  /** The way up the tree. */
  climb: Climb | null
  /** What was chosen in the menu last. */
  game: Game
  save: Save
  newBest: boolean
  /** The result comes with an offer to try the delay of the old days. */
  invited: boolean
  /** Practice obstacles that still show which key to press. */
  hints: ObstacleKind[]
  /** Somebody is still speaking: a scene that ends by itself waits for that. */
  hold: boolean
  readonly opts: FlowOptions
  /** @internal */
  nextSeed: () => number
  /** @internal */
  inputs: RawInput[]
  /** @internal */
  presses: (RunAction | null)[]
  /** @internal */
  pending: FlowEvent[]
}

export function createFlow(save: Save, nextSeed: () => number, opts: FlowOptions = { games: ['cart', 'ostrich', 'rope'] }): Flow {
  return {
    scene: 'IDLE',
    sceneMs: 0,
    paused: false,
    ride: null,
    run: null,
    climb: null,
    game: opts.games[0],
    opts,
    presses: [],
    save,
    newBest: false,
    invited: false,
    hold: false,
    hints: [],
    nextSeed,
    inputs: [],
    pending: [],
  }
}

const OPENING: Record<Game, Scene> = { cart: 'ON_AIR', ostrich: 'RUNNING', rope: 'CLIMBING' }
const isTimed = (scene: Scene): scene is TimedScene => scene in SCENE_MS

function enter(f: Flow, scene: Scene): void {
  if (scene === 'MENU' && f.opts.games.length === 1) scene = OPENING[f.game]
  f.scene = scene
  f.sceneMs = 0
  f.inputs = []
  f.presses = []
  f.invited = scene === 'RESULT' && f.save.delay === 'cable' && !f.save.invited && played(f).status === 'finished'
  if (f.invited) f.save.invited = true
  f.pending.push({ type: 'scene', scene })
  if (scene === 'RUNNING') {
    f.run = createRun({ seed: f.nextSeed(), delayMs: DELAYS[f.save.delay], short: f.opts.short })
    f.newBest = false
  }
  if (scene === 'CLIMBING') {
    f.climb = createClimb({ seed: f.nextSeed(), delayMs: DELAYS[f.save.delay] })
    f.newBest = false
  }
  if (scene === 'MAP') {
    const { delay, pressOnce, learned } = f.save
    f.ride = createRide({ seed: f.nextSeed(), delayMs: DELAYS[delay], pressOnce })
    f.hints = (['left', 'right', 'top'] as const).filter((k) => !learned.includes(k))
    f.newBest = false
  }
  if (scene === 'TREASURE' || scene === 'GOAL' || scene === 'KNOCK_SCREEN' || (scene === 'RESULT' && f.game === 'ostrich' && f.run?.status === 'lost')) {
    const { score } = played(f)
    const best = bestOf(f)
    f.newBest = score > best[f.save.delay]
    if (f.newBest) best[f.save.delay] = score
  }
}

/** The ride that is going on or just ended, of whichever game. */
export const played = (f: Flow): Ride | Run | Climb => (f.game === 'cart' ? f.ride! : f.game === 'ostrich' ? f.run! : f.climb!)
export const bestOf = (f: Flow): Record<DelayId, number> => f.save[f.game === 'cart' ? 'best' : f.game === 'ostrich' ? 'bestRun' : 'bestClimb']

/** To the menu, from the start or from a result. */
export function begin(f: Flow): void {
  if (f.scene === 'IDLE' || f.scene === 'RESULT') enter(f, 'MENU')
}

/** The same game once more. The cart is already on air and goes straight to its new map. */
export function again(f: Flow): void {
  if (f.scene === 'RESULT') enter(f, f.game === 'cart' ? 'MAP' : OPENING[f.game])
}

/** Yes to the old line: the same game with its delay. */
export function takeInvite(f: Flow): void {
  if (!f.invited) return
  setDelay(f, 'phone')
  again(f)
}

export function choose(f: Flow, game: Game): void {
  if (f.scene !== 'MENU') return
  f.game = game
  enter(f, OPENING[game])
}

export function setDelay(f: Flow, delay: DelayId): void {
  if (f.scene !== 'IDLE' && f.scene !== 'RESULT') return
  if (f.save.delay !== delay) f.newBest = f.invited = false
  f.save.delay = delay
}

/** `null` is a phone key that means nothing: in the tunnel, or with `way`, in the forest. */
export function press(f: Flow, action: Action | null, way: RunAction | null = null): void {
  if (f.paused) {
    f.paused = false
    if (f.scene === 'RIDING') resumeRide(f.ride!)
    f.pending.push({ type: 'resumed' })
  } else if (f.scene === 'RIDING') {
    if (action) f.inputs.push({ type: 'down', action })
  } else if (f.scene === 'RUNNING' || f.scene === 'CLIMBING') {
    f.presses.push(way)
  } else if (isTimed(f.scene) && f.sceneMs >= SKIP_AFTER_MS) {
    enter(f, NEXT[f.scene])
  }
}

export function release(f: Flow, action: Action): void {
  if (f.scene === 'RIDING' && !f.paused) f.inputs.push({ type: 'up', action })
}

export function pause(f: Flow): void {
  if ((f.scene !== 'RIDING' && f.scene !== 'RUNNING' && f.scene !== 'CLIMBING') || f.paused) return
  f.paused = true
  f.inputs = []
  f.presses = []
  if (f.scene === 'RIDING') clearInputs(f.ride!)
  else if (f.scene === 'RUNNING') forgetPresses(f.run!)
  else forgetHops(f.climb!)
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
    } else if (f.scene === 'RUNNING') {
      const run = f.run!
      const presses = f.presses
      f.presses = []
      f.pending.push(...stepRun(run, presses))
      if (run.status === 'finished') enter(f, 'GOAL')
      else if (run.status === 'lost') enter(f, 'RESULT')
      else if (run.status === 'dead' || run.status === 'spent') enter(f, 'KNOCK_SCREEN')
    } else if (f.scene === 'CLIMBING') {
      const climb = f.climb!
      const presses = f.presses.map((p): Hop | null => (p === 'left' || p === 'right' ? p : null))
      f.presses = []
      f.pending.push(...stepClimb(climb, presses))
      if (climb.status === 'finished') enter(f, 'GOAL')
      else if (climb.status === 'dead') enter(f, 'KNOCK_SCREEN')
    } else if (isTimed(f.scene) && f.sceneMs >= SCENE_MS[f.scene] && !f.hold) {
      enter(f, NEXT[f.scene])
    }
  }
  const events = f.pending
  f.pending = []
  return events
}
