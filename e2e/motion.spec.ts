import { expect, test, type Page } from '@playwright/test'
import { advance, hold, open, pose, root, toRide } from './helpers'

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

test('a press shows on the tv at once, and until the line has delivered it', async ({ page }) => {
  await open(page)
  await page.locator('#delay').selectOption('phone')
  await toRide(page)
  await advance(page, 700)
  await changed(page)
  await hold(page, '4')
  await advance(page, 10)
  await expect(page.locator('#sent')).toBeVisible()
  await expect(page.locator('#sent')).toHaveAttribute('data-way', 'left')
  await expect(page.locator('#tx')).toHaveClass(/busy/)
  expect(await pose(page)).toBe('sit')
  expect(await changed(page)).toBe(true)
  await advance(page, 400)
  expect(await pose(page)).toBe('left')
  await expect(page.locator('#sent')).toBeHidden()
  await expect(page.locator('#tx')).not.toHaveClass(/busy/)
})

test('the button acts before the clock moves', async ({ page }) => {
  await open(page)
  await page.locator('#play').click()
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
  await expect(page.locator('#play')).toBeHidden()
})

test('the tv is on the page before the pictures are ready', async ({ page }) => {
  await page.addInitScript(() => { HTMLImageElement.prototype.decode = () => new Promise(() => {}) })
  await page.goto('/?test')
  await expect(page.locator('#tv')).toBeVisible()
  await page.locator('#play').click()
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
})

/** Goes through the whole show and calls `look` in every scene, with a way to let time pass. */
async function tour(page: Page, look: (scene: string) => Promise<void>): Promise<void> {
  // Left alone, Chrome moves a canvas that is read often from the graphics card to memory at some moment,
  // and edges then fall a little differently. Pictures can only be compared if it is there from the start.
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, id: string, o?: object) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, o?: object) {
      return real.call(this, id, { ...o, willReadFrequently: true })
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await open(page)
  await look('IDLE')
  await page.locator('#play').click()
  for (const [scene, ms] of [['MENU', 2500], ['ON_AIR', 600], ['MAP', 2600]] as const) {
    if (scene === 'ON_AIR') await page.keyboard.press('1')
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
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 1000 && g.flow.scene !== 'RESULT'; i++) g.advance(10) })
  await expect(root(page)).toHaveAttribute('data-scene', 'RESULT')
  await look('RESULT')
  // And the other way through the menu.
  await page.locator('#others').click()
  await page.keyboard.press('2')
  await advance(page, 1200)
  await expect(root(page)).toHaveAttribute('data-scene', 'RUNNING')
  await look('RUNNING')
  await page.evaluate(() => {
    const g = window.__game
    g.flow.run!.legs[0].length = 0
    while (g.flow.run!.status !== 'junction') g.advance(10)
    g.advance(1000)
  })
  await look('junction')
  await page.keyboard.press('0')
  await advance(page, 700)
  await look('map')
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
