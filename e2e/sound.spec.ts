import { expect, test } from '@playwright/test'
import { TIMING } from '../src/sim/config'
import { open, toRide } from './helpers'

test('every sound is heard, on time and without crackling', async ({ page }) => {
  await open(page)
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'WebKit for Windows has no Web Audio: check on a real iPhone')
  const heard = await page.evaluate(async () => {
    const { createSound, loadRecordings, SOUND_NAMES } = (await import('/src/audio.ts' as string)) as typeof import('../src/audio')
    const recordings = await loadRecordings()
    /** Loudness of one second and a half, played by the real program into a tape instead of a speaker. */
    const listen = async (work: (s: import('../src/audio').Sound) => void) => {
      const tape = new OfflineAudioContext(1, 66150, 44100)
      const s = createSound(recordings, () => Object.assign(tape, { resume: async () => {} }) as unknown as AudioContext)
      s.unlock()
      work(s)
      const x = (await tape.startRendering()).getChannelData(0)
      const first = x.findIndex((v) => Math.abs(v) > 0.01)
      return { peak: x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), first: first / 44.1 }
    }
    const out: Record<string, { peak: number; first: number }> = {}
    for (const name of SOUND_NAMES) out[name] = await listen((s) => s.play(name))
    out.key = await listen((s) => s.key('5'))
    out.wheels = await listen((s) => s.wheels(true, 3))
    out.nothing = await listen(() => {})
    out.muted = await listen((s) => { s.setMuted(true); s.wheels(true, 3) })
    return out
  })
  console.log(Object.entries(heard).map(([k, v]) => `${k} ${v.peak.toFixed(2)}@${v.first.toFixed(0)}ms`).join('  '))
  const { nothing, muted, ...rest } = heard
  expect(nothing.peak).toBe(0)
  expect(muted.peak).toBeLessThan(0.05)
  for (const [name, { peak, first }] of Object.entries(rest)) {
    expect(peak, `${name} is heard`).toBeGreaterThan(0.05)
    expect(peak, `${name} does not crackle`).toBeLessThanOrEqual(1)
    // The voice waits for the blow before it; everything else answers at once.
    // The fall waits until he has noticed that there is no track.
    const due = name === 'fall' ? TIMING.hang : name === 'babble' ? 160 : 0
    if (name === 'wheels') continue
    expect(first, `${name} is not early`).toBeGreaterThanOrEqual(due)
    expect(first, `${name} is on time`).toBeLessThan(due + (name === 'babble' ? 100 : 40))
  }
})

test('the wheels and the wind fall silent as soon as the page is hidden', async ({ page }) => {
  await page.addInitScript(() => {
    const seen = new Map<AudioParam, number>()
    Object.assign(window, { __targets: seen })
    if (!('AudioParam' in window)) return
    const real = AudioParam.prototype.setTargetAtTime
    AudioParam.prototype.setTargetAtTime = function (value, ...rest) {
      seen.set(this, value)
      return real.call(this, value, ...rest)
    }
  })
  await open(page)
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'WebKit for Windows has no Web Audio: check on a real iPhone')
  await toRide(page)
  /** The volumes of the wheels (0.24) and of the wind in the mine (0.65 at its entrance). */
  const loud = () => page.evaluate(() => [...(window as unknown as { __targets: Map<AudioParam, number> }).__targets.values()].filter((v) => v === 0.24 || v === 0.65).sort())
  expect(await loud()).toEqual([0.24, 0.65])
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(await loud()).toEqual([])
})

test('the glass is heard breaking with the last knock, once', async ({ page }) => {
  await page.addInitScript(() => {
    const played: (AudioBuffer | null)[] = []
    Object.assign(window, { __played: played })
    if (!('AudioContext' in window)) return
    const real = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...when) {
      played.push(this.buffer)
      return real.apply(this, when)
    }
  })
  await open(page)
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'WebKit for Windows has no Web Audio: check on a real iPhone')
  await toRide(page)
  const heard = await page.evaluate(() => {
    const g = window.__game
    const { __played: played } = window as unknown as { __played: (AudioBuffer | null)[] }
    for (let i = 0; i < 12000 && g.flow.scene === 'RIDING'; i++) g.advance(10)
    while (g.flow.sceneMs < 920) g.advance(10)
    const before = played.length
    g.advance(10)
    const now = played.slice(before)
    g.advance(1000)
    // He may speak afterwards, but the glass does not break again.
    return { now: now.length, again: played.slice(before + now.length).filter((b) => now.includes(b)).length }
  })
  expect(heard).toEqual({ now: 1, again: 0 })
})

test('the air of every place blows softly, in gusts, and steps back for a voice', async ({ page }) => {
  await open(page)
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'WebKit for Windows has no Web Audio: check on a real iPhone')
  const heard = await page.evaluate(async () => {
    const { createSound } = (await import('/src/audio.ts' as string)) as typeof import('../src/audio')
    const RATE = 22050
    const listen = async (place: 'line' | 'mine' | 'forest' | 'tree' | null, talking = false) => {
      const tape = new OfflineAudioContext(1, RATE * 24, RATE)
      const s = createSound({}, () => Object.assign(tape, { resume: async () => {} }) as unknown as AudioContext)
      s.air({ place, strength: 0.5 }, talking)
      s.unlock()
      const x = (await tape.startRendering()).getChannelData(0).subarray(RATE * 4)
      const parts = Array.from({ length: 40 }, (_, i) => x.subarray((i * RATE) / 2, ((i + 1) * RATE) / 2))
      const loud = parts.map((p) => Math.sqrt(p.reduce((a, v) => a + v * v, 0) / p.length))
      return { mean: loud.reduce((a, v) => a + v, 0) / loud.length, low: Math.min(...loud), high: Math.max(...loud), peak: x.reduce((a, v) => Math.max(a, Math.abs(v)), 0) }
    }
    const out: Record<string, Awaited<ReturnType<typeof listen>>> = {}
    for (const place of ['line', 'mine', 'forest', 'tree'] as const) {
      out[place] = await listen(place)
      out[`${place} under a voice`] = await listen(place, true)
    }
    return { out, nothing: (await listen(null)).peak }
  })
  console.log(Object.entries(heard.out).map(([k, v]) => `${k}: ${v.mean.toFixed(3)} (${v.low.toFixed(3)} to ${v.high.toFixed(3)}, peak ${v.peak.toFixed(2)})`).join('\n'))
  expect(heard.nothing).toBe(0)
  for (const place of ['line', 'mine', 'forest', 'tree']) {
    const [alone, under] = [heard.out[place], heard.out[`${place} under a voice`]]
    // The voices are at about 0.16.
    expect(alone.mean, place).toBeGreaterThan(0.006)
    expect(alone.high, place).toBeLessThan(0.08)
    expect(under.mean, place).toBeLessThan(alone.mean * 0.65)
    if (place !== 'line') expect(alone.high / alone.low, `${place} comes in gusts`).toBeGreaterThan(1.6)
  }
})
