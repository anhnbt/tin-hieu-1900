import { PHONE_KEYS, type PhoneKey } from './input'
import { KNOCKS_MS } from './sim/config'

const ROWS = [697, 770, 852, 941]
const COLUMNS = [1209, 1336, 1477]
/** The two tones of each phone key, in hertz. */
export const DTMF = Object.fromEntries(
  PHONE_KEYS.map((k, i) => [k, [ROWS[Math.floor(i / 3)], COLUMNS[i % 3]]]),
) as Record<PhoneKey, [number, number]>

export type SoundName = 'ring' | 'hit' | 'gold' | 'fall' | 'knock' | 'smash' | 'forkRight' | 'win' | 'babble'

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
  noise: AudioBuffer
  wheels: AudioBufferSourceNode
  wheelsGain: GainNode
}

const VOLUME = 0.7
const WHEELS_VOLUME = 0.16

function openStudio(ctx: AudioContext, muted: boolean): Studio {
  const out = ctx.createGain()
  out.gain.value = muted ? 0 : VOLUME
  const limiter = ctx.createDynamicsCompressor()
  out.connect(limiter).connect(ctx.destination)

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const n = noise.getChannelData(0)
  for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1

  // Two knocks and a pause: wheels over a rail joint, looped.
  const clack = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate)
  const c = clack.getChannelData(0)
  for (const at of [0, 0.12]) {
    const from = Math.floor(at * ctx.sampleRate)
    for (let i = 0; i < 0.06 * ctx.sampleRate; i++) {
      const t = i / ctx.sampleRate
      c[from + i] += (Math.sin(2 * Math.PI * 190 * t) * 0.6 + n[i] * 0.4) * Math.exp(-t * 70)
    }
  }
  const wheels = ctx.createBufferSource()
  wheels.buffer = clack
  wheels.loop = true
  const wheelsGain = ctx.createGain()
  wheelsGain.gain.value = 0
  wheels.connect(wheelsGain).connect(out)
  wheels.start()
  return { ctx, out, noise, wheels, wheelsGain }
}

/** One note that may slide from `from` to `to` hertz. */
function tone(s: Studio, type: OscillatorType, from: number, to: number, after: number, length: number, volume: number): void {
  const t = s.ctx.currentTime + after
  const osc = s.ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + length)
  const gain = s.ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.008)
  gain.gain.setValueAtTime(volume, t + length * 0.6)
  gain.gain.linearRampToValueAtTime(0, t + length)
  osc.connect(gain).connect(s.out)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

function thud(s: Studio, cutoff: number, after: number, length: number, volume: number, type: BiquadFilterType = 'lowpass'): void {
  const t = s.ctx.currentTime + after
  const source = s.ctx.createBufferSource()
  source.buffer = s.noise
  const filter = s.ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = cutoff
  const gain = s.ctx.createGain()
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  source.connect(filter).connect(gain).connect(s.out)
  source.start(t, Math.random() * 0.5, length)
}

const EFFECTS: Record<SoundName, (s: Studio) => void> = {
  ring(s) {
    // The old exchange: 425 Hz, chopped by the bell.
    for (let i = 0; i < 10; i++) tone(s, 'sine', i % 2 ? 480 : 425, i % 2 ? 480 : 425, i * 0.045, 0.05, 0.22)
  },
  hit(s) {
    thud(s, 900, 0, 0.25, 0.9)
    tone(s, 'triangle', 170, 60, 0, 0.22, 0.6)
  },
  gold(s) {
    tone(s, 'triangle', 988, 988, 0, 0.08, 0.3)
    tone(s, 'triangle', 1319, 1319, 0.08, 0.22, 0.3)
  },
  fall(s) {
    tone(s, 'sine', 900, 90, 0, 1.6, 0.35)
    thud(s, 400, 1.7, 0.4, 0.9)
  },
  knock(s) {
    for (const at of KNOCKS_MS.map((ms) => ms / 1000)) {
      thud(s, 1800, at, 0.07, 0.9)
      tone(s, 'sine', 320, 240, at, 0.06, 0.4)
      thud(s, 5000, at, 0.05, 0.25, 'highpass')
    }
  },
  smash(s) {
    thud(s, 3200, 0, 0.45, 0.7, 'highpass')
    // Splinters ringing on the floor, ever fewer.
    for (let i = 0; i < 12; i++) {
      const f = 2200 + Math.random() * 3600
      tone(s, 'sine', f, f * 0.97, 0.03 + (i / 12) ** 1.6 * 0.9 + Math.random() * 0.04, 0.09, 0.13 * (1 - i / 14))
    }
  },
  forkRight(s) {
    ;[659, 784, 1047].forEach((f, i) => tone(s, 'triangle', f, f, i * 0.09, 0.14, 0.28))
  },
  win(s) {
    ;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(s, 'triangle', f, f, i * 0.14, i === 5 ? 0.6 : 0.16, 0.3))
  },
  babble(s) {
    for (let i = 0; i < 5; i++) {
      const f = 150 + Math.random() * 90
      tone(s, 'sawtooth', f, f * (0.8 + Math.random() * 0.5), i * 0.11, 0.09, 0.09)
    }
  },
}

export function createSound(makeContext: () => AudioContext = () => new AudioContext()): Sound {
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
      })
    },
    key(k) {
      safely((s) => DTMF[k].forEach((f) => tone(s, 'sine', f, f, 0, 0.14, 0.16)))
    },
    play(name) {
      safely(EFFECTS[name])
    },
    wheels(on, segment) {
      safely((s) => {
        const t = s.ctx.currentTime
        s.wheels.playbackRate.setTargetAtTime(1 + segment * 0.16, t, 0.2)
        s.wheelsGain.gain.setTargetAtTime(on ? WHEELS_VOLUME : 0, t, 0.05)
      })
    },
    setMuted(value) {
      muted = value
      safely((s) => s.out.gain.setTargetAtTime(value ? 0 : VOLUME, s.ctx.currentTime, 0.02))
    },
  }
}
