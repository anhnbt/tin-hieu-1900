import type { Flow, FlowEvent, Scene } from '../flow'
import { DELAYS } from '../sim/config'
import { makeSpeaker, type LineKey } from '../text'

const BUBBLE_MS = 1500
const SHAKE_MS = 250

const SCENE_LINES: Partial<Record<Scene, LineKey>> = {
  DIALING: 'operator',
  ON_AIR: 'onAir',
  MAP: 'map',
  TREASURE: 'treasure',
  RESULT: 'bye',
}

/** Something that just happened, for the picture to show. */
export interface Trace {
  age: number
  /** -1 left, 0 middle, 1 right; for a lost lamp, which one. */
  side: number
}
export type Fx = Partial<Record<'gold' | 'hit' | 'lost', Trace>>

export interface Director {
  readonly fx: Fx

  /** What is being said right now. */
  readonly bubble: string | null
  /** 1 at the moment of a blow, 0 when the picture is still. */
  readonly shake: number
  onEvent(e: FlowEvent, f: Flow): void
  tick(ms: number): void
}

/** Turns events into words and shaking. Draws nothing. */
export function createDirector(rng: () => number): Director {
  const line = makeSpeaker(rng)
  let bubble: string | null = null
  let bubbleLeft = 0
  let shakeLeft = 0
  let goldPraised = false
  let fx: Fx = {}

  const say = (key: LineKey, ms = BUBBLE_MS) => {
    bubble = line(key)
    bubbleLeft = ms
  }

  return {
    get fx() {
      return fx
    },
    get bubble() {
      return bubble
    },
    get shake() {
      return shakeLeft / SHAKE_MS
    },
    onEvent(e, f) {
      const delayed = DELAYS[f.save.delay] > 0
      switch (e.type) {
        case 'scene': {
          bubble = null
          fx = {}
          goldPraised = false
          const key = SCENE_LINES[e.scene]
          if (key) say(key, Infinity)
          if (e.scene === 'RIDING') say('enter')
          if (e.scene === 'KNOCK_SCREEN') say(delayed ? 'knockDelay' : 'knockCable', Infinity)
          break
        }
        case 'hit':
          fx.hit = { age: 0, side: e.kind === 'left' ? -1 : e.kind === 'right' ? 1 : 0 }
          if (!e.practice) fx.lost = { age: 0, side: e.lives }
          shakeLeft = SHAKE_MS
          if (e.practice && delayed) say('practice')
          else if (!e.practice && e.lives === 1) say('lastLife')
          else say(e.kind === 'top' ? 'hitTop' : 'hitSide')
          break
        case 'fall':
          fx.lost = { age: 0, side: e.lives }
          shakeLeft = SHAKE_MS
          say(e.lives === 1 ? 'lastLife' : 'fall')
          break
        case 'gold':
          fx.gold = { age: 0, side: f.ride?.pose === 'left' ? -1 : 1 }
          if (!goldPraised) say('gold')
          goldPraised = true
          break
        case 'segment':
          goldPraised = false
          break
        case 'forkSeen':
        case 'forkRight':
          say(e.type)
          break
      }
    },
    tick(ms) {
      shakeLeft = Math.max(0, shakeLeft - ms)
      bubbleLeft -= ms
      for (const trace of Object.values(fx)) trace.age += ms
      if (bubbleLeft <= 0) bubble = null
    },
  }
}
