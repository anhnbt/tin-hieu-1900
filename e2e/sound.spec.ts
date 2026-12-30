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

test('the wheels fall silent as soon as the page is hidden', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: number[] = []
    Object.assign(window, { __targets: seen })
    if (!('AudioParam' in window)) return
    const real = AudioParam.prototype.setTargetAtTime
    AudioParam.prototype.setTargetAtTime = function (value, ...rest) {
      seen.push(value)
      return real.call(this, value, ...rest)
    }
  })
  await open(page)
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'WebKit for Windows has no Web Audio: check on a real iPhone')
  await toRide(page)
  const last = () => page.evaluate(() => (window as unknown as { __targets: number[] }).__targets.at(-1))
  expect(await last()).toBeGreaterThan(0)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(await last()).toBe(0)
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
