import type { Flow, FlowEvent, Scene } from '../flow'
import type { PhoneKey } from '../input'
import { DELAYS, TIMING } from '../sim/config'
import type { Foe } from '../sim/climb'
import type { Beat, Obstacle } from '../sim/run'
import type { ObstacleKind } from '../sim/track'
import { makeSpeaker, type LineKey } from '../text'

const BEAT_LINES: Partial<Record<Beat, LineKey>> = {
  flatter: 'runFlatter', snatch: 'runSnatch', giveBack: 'runGiveBack', quarrel: 'runQuarrel', quiet: 'runQuiet', boar: 'runBoar', rush: 'runRush', scream: 'runScream',
}

const BUBBLE_MS = 1500
const SHAKE_MS = 250

const SCENE_LINES: Partial<Record<Scene, LineKey>> = {
  MENU: 'menu',
  GOAL: 'goal',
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
export type Fx = Partial<Record<'gold' | 'hit' | 'lost' | 'poke', Trace>>

const FILM_LINES: Record<Obstacle, [LineKey, LineKey]> = {
  bamboo: ['runBump', 'runTrousers'], hive: ['runHive', 'runHoney'], camel: ['runCamel', 'runCamel'], boar: ['runBoarHit', 'runFaint'],
}
const FOE_LINES: Record<Foe, LineKey> = { monkey: 'climbMonkey', fruit: 'climbFruit', snake: 'climbSnake' }
const KEY_LINES: Record<PhoneKey, LineKey> = {
  '1': 'key1', '2': 'key2', '3': 'key3', '4': 'idleSteer', '5': 'key5', '6': 'idleSteer',
  '7': 'key7', '8': 'idleSteer', '9': 'key9', '0': 'key0', '*': 'keyStar', '#': 'keyHash',
}
/** After so many good dodges in a row he is proud. */
const PROUD = 5

export interface Director {
  readonly fx: Fx

  /** What is being said right now. */
  readonly bubble: string | null
  /** 1 at the moment of a blow, 0 when the picture is still. */
  readonly shake: number
  onEvent(e: FlowEvent, f: Flow): void
  /** A phone key was pressed that may mean nothing right now. */
  poke(key: PhoneKey, f: Flow): void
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
  let scene: Scene = 'IDLE'
  let quiet = 0
  let dodges = 0
  let blows = 0
  let lastHit: ObstacleKind | null = null
  /** The next beats of a joke. */
  let later: { wait: number; key: LineKey; ms: number }[] = []

  const say = (key: LineKey, ms = BUBBLE_MS) => {
    bubble = line(key)
    bubbleLeft = ms
    quiet = 0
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
          later = []
          const startled = scene === 'IDLE' && e.scene === 'MENU'
          scene = e.scene
          quiet = dodges = 0
          lastHit = null
          goldPraised = false
          const key = f.invited ? 'invite' : e.scene === 'RESULT' && f.game !== 'cart' ? 'runBye' : e.scene === 'GOAL' && f.game === 'rope' ? 'climbGoal' : SCENE_LINES[e.scene]
          if (key) say(key, Infinity)
          if (startled) {
            say('wake', Infinity)
            later = [{ wait: TIMING.wake, key: 'menu', ms: Infinity }]
          }
          if (e.scene === 'RIDING') say('enter')
          if (e.scene === 'CLIMBING') say('climbStart', 2200)
          if (e.scene === 'GOAL') later = [{ wait: TIMING.sip, key: f.game === 'rope' ? 'climbOops' : 'goalOops', ms: Infinity }]
          if (e.scene === 'KNOCK_SCREEN') {
            say('knock', Infinity)
            later = [{ wait: TIMING.oops, key: 'smash', ms: Infinity }, { wait: TIMING.taunt, key: delayed ? 'knockDelay' : 'knockCable', ms: Infinity }]
          }
          if (e.scene === 'TREASURE') later = [{ wait: TIMING.drop, key: 'treasureOops', ms: Infinity }]
          break
        }
        case 'hit':
          fx.hit = { age: 0, side: e.kind === 'left' ? -1 : e.kind === 'right' ? 1 : 0 }
          if (!e.practice) fx.lost = { age: 0, side: e.lives }
          shakeLeft = SHAKE_MS
          if (e.practice && delayed) say('practice')
          else if (!e.practice && e.lives === 1) say('lastLife')
          else if (!e.practice && e.kind === lastHit) say('again')
          else say(e.kind === 'top' ? 'hitTop' : 'hitSide')
          if (!e.practice) lastHit = e.kind
          dodges = 0
          break
        case 'fall':
          fx.lost = { age: 0, side: e.lives }
          shakeLeft = SHAKE_MS
          say('fallHang', Infinity)
          later = [{ wait: TIMING.hang, key: e.lives === 1 ? 'lastLife' : 'fall', ms: 2000 }]
          dodges = 0
          break
        case 'bump':
          fx.hit = { age: 0, side: 0 }
          if (!e.practice) fx.lost = { age: 0, side: e.lives }
          shakeLeft = SHAKE_MS
          {
            const run = f.run!
            say(FILM_LINES[e.kind][run.ending], e.kind === 'camel' ? 1100 : 1400)
            // Then the one on the phone gets his share.
            const should: LineKey = run.lane > 0 ? 'runShouldLeft' : 'runShouldRight'
            const scolds: LineKey[] = e.kind === 'boar' ? ['runBlame'] : [should, 'runTease', 'runBlame']
            const next = e.practice ? 'runPractice' : e.lives === 1 ? 'lastLife' : scolds[blows++ % scolds.length]
            later = [{ wait: e.kind === 'camel' ? 2900 : 1450, key: next, ms: 1500 }]
          }
          break
        case 'thud':
          fx.hit = { age: 0, side: 0 }
          if (!e.practice) fx.lost = { age: 0, side: e.lives }
          shakeLeft = SHAKE_MS
          say(FOE_LINES[e.kind], 1300)
          later = [{ wait: 1350, key: e.practice ? 'climbPractice' : e.lives === 1 ? 'lastLife' : e.lives ? 'climbTease' : 'fall', ms: 1500 }]
          break
        case 'jewel':
          fx.gold = { age: 0, side: (f.climb?.rope ?? 1) - 1 }
          if (!goldPraised && !bubble) say('climbGem')
          goldPraised = true
          break
        case 'high':
          say('climbHigh', 2400)
          break
        case 'beat': {
          const key = BEAT_LINES[e.beat]
          if (key) say(key, e.beat === 'scream' ? 2200 : 1600)
          break
        }
        case 'leg':
          goldPraised = false
          break
        case 'deadEnd':
          fx.lost = { age: 0, side: e.lives }
          say(e.lives === 1 ? 'lastLife' : 'runDeadEnd', 2400)
          break
        case 'gem':
          fx.gold = { age: 0, side: f.run?.lane ?? 1 }
          if (!goldPraised && !bubble) say('runGem')
          goldPraised = true
          break
        case 'melon':
          say('runMelon')
          break
        case 'junction':
          say('runJunction', 2600)
          break
        case 'mapOpen':
          say('runMap', 3000)
          break
        case 'mapShut':
          bubble = null
          break
        case 'rightWay':
          say('runRight')
          break
        case 'noWay':
          say('runNoWay')
          break
        case 'tired':
          say('runTired', Infinity)
          break
        case 'gold':
          fx.gold = { age: 0, side: f.ride?.pose === 'left' ? -1 : 1 }
          if (!goldPraised) say('gold')
          goldPraised = true
          break
        case 'dodge':
          if (++dodges % PROUD === 0) say('proud')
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
    poke(key, f) {
      const steers = KEY_LINES[key] === 'idleSteer'
      if (scene === 'IDLE') {
        fx.poke = { age: 0, side: 0 }
        say(KEY_LINES[key], 2600)
      } else if (scene === 'RIDING' && f.ride?.status === 'riding' && !steers && !bubble) say(KEY_LINES[key])
    },
    tick(ms) {
      shakeLeft = Math.max(0, shakeLeft - ms)
      bubbleLeft -= ms
      for (const trace of Object.values(fx)) trace.age += ms
      if (bubbleLeft <= 0) bubble = null
      for (const beat of later) beat.wait -= ms
      if (later.length && later[0].wait <= 0) {
        const { key, ms: length } = later.shift()!
        say(key, length)
      }
      if (bubble) return
      quiet += ms
      if (scene === 'IDLE' && quiet >= TIMING.nag) say('idle', 3000)
      if (scene === 'RUNNING' && quiet >= TIMING.chat) say('runChat', 2000)
      if (scene === 'CLIMBING' && quiet >= TIMING.chat) say('climbChat', 2200)
      if (scene === 'RIDING' && quiet >= TIMING.chat) say('chat', 2000)
    },
  }
}
