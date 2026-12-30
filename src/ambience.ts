import { makeRng } from './sim/rng'
import type { Flow } from './flow'

/** Where the air is heard: down the phone line, in the mine, among the leaves, or up the tree. */
export type Place = 'line' | 'mine' | 'forest' | 'tree'
export interface Air {
  place: Place | null
  /** 0 to 1: how deep in, how high up. */
  strength: number
}

const GAME_PLACE = { cart: 'mine', ostrich: 'forest', rope: 'tree' } as const

export function airOf(f: Flow, hidden: boolean): Air {
  if (hidden || f.paused) return { place: null, strength: 0 }
  switch (f.scene) {
    case 'RIDING':
      return { place: 'mine', strength: (f.ride?.nextFork ?? 0) / 4 }
    case 'RUNNING':
      return { place: 'forest', strength: (f.run?.leg ?? 0) / 5 }
    case 'CLIMBING':
      // Tenths are enough, and spare the sound a change on every step.
      return { place: 'tree', strength: Math.min(10, Math.floor((f.climb?.upMs ?? 0) / 5200)) / 10 }
    case 'TREASURE':
    case 'GOAL':
    case 'KNOCK_SCREEN':
      return { place: GAME_PLACE[f.game], strength: 0.3 }
    default:
      return { place: 'line', strength: 0 }
  }
}

/**
 * Wind as a curve: slow swells with smaller ones on top, from 0 to 1.
 * The end joins up with the beginning, so it can go round for ever.
 */
export function gusts(length: number, swells: number, seed: number): Float32Array<ArrayBuffer> {
  const rng = makeRng(seed)
  const out = new Float32Array(length)
  for (const [times, loud] of [[1, 1], [3, 0.45], [8, 0.2]]) {
    const points = Array.from({ length: swells * times }, () => rng())
    for (let i = 0; i < length; i++) {
      const at = (i / length) * points.length
      const k = Math.floor(at)
      const u = at - k
      const ease = u * u * (3 - 2 * u)
      out[i] += loud * (points[k] * (1 - ease) + points[(k + 1) % points.length] * ease)
    }
  }
  // From dead calm to a full gust, with more calm than gust.
  let [low, high] = [Infinity, -Infinity]
  for (const v of out) [low, high] = [Math.min(low, v), Math.max(high, v)]
  for (let i = 0; i < length; i++) out[i] = ((out[i] - low) / (high - low)) ** 1.6
  return out
}

/** One voice of the air: noise through a filter that the gusts push about. */
interface Breath {
  type: BiquadFilterType
  f: number
  q: number
  /** How far a full gust moves the pitch. */
  sway: number
  volume: number
  /** The share of the volume that comes and goes. */
  gust: number
}
const PLACES: Record<Place, Breath[]> = {
  // A bad line: a narrow hiss that hardly moves.
  line: [{ type: 'bandpass', f: 1700, q: 0.7, sway: 250, volume: 0.05, gust: 0.35 }],
  // The tunnel is a pipe, and the wind plays it.
  mine: [
    { type: 'bandpass', f: 230, q: 9, sway: 330, volume: 1.1, gust: 0.9 },
    { type: 'bandpass', f: 520, q: 12, sway: 420, volume: 0.42, gust: 1 },
    { type: 'lowpass', f: 150, q: 0.5, sway: 0, volume: 0.3, gust: 0.4 },
  ],
  forest: [
    { type: 'bandpass', f: 3300, q: 0.6, sway: 1500, volume: 0.12, gust: 0.93 },
    { type: 'bandpass', f: 360, q: 1.2, sway: 180, volume: 0.22, gust: 0.7 },
  ],
  tree: [
    { type: 'bandpass', f: 380, q: 2.6, sway: 420, volume: 0.5, gust: 0.85 },
    { type: 'bandpass', f: 2700, q: 0.7, sway: 1300, volume: 0.09, gust: 0.95 },
  ],
}
/** Under a voice the air steps back. */
const UNDER_VOICE = 0.4
const GUST_RATE = 3000
const GUST_S = 41
const NOISE_S = 7

export interface Ambience {
  set(air: Air, talking: boolean): void
}

export function createAmbience(ctx: BaseAudioContext, out: AudioNode): Ambience {
  const bed = ctx.createGain()
  bed.connect(out)

  const noise = ctx.createBuffer(1, NOISE_S * ctx.sampleRate, ctx.sampleRate)
  const x = noise.getChannelData(0)
  for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1
  const wind = ctx.createBuffer(1, GUST_S * GUST_RATE, GUST_RATE)
  wind.copyToChannel(gusts(GUST_S * GUST_RATE, 9, Math.floor(Math.random() * 1e6)), 0)
  const loop = (buffer: AudioBuffer, speed: number) => {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = speed
    source.start(0, Math.random() * buffer.duration)
    return source
  }

  /** Made when a place is first entered, and quiet for ever after when it is left. */
  const places = new Map<Place, GainNode>()
  const open = (place: Place): GainNode => {
    const level = ctx.createGain()
    level.gain.value = 0
    level.connect(bed)
    PLACES[place].forEach(({ type, f, q, sway, volume, gust }, i) => {
      const filter = ctx.createBiquadFilter()
      filter.type = type
      filter.frequency.value = f
      filter.Q.value = q
      const swell = ctx.createGain()
      swell.gain.value = volume * (1 - gust)
      // Each voice has its own wind, or they would all swell together.
      const push = loop(wind, 1 + i * 0.37)
      const [bend, lift] = [ctx.createGain(), ctx.createGain()]
      bend.gain.value = sway
      lift.gain.value = volume * gust
      push.connect(bend).connect(filter.frequency)
      push.connect(lift).connect(swell.gain)
      loop(noise, 1 - i * 0.11).connect(filter).connect(swell).connect(level)
    })
    places.set(place, level)
    return level
  }

  return {
    set({ place, strength }, talking) {
      const t = ctx.currentTime
      if (place && !places.has(place)) open(place)
      // A place that is left must be gone before the page falls asleep, so out is faster than in.
      for (const [name, level] of places) level.gain.setTargetAtTime(name === place ? 0.65 + 0.35 * strength : 0, t, name === place ? 0.5 : 0.12)
      bed.gain.setTargetAtTime(talking ? UNDER_VOICE : 1, t, talking ? 0.08 : 0.45)
    },
  }
}
