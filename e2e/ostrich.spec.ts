import { expect, test, type Page } from '@playwright/test'
import { SCENE_MS } from '../src/flow'
import { UI } from '../src/text'
import { advance, hold, key, open, root } from './helpers'

const KEY = { left: '4', up: '2', right: '6' } as const
const run = (page: Page) => page.evaluate(() => {
  const { status, leg, lane, lives, stamina, score, maze } = window.__game.flow.run!
  return { status, leg, lane, lives, stamina, score, junction: maze.junctions[leg] }
})
const until = (page: Page, status: string) => page.evaluate((s) => {
  const g = window.__game
  for (let i = 0; i < 3000 && g.flow.run!.status !== s; i++) g.advance(10)
}, status)
const tap = async (page: Page, k: string) => { await hold(page, k); await page.mouse.up() }

async function toRun(page: Page, bare = true): Promise<void> {
  await page.locator('#delay').selectOption('cable')
  await page.locator('#call').click()
  await advance(page, 2510)
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
  await tap(page, '2')
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'RUNNING')
  if (bare) await until(page, 'running')
  if (bare) await page.evaluate(() => window.__game.flow.run!.legs.forEach((l) => { l.length = 0 }))
}

test('the whole way to the juice stand on the real keys, and its own record', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await open(page)
  await toRun(page)
  for (let leg = 0; leg < 5; leg++) {
    await until(page, 'junction')
    await advance(page, 600)
    const { junction } = await run(page)
    for (const [d, k] of Object.entries(KEY)) {
      const there = (junction.exits as string[]).includes(d)
      await expect(page.locator(`#exits [data-sign="${k}"]`)).toBeVisible({ visible: there })
      await expect(key(page, k)).toHaveClass(there ? /hinted/ : /^(?!.*hinted)/)
    }
    await tap(page, KEY[junction.correct])
    await until(page, 'running')
  }
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 1000 && g.flow.scene === 'RUNNING'; i++) g.advance(10) })
  await expect(root(page)).toHaveAttribute('data-scene', 'GOAL')
  const { lives, score } = await run(page)
  expect(lives).toBe(3)
  await advance(page, SCENE_MS.GOAL + 10)
  await expect(page.locator('#result')).toContainText(`${UI.score}: ${score}`)
  await expect(page.locator('#result')).toContainText(UI.newBest)
  await open(page)
  expect(await page.evaluate(() => [window.__game.flow.save.bestRun.cable, window.__game.flow.save.best.cable])).toEqual([score, 0])
  expect(errors).toEqual([])
})

test('lanes change by key and by swipe', async ({ page }) => {
  await open(page)
  await toRun(page)
  await tap(page, '4')
  await advance(page, 50)
  expect((await run(page)).lane).toBe(-1)
  const tv = (await page.locator('#tv').boundingBox())!
  await page.mouse.move(tv.x + 100, tv.y + 120)
  await page.mouse.down()
  await page.mouse.move(tv.x + 170, tv.y + 120, { steps: 4 })
  await page.mouse.up()
  await advance(page, 50)
  expect((await run(page)).lane).toBe(1)
})

test('the signs on the picture can be touched, are large enough, and stay apart', async ({ page }) => {
  await open(page)
  await toRun(page)
  await until(page, 'junction')
  await page.evaluate(() => { window.__game.flow.run!.maze.junctions[0].exits = ['left', 'up', 'right'] })
  await advance(page, 700)
  await page.waitForTimeout(450)
  const screen = (await page.locator('#screen').boundingBox())!
  const boxes = await Promise.all(['4', '2', '6', '0'].map(async (k) => (await page.locator(`#exits [data-sign="${k}"]`).boundingBox())!))
  const bubble = (await page.locator('#bubble').boundingBox())!
  for (const b of boxes) {
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(43.5)
    expect(b.x).toBeGreaterThanOrEqual(screen.x)
    expect(b.x + b.width).toBeLessThanOrEqual(screen.x + screen.width)
    expect(b.y + b.height).toBeLessThanOrEqual(screen.y + screen.height)
  }
  const all = [...boxes, bubble]
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1
    expect(apart).toBe(true)
  }))
  await page.locator('#exits [data-sign="0"]').click()
  await advance(page, 20)
  expect((await run(page)).status).toBe('map')
  await expect(page.locator('#exits')).toBeHidden()
  await advance(page, 3010)
  await expect(page.locator('#exits')).toBeVisible()
})

test('leaving the page stops him, and any key goes on', async ({ page }) => {
  await open(page)
  await toRun(page)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(root(page)).toHaveAttribute('data-paused', 'true')
  await page.keyboard.press('4')
  await advance(page, 300)
  await expect(root(page)).toHaveAttribute('data-paused', 'false')
  expect((await run(page)).lane).toBe(1)
})

test('nothing breaks for players who asked for calm', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await toRun(page, false)
  for (let i = 0; i < 40; i++) {
    await advance(page, 3000)
    await page.evaluate(() => new Promise(requestAnimationFrame))
  }
  await expect(root(page)).toHaveAttribute('data-scene', 'RESULT')
  expect(errors).toEqual([])
})
