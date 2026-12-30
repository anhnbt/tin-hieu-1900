import { createAmbience, type Air, type Ambience } from './ambience'
import { PHONE_KEYS, type PhoneKey } from './input'
import { KNOCKS_MS, TIMING } from './sim/config'
import { VOICES } from './text'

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
/** Made on the spot, without a recording. */
export const SYNTHS = ['babble', 'step', 'stepFast', 'squawk', 'squeal', 'gulp', 'pant', 'boing', 'kiss'] as const
type SynthName = (typeof SYNTHS)[number]
export type SoundName = RecordedName | SynthName
export const SOUND_NAMES: readonly SoundName[] = [...RECORDED, ...SYNTHS]
type VoiceName = `voice-${string}`
export type Recordings = Partial<Record<RecordedName | 'wheels' | VoiceName, AudioBuffer>>
const VOICE_FILES = Object.keys(FILES).map((f) => f.slice('./sounds/'.length, -'.mp3'.length)).filter((n): n is VoiceName => n.startsWith('voice-'))

/** Speech needs half the room of the other sounds, and there is a lot of it. */
function unpacker(speech: boolean): OfflineAudioContext {
  try {
    return new OfflineAudioContext(1, 1, speech ? 24000 : 44100)
  } catch {
    return new OfflineAudioContext(1, 1, 44100)
  }
}

/** Unpacks the recordings. Needs no press: nothing plays yet. One that fails is left out. */
export async function loadRecordings(): Promise<Recordings> {
  const out: Recordings = {}
  await Promise.all(([...RECORDED, 'wheels' as const, ...VOICE_FILES]).map(async (name) => {
    try {
      const bytes = await (await fetch(FILES[`./sounds/${name}.mp3`])).arrayBuffer()
      out[name] = await unpacker(name.startsWith('voice-')).decodeAudioData(bytes)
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
  /** Says a line in his own voice if it was recorded, and mumbles otherwise. */
  speak(line: string): void
  wheels(on: boolean, segment: number): void
  /** The air of the place, softer while somebody is talking. */
  air(air: Air, talking: boolean): void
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
    breath.gain.linearRampToValueAtTime(0.95, t + 0.025)
    breath.gain.setValueAtTime(0.95, t + length * 0.6)
    breath.gain.linearRampToValueAtTime(0.03, t + length)
    t += length + 0.015
  }
  breath.gain.linearRampToValueAtTime(0, t + 0.03)
  throat.start(start)
  throat.stop(t + 0.05)
}

/** A throat or a spring: a tone that runs through `pitches`, shaken `flutter` times a second. */
function sing(s: Studio, type: OscillatorType, pitches: number[], length: number, volume: number, bands: number[], flutter = 0, after = 0): void {
  const t = s.ctx.currentTime + after
  const osc = s.ctx.createOscillator()
  osc.type = type
  const off = 1 + (Math.random() - 0.5) * 0.14
  osc.frequency.setValueAtTime(pitches[0] * off, t)
  pitches.slice(1).forEach((f, i) => osc.frequency.linearRampToValueAtTime(f * off, t + (length * (i + 1)) / (pitches.length - 1)))
  const gain = s.ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.012)
  gain.gain.setValueAtTime(volume, t + length * 0.6)
  gain.gain.linearRampToValueAtTime(0, t + length)
  gain.connect(s.out)
  if (flutter) {
    const shake = s.ctx.createOscillator()
    shake.type = 'square'
    shake.frequency.value = flutter
    const depth = s.ctx.createGain()
    depth.gain.value = pitches[0] * 0.13
    shake.connect(depth).connect(osc.frequency)
    shake.start(t)
    shake.stop(t + length)
  }
  if (!bands.length) osc.connect(gain)
  for (const f of bands) {
    const filter = s.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = f
    filter.Q.value = 3
    osc.connect(filter).connect(gain)
  }
  osc.start(t)
  osc.stop(t + length + 0.02)
}

/** Air: a puff of noise around one pitch. */
function puff(s: Studio, f: number, length: number, volume: number, after = 0): void {
  const t = s.ctx.currentTime + after
  const buffer = s.ctx.createBuffer(1, Math.ceil(s.ctx.sampleRate * length), s.ctx.sampleRate)
  const x = buffer.getChannelData(0)
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.sin((i / x.length) * Math.PI)
  const source = s.ctx.createBufferSource()
  source.buffer = buffer
  const filter = s.ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = f
  filter.Q.value = 1.4
  const gain = s.ctx.createGain()
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(s.out)
  source.start(t)
}

const MAKE: Record<Exclude<SynthName, 'babble'>, (s: Studio) => void> = {
  step(s) { sing(s, 'sine', [135, 52], 0.085, 0.17, []) },
  stepFast(s) {
    sing(s, 'sine', [165, 60], 0.07, 0.21, [])
    puff(s, 3200, 0.04, 0.08)
  },
  squawk(s) {
    sing(s, 'sawtooth', [430, 720, 610], 0.17, 0.5, [1150, 2500], 34)
    sing(s, 'sawtooth', [560, 860, 380], 0.3, 0.55, [1050, 2300], 29, 0.2)
  },
  squeal(s) { sing(s, 'sawtooth', [620, 1250, 980, 1380, 700], 0.62, 0.5, [1700, 3100], 21) },
  gulp(s) {
    sing(s, 'sine', [330, 130], 0.1, 0.45, [])
    sing(s, 'sine', [150, 420], 0.09, 0.4, [], 0, 0.13)
  },
  pant(s) { for (let i = 0; i < 4; i++) puff(s, i % 2 ? 900 : 1500, 0.17, 0.5, i * 0.24) },
  boing(s) { sing(s, 'triangle', [140, 520, 260, 610, 330, 660], 0.75, 0.4, [], 13) },
  kiss(s) {
    puff(s, 2600, 0.09, 0.8)
    sing(s, 'sine', [700, 1900], 0.08, 0.35, [], 0, 0.03)
  },
}

export function createSound(recordings: Recordings, makeContext: () => AudioContext = () => new AudioContext()): Sound {
  let studio: Studio | null = null
  let broken = false
  let muted = false
  let ambience: Ambience | null = null
  let wanted: [Air, boolean] | null = null
  let voice: { source: AudioBufferSourceNode; gain: GainNode } | null = null

  /** The game goes on in silence if sound fails, whatever the reason. */
  const safely = (work: (s: Studio) => void) => {
    if (!studio || broken) return
    try {
      work(studio)
    } catch {
      broken = true
    }
  }

  /** What was asked for before the first press starts with it. */
  const blow = (s: Studio) => {
    if (!wanted) return
    ambience ??= createAmbience(s.ctx, s.out)
    ambience.set(...wanted)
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
        blow(s)
      })
    },
    key(k) {
      safely((s) => DTMF[k].forEach((f) => tone(s, f, 0, 0.12, 0.09)))
    },
    play(name) {
      safely((s) => {
        if (name === 'babble') return mumble(s, 0.16)
        if (name in MAKE) return MAKE[name as keyof typeof MAKE](s)
        const buffer = recordings[name as RecordedName]
        if (name === 'knock') for (const at of KNOCKS_MS) playBuffer(s, buffer, at / 1000, 0.05)
        // The cart hangs in the air first.
        else if (name === 'fall') playBuffer(s, buffer, TIMING.hang / 1000)
        else if (name === 'lean') playBuffer(s, buffer, 0, 0.12, 0.7)
        else playBuffer(s, buffer, 0, name === 'hit' || name === 'bonk' || name === 'gold' ? 0.04 : 0)
      })
    },
    speak(line) {
      safely((s) => {
        // A cry may break in. The voice before it is taken away quickly, but not chopped.
        if (voice) {
          voice.gain.gain.setTargetAtTime(0, s.ctx.currentTime, 0.02)
          voice.source.stop(s.ctx.currentTime + 0.1)
        }
        voice = null
        const buffer = recordings[`voice-${VOICES[line]}`]
        if (!buffer) return mumble(s, 0.16)
        const source = s.ctx.createBufferSource()
        const gain = s.ctx.createGain()
        source.buffer = buffer
        source.connect(gain).connect(s.out)
        voice = { source, gain }
        source.start(s.ctx.currentTime + 0.05, silenceBefore(buffer))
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
    air(air, talking) {
      wanted = [air, talking]
      safely(blow)
    },
    setMuted(value) {
      muted = value
      safely((s) => s.out.gain.setTargetAtTime(value ? 0 : VOLUME, s.ctx.currentTime, 0.02))
    },
  }
}
