import { expect, test } from '@playwright/test'
import { open, toRide } from './helpers'

test('every sound plays in a real browser without breaking the studio', async ({ page }) => {
  await open(page)
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'WebKit for Windows has no Web Audio: check on a real iPhone')
  const result = await page.evaluate(async () => {
    const { createSound } = (await import('/src/audio.ts' as string)) as typeof import('../src/audio')
    const ctx = new AudioContext()
    let made = 0
    const real = ctx.createOscillator.bind(ctx)
    ctx.createOscillator = () => { made++; return real() }
    const s = createSound(() => ctx)
    s.unlock()
    const counts: Record<string, number> = {}
    const count = (name: string, work: () => void) => { const before = made; work(); counts[name] = made - before }
    s.wheels(true, 3)
    s.setMuted(true)
    s.setMuted(false)
    for (const name of ['ring', 'hit', 'gold', 'fall', 'knock', 'forkRight', 'win', 'babble'] as const) count(name, () => s.play(name))
    count('key', () => s.key('5'))
    await ctx.close()
    return counts
  })
  for (const [name, n] of Object.entries(result)) expect(n, name).toBeGreaterThan(0)
  expect(result.key).toBe(2)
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
