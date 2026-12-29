import { expect, test } from '@playwright/test'
import { open } from './helpers'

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
