import { PHONE_KEYS, type PhoneKey } from './input'
import { KNOCKS_MS, TIMING } from './sim/config'

const ROWS = [697, 770, 852, 941]
const COLUMNS = [1209, 1336, 1477]
/** The two tones of each phone key, in hertz. */
export const DTMF = Object.fromEntries(
  PHONE_KEYS.map((k, i) => [k, [ROWS[Math.floor(i / 3)], COLUMNS[i % 3]]]),
) as Record<PhoneKey, [number, number]>

/** Mixed from recordings by tools/build_sounds.py. They travel inside the program, like the pictures. */
const FILES = import.meta.glob<string>('./sounds/*.mp3', { query: '?inline', import: 'default', eager: true })
const RECORDED = [
  'hit', 'bonk', 'gold', 'fall', 'knock', 'smash', 'forkSeen', 'forkRight', 'win', 'lean', 'tvOn', 'pickUp',
] as const
export type RecordedName = (typeof RECORDED)[number]
export type SoundName = RecordedName | 'ring' | 'babble'
export const SOUND_NAMES: readonly SoundName[] = [...RECORDED, 'ring', 'babble']
export type Recordings = Partial<Record<RecordedName | 'wheels', AudioBuffer>>

/** Unpacks the recordings. Needs no press: nothing plays yet. One that fails is left out. */
export async function loadRecordings(): Promise<Recordings> {
  const out: Recordings = {}
  await Promise.all(([...RECORDED, 'wheels'] as const).map(async (name) => {
    try {
      const bytes = await (await fetch(FILES[`./sounds/${name}.mp3`])).arrayBuffer()
      out[name] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes)
    } catch {
      // Silence for this one.
    }
  }))
  return out
}

/** Mp3 starts with a moment of nothing, which would make every sound late. */
function silenceBefore(buffer: AudioBuffer): number {
  const x = buffer.getChannelData(0)
  const i = x.findIndex((v) => Math.abs(v) > 0.01)
  return Math.max(0, i) / buffer.sampleRate
}

export interface Sound {
  /** Call from every press: browsers open sound only then, and iPhones close it again. */
  unlock(): void
  key(k: PhoneKey): void
  play(name: SoundName): void
  wheels(on: boolean, segment: number): void
  setMuted(muted: boolean): void
}

interface Studio {
  ctx: AudioContext
  out: GainNode
  wheels: AudioBufferSourceNode | null
  wheelsGain: GainNode
}

const VOLUME = 0.8
const WHEELS_VOLUME = 0.24

function openStudio(ctx: AudioContext, muted: boolean): Studio {
  const out = ctx.createGain()
  out.gain.value = muted ? 0 : VOLUME
  // Only catches peaks. The browser's own setting squeezes everything and makes it pump.
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -6
  limiter.knee.value = 4
  limiter.ratio.value = 12
  limiter.attack.value = 0.002
  limiter.release.value = 0.12
  out.connect(limiter).connect(ctx.destination)
  const wheelsGain = ctx.createGain()
  wheelsGain.gain.value = 0
  wheelsGain.connect(out)
  return { ctx, out, wheels: null, wheelsGain }
}

/** The wheels turn all the time; only their volume changes. */
function startWheels(s: Studio, buffer: AudioBuffer | undefined): void {
  if (s.wheels || !buffer) return
  const wheels = s.ctx.createBufferSource()
  wheels.buffer = buffer
  wheels.loop = true
  // The recording goes one and a half times round a track of two seconds: any two seconds of it join up.
  wheels.loopStart = 0.4
  wheels.loopEnd = 2.4
  wheels.connect(s.wheelsGain)
  wheels.start(0, 0.4)
  s.wheels = wheels
}

/** `spread` changes the speed a little each time, so that no two are the same. */
function playBuffer(s: Studio, buffer: AudioBuffer | undefined, after = 0, spread = 0, volume = 1): void {
  if (!buffer) return
  const source = s.ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread
  const gain = s.ctx.createGain()
  gain.gain.value = volume
  source.connect(gain).connect(s.out)
  source.start(s.ctx.currentTime + after, silenceBefore(buffer))
}

function tone(s: Studio, f: number, after: number, length: number, volume: number): void {
  const t = s.ctx.currentTime + after
  const osc = s.ctx.createOscillator()
  osc.frequency.value = f
  const gain = s.ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.01)
  gain.gain.setValueAtTime(volume, t + length - 0.03)
  gain.gain.linearRampToValueAtTime(0, t + length)
  osc.connect(gain).connect(s.out)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

/** Where the mouth resonates for a, ơ, ô, e, ư, in hertz. */
const VOWELS = [[750, 1150, 2500], [520, 1250, 2450], [430, 820, 2400], [560, 1800, 2550], [330, 1350, 2300]]

/** An old man mumbling: one buzzing throat, a mouth that moves from vowel to vowel, a breath between syllables. */
function mumble(s: Studio, after: number): void {
  const start = s.ctx.currentTime + after
  const syllables = 4 + Math.floor(Math.random() * 3)
  const throat = s.ctx.createOscillator()
  throat.type = 'sawtooth'
  const breath = s.ctx.createGain()
  breath.gain.setValueAtTime(0, start)
  const mouth = [1, 0.55, 0.2].map((loudness, i) => {
    const filter = s.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 5 + i * 3
    const gain = s.ctx.createGain()
    gain.gain.value = loudness
    throat.connect(filter).connect(gain).connect(breath)
    return filter
  })
  breath.connect(s.out)
  let t = start
  for (let i = 0; i < syllables; i++) {
    const length = 0.1 + Math.random() * 0.07
    const vowel = VOWELS[Math.floor(Math.random() * VOWELS.length)]
    // The voice falls towards the end of what he says.
    const pitch = 138 - (i / syllables) * 28 + Math.random() * 26
    throat.frequency.setValueAtTime(pitch * (0.92 + Math.random() * 0.1), t)
    throat.frequency.linearRampToValueAtTime(pitch, t + length)
    mouth.forEach((f, k) => f.frequency.setTargetAtTime(vowel[k], t, 0.018))
    breath.gain.linearRampToValueAtTime(0.5, t + 0.025)
    breath.gain.setValueAtTime(0.5, t + length * 0.6)
    breath.gain.linearRampToValueAtTime(0.03, t + length)
    t += length + 0.015
  }
  breath.gain.linearRampToValueAtTime(0, t + 0.03)
  throat.start(start)
  throat.stop(t + 0.05)
}

export function createSound(recordings: Recordings, makeContext: () => AudioContext = () => new AudioContext()): Sound {
  let studio: Studio | null = null
  let broken = false
  let muted = false

  /** The game goes on in silence if sound fails, whatever the reason. */
  const safely = (work: (s: Studio) => void) => {
    if (!studio || broken) return
    try {
      work(studio)
    } catch {
      broken = true
    }
  }

  return {
    unlock() {
      if (broken) return
      if (!studio) {
        try {
          // iPhones: play even when the ringer switch is off.
          const session = (globalThis.navigator as { audioSession?: { type: string } } | undefined)?.audioSession
          if (session) session.type = 'playback'
          studio = openStudio(makeContext(), muted)
        } catch {
          broken = true
        }
      }
      safely((s) => {
        if (s.ctx.state !== 'running') s.ctx.resume().catch(() => {})
        startWheels(s, recordings.wheels)
      })
    },
    key(k) {
      safely((s) => DTMF[k].forEach((f) => tone(s, f, 0, 0.12, 0.09)))
    },
    play(name) {
      safely((s) => {
        if (name === 'babble') return mumble(s, 0.16)
        // What a caller hears while it rings at the other end.
        if (name === 'ring') return tone(s, 425, 0, 0.42, 0.16)
        const buffer = recordings[name]
        if (name === 'knock') for (const at of KNOCKS_MS) playBuffer(s, buffer, at / 1000, 0.05)
        // The cart hangs in the air first.
        else if (name === 'fall') playBuffer(s, buffer, TIMING.hang / 1000)
        else if (name === 'lean') playBuffer(s, buffer, 0, 0.12, 0.7)
        else playBuffer(s, buffer, 0, name === 'hit' || name === 'bonk' || name === 'gold' ? 0.04 : 0)
      })
    },
    wheels(on, segment) {
      safely((s) => {
        const t = s.ctx.currentTime
        startWheels(s, recordings.wheels)
        s.wheels?.playbackRate.setTargetAtTime(0.9 + segment * 0.11, t, 0.2)
        s.wheelsGain.gain.setTargetAtTime(on ? WHEELS_VOLUME : 0, t, 0.05)
      })
    },
    setMuted(value) {
      muted = value
      safely((s) => s.out.gain.setTargetAtTime(value ? 0 : VOLUME, s.ctx.currentTime, 0.02))
    },
  }
}
