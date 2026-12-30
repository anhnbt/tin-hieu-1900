import { expect, test } from '@playwright/test'
import type { DelayId } from '../src/sim/config'
import { UI } from '../src/text'
import { perfectPlan } from '../tests/helpers'
import { hold, open, root, toRide } from './helpers'

const KEY = { left: '4', right: '6', duck: '8' } as const

for (const delay of ['cable', 'phone', 'busy'] satisfies DelayId[]) {
  test(`winning with the ${delay} line, on the real keys`, async ({ page }) => {
    test.setTimeout(60_000)
    await open(page)
    await page.locator('#delay').selectOption(delay)
    await toRide(page)
    const plan = perfectPlan(await page.evaluate(() => window.__game.flow.ride!)).sort((a, b) => a.t - b.t)
    for (const { t, input } of plan) {
      await page.evaluate((until) => {
        const g = window.__game
        while (g.flow.scene === 'RIDING' && g.flow.ride!.timeMs < until) g.advance(10)
      }, t)
      if (input.type === 'down') await hold(page, KEY[input.action])
      else await page.mouse.up()
    }
    await page.evaluate(() => {
      const g = window.__game
      for (let i = 0; i < 8000 && g.flow.scene === 'RIDING'; i++) g.advance(10)
    })
    await expect(root(page)).toHaveAttribute('data-scene', 'TREASURE')
    const { lives, score } = await page.evaluate(() => window.__game.flow.ride!)
    expect(lives).toBe(3)
    await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 1000 && g.flow.scene !== 'RESULT'; i++) g.advance(10); g.advance(10) })
    await expect(page.locator('#result')).toContainText(`${UI.score}: ${score}`)
    await expect(page.locator('#result')).toContainText(UI.newBest)
    await open(page)
    expect(await page.evaluate((d) => window.__game.flow.save.best[d], delay)).toBe(score)
  })
}

test('ten real seconds in the tunnel are ten seconds on the track', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one browser is enough for the clock')
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await open(page, 'test=live')
  await toRide(page)
  const spent = await page.evaluate(async () => {
    const r = window.__game.flow.ride!
    const [track, ride, wall] = [r.trackMs, r.timeMs, performance.now()]
    await new Promise((done) => setTimeout(done, 10_000))
    return { ride: r.timeMs - ride, track: r.trackMs - track, wall: performance.now() - wall }
  })
  expect(Math.abs(spent.ride - spent.wall)).toBeLessThan(300)
  expect(spent.track).toBeLessThanOrEqual(spent.ride)
  expect(errors).toEqual([])
})
