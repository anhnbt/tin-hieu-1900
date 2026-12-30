import { expect, test, type Page } from '@playwright/test'
import { HOW, UI } from '../src/text'
import { advance, open, root, toRide } from './helpers'

const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const seen: string[] = []
  errors.set(page, seen)
  page.on('pageerror', (e) => seen.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') seen.push(m.text()) })
  await open(page)
})
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([])
})

/** Photographs the page once the picture is drawn, and checks that there is a picture. */
async function shot(page: Page, name: string): Promise<void> {
  const colours = await page.evaluate(async () => {
    for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r))
    const canvas = document.querySelector('canvas')!
    const d = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    const seen = new Set<number>()
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])
    return seen.size
  })
  if (name !== 'result') expect(colours).toBeGreaterThan(1)
  await page.screenshot({ path: `test-results/scenes/${test.info().project.name}-${name}.png` })
}

/** Rides on, never dying, until the track clock shows `ms`. */
const rideTo = (page: Page, ms: number) =>
  page.evaluate((t) => {
    const g = window.__game
    for (let i = 0; i < 20000 && g.flow.ride!.trackMs < t; i++) {
      g.flow.ride!.lives = 3
      g.advance(10)
    }
  }, ms)

test('the way in', async ({ page }) => {
  await shot(page, 'idle')
  await page.locator('#play').click()
  await advance(page, 400)
  await shot(page, 'awake')
  await advance(page, 2300)
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
  await shot(page, 'menu')
  await page.keyboard.press('1')
  await advance(page, 700)
  await shot(page, 'on-air')
  await advance(page, 2400)
  await expect(root(page)).toHaveAttribute('data-scene', 'MAP')
  await expect(page.locator('#way .number')).toHaveText(['1', '2', '3', '4'])
  await expect(page.locator('#way .start')).toHaveText(UI.start)
  await shot(page, 'map')
})

test('practice shows the key to press', async ({ page }) => {
  await toRide(page)
  const at = await page.evaluate(() => window.__game.flow.ride!.track.items[0].at)
  await rideTo(page, at - 700)
  await expect(page.locator('#hint-right')).toHaveText(HOW[test.info().project.name === 'iphone' ? 'touch' : 'keys'].right)
  await expect(page.locator('#hint-left')).toBeHidden()
  await shot(page, 'hint')
})

test('every kind of thing in the tunnel, far and near', async ({ page }) => {
  await toRide(page)
  const stops = await page.evaluate(() => {
    const { items } = window.__game.flow.ride!.track
    return ['left', 'right', 'top', 'goldLeft', 'goldRight']
      .map((kind) => items.find((i) => i.kind === kind && !i.practice)!)
      .map(({ kind, at, lead }) => ({ kind, at, lead }))
      .sort((a, b) => a.at - b.at)
  })
  for (const { kind, at, lead } of stops) {
    await rideTo(page, at - lead * 0.6)
    await shot(page, `${kind}-far`)
    await rideTo(page, at - lead * 0.12)
    await shot(page, `${kind}-near`)
  }
})

test('a fork, and the fall behind the wrong way', async ({ page }) => {
  await toRide(page)
  const at = await page.evaluate(() => window.__game.flow.ride!.track.forks[0].at)
  await rideTo(page, at - 700)
  await expect(page.locator('#fork')).toHaveText(`${UI.fork} 1/4`)
  await shot(page, 'fork')
  await page.evaluate(() => {
    const { flow } = window.__game
    const r = flow.ride!
    r.switchDir = r.track.forks[0].correct === 'left' ? 'right' : 'left'
  })
  await rideTo(page, at - 10)
  await advance(page, 700)
  expect(await page.evaluate(() => window.__game.flow.ride!.status)).toBe('falling')
  await shot(page, 'fall')
})

test('the treasure', async ({ page }) => {
  await toRide(page)
  await page.evaluate(() => {
    const g = window.__game
    for (let i = 0; i < 12000 && g.flow.scene === 'RIDING'; i++) {
      g.flow.ride!.lives = 3
      g.advance(10)
    }
    g.advance(800)
  })
  await expect(root(page)).toHaveAttribute('data-scene', 'TREASURE')
  await shot(page, 'treasure')
})

test('doing nothing ends at the score, and playing again opens a new map, another game the menu', async ({ page }) => {
  await toRide(page)
  await page.evaluate(() => {
    const g = window.__game
    for (let i = 0; i < 12000 && g.flow.scene === 'RIDING'; i++) g.advance(10)
    g.advance(200)
  })
  await expect(root(page)).toHaveAttribute('data-scene', 'KNOCK_SCREEN')
  await shot(page, 'knock')
  await advance(page, 600)
  await shot(page, 'knock-cracks')
  await advance(page, 330)
  await shot(page, 'knock-smash')
  await advance(page, 370)
  await shot(page, 'knock-talk')
  await advance(page, 2900)
  await shot(page, 'knock-tongue')
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 500 && g.flow.scene !== 'RESULT'; i++) g.advance(10) })
  await expect(root(page)).toHaveAttribute('data-scene', 'RESULT')
  await expect(page.locator('#result')).toContainText(UI.score)
  await expect(page.locator('#play')).toHaveText(UI.again)
  await shot(page, 'result')
  await page.locator('#play').click()
  await expect(root(page)).toHaveAttribute('data-scene', 'MAP')
  await page.evaluate(() => { const g = window.__game; while (g.flow.scene !== 'RESULT') g.advance(10) })
  await page.locator('#others').click()
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
})
