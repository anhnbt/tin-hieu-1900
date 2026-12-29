import { expect, test, type Page } from '@playwright/test'
import { advance, hold, key, open, pose, root, toRide } from './helpers'

/** Has the picture changed since the last look? One step of colour is Chrome moving the canvas off the graphics chip. */
const changed = (page: Page) => page.evaluate(async () => {
  for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r))
  const keep = window as unknown as { __seen?: Uint8ClampedArray }
  const now = document.querySelector('canvas')!.getContext('2d')!.getImageData(0, 0, 320, 240).data
  const before = keep.__seen
  keep.__seen = now
  return !before || now.some((v, i) => Math.abs(v - before[i]) > 2)
})
const running = (page: Page) => page.evaluate(() => document.getAnimations().length)

test('a press shows on the key at once, and until the line has delivered it', async ({ page }) => {
  await open(page)
  await toRide(page)
  await advance(page, 700)
  await changed(page)
  await hold(page, '4')
  await advance(page, 10)
  await expect(key(page, '4')).toHaveClass(/sending/)
  await expect(page.locator('#tx')).toHaveClass(/busy/)
  expect(await pose(page)).toBe('sit')
  expect(await changed(page)).toBe(true)
  await advance(page, 400)
  expect(await pose(page)).toBe('left')
  await expect(key(page, '4')).not.toHaveClass(/sending/)
  await expect(page.locator('#tx')).not.toHaveClass(/busy/)
})

test('the call button acts before the clock moves', async ({ page }) => {
  await open(page)
  await page.locator('#call').click()
  await expect(root(page)).toHaveAttribute('data-scene', 'DIALING')
  await expect(page.locator('#call')).toBeHidden()
})

test('the phone is on the page before the pictures are ready', async ({ page }) => {
  await page.addInitScript(() => { HTMLImageElement.prototype.decode = () => new Promise(() => {}) })
  await page.goto('/?test')
  await expect(key(page, '#')).toBeVisible()
  await page.locator('#call').click()
  await expect(root(page)).toHaveAttribute('data-scene', 'DIALING')
})

/** Goes through the whole show and calls `look` in every scene, with a way to let time pass. */
async function tour(page: Page, look: (scene: string) => Promise<void>): Promise<void> {
  await open(page)
  await look('IDLE')
  await page.locator('#call').click()
  for (const [scene, ms] of [['DIALING', 600], ['ON_AIR', 2500], ['MAP', 2000]] as const) {
    await advance(page, ms)
    await expect(root(page)).toHaveAttribute('data-scene', scene)
    await look(scene)
  }
  await page.evaluate(() => {
    const g = window.__game
    while (g.flow.scene !== 'KNOCK_SCREEN') g.advance(10)
    g.advance(1200)
  })
  await look('KNOCK_SCREEN')
  await advance(page, 4400)
  await expect(root(page)).toHaveAttribute('data-scene', 'RESULT')
  await look('RESULT')
}

test('no picture ever stands still', async ({ page }) => {
  const still: string[] = []
  await tour(page, async (scene) => {
    await changed(page)
    await page.waitForTimeout(100)
    await advance(page, 170)
    if (!(await changed(page))) still.push(scene)
  })
  expect(still).toEqual([])
})

test('a player who asked for calm gets it on every screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const moving: string[] = []
  await tour(page, async (scene) => {
    if (await running(page)) moving.push(`${scene}: page`)
    await changed(page)
    await page.waitForTimeout(100)
    if (await changed(page)) moving.push(`${scene}: picture`)
  })
  expect(moving).toEqual([])
})
