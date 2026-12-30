import { expect, test, type Page } from '@playwright/test'
import { SCENE_MS } from '../src/flow'
import { CLIMB } from '../src/sim/climb'
import { UI } from '../src/text'
import { advance, hold, key, open, root } from './helpers'

const tap = async (page: Page, k: string) => { await hold(page, k); await page.mouse.up() }
const rope = (page: Page) => page.evaluate(() => window.__game.flow.climb!.rope)

async function toClimb(page: Page): Promise<void> {
  await page.locator('#delay').selectOption('cable')
  await page.locator('#call').click()
  await advance(page, 2510)
  await tap(page, '3')
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'CLIMBING')
}

test('the menu shows all three games, apart from each other and from the words', async ({ page }) => {
  await open(page)
  await page.locator('#call').click()
  await advance(page, 2510)
  await page.waitForTimeout(700)
  const boxes = await Promise.all(['#menu [data-sign="1"]', '#menu [data-sign="2"]', '#menu [data-sign="3"]', '#bubble'].map(async (s) => (await page.locator(s).boundingBox())!))
  boxes.slice(1).forEach((b, i) => expect(b.y).toBeGreaterThanOrEqual(boxes[i].y + boxes[i].height - 1))
  for (const b of boxes.slice(0, 3)) expect(b.height).toBeGreaterThanOrEqual(43.5)
  await page.locator('#menu [data-sign="3"]').click()
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'CLIMBING')
})

test('from rope to rope by key and by swipe, up to the aerial, with a record of its own', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await open(page)
  await toClimb(page)
  await page.evaluate(() => { window.__game.flow.climb!.rows.length = 0 })
  await tap(page, '4')
  await advance(page, 50)
  expect(await rope(page)).toBe(0)
  const tv = (await page.locator('#tv').boundingBox())!
  for (let i = 0; i < 2; i++) {
    await page.mouse.move(tv.x + 100, tv.y + 120)
    await page.mouse.down()
    await page.mouse.move(tv.x + 170, tv.y + 120, { steps: 4 })
    await page.mouse.up()
    await advance(page, 400)
  }
  expect(await rope(page)).toBe(2)
  await advance(page, CLIMB.topMs)
  await expect(root(page)).toHaveAttribute('data-scene', 'GOAL')
  await advance(page, SCENE_MS.GOAL)
  await expect(page.locator('#result')).toContainText(`${UI.score}: ${CLIMB.finish + 3 * CLIMB.perLife}`)
  await expect(page.locator('#result')).toContainText(UI.newBest)
  await open(page)
  expect(await page.evaluate(() => window.__game.flow.save.bestClimb.cable)).toBe(CLIMB.finish + 3 * CLIMB.perLife)
  expect(errors).toEqual([])
})

test('every animal has its film, and the last lamp ends at the window', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await open(page)
  await toClimb(page)
  const seen = await page.evaluate(async () => {
    const g = window.__game
    const c = g.flow.climb!
    const met: string[] = []
    c.rows.splice(0, 99, ...(['monkey', 'fruit', 'snake'] as const).map((kind, i) => ({ at: 800 + i * 900, lead: 2600, blocks: [{ rope: 1 as const, kind }], gem: null, practice: false })))
    for (let i = 0; i < 100 && g.flow.scene === 'CLIMBING'; i++) {
      g.advance(200)
      if (c.status === 'hit' && met.at(-1) !== c.met) met.push(c.met)
      await new Promise(requestAnimationFrame)
    }
    return met
  })
  expect(seen).toEqual(['monkey', 'fruit', 'snake'])
  await expect(root(page)).toHaveAttribute('data-scene', 'KNOCK_SCREEN')
  expect(errors).toEqual([])
})

test('the practice animals light up the keys that lead away', async ({ page }) => {
  await open(page)
  await toClimb(page)
  await advance(page, 1700)
  await expect(key(page, '4')).toHaveClass(/hinted/)
  await expect(key(page, '6')).toHaveClass(/hinted/)
  await tap(page, '4')
  await advance(page, 50)
  await expect(key(page, '4')).not.toHaveClass(/hinted/)
})
