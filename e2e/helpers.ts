import { expect, type Page } from '@playwright/test'
import type { Flow } from '../src/flow'

export interface GameHandle { flow: Flow; advance(ms: number): void }
declare global {
  interface Window { __game: GameHandle }
}

/** Opens the game with a fixed track and a clock that moves only by `advance`. */
export async function open(page: Page, query = 'test'): Promise<void> {
  await page.goto(`/?${query}`)
  await page.waitForFunction(() => '__game' in window)
}
export const advance = (page: Page, ms: number) => page.evaluate((n) => window.__game.advance(n), ms)
export const pose = (page: Page) => page.evaluate(() => window.__game.flow.ride?.pose)
export const key = (page: Page, k: string) => page.locator(`[data-key="${k}"]`)
export const root = (page: Page) => page.locator('#app')

export async function toRide(page: Page): Promise<void> {
  await page.locator('#call').click()
  await advance(page, 2510)
  await page.keyboard.press('1')
  await advance(page, 7010)
  await expect(root(page)).toHaveAttribute('data-scene', 'RIDING')
}

/** Holds a phone key down with the mouse or finger. */
export async function hold(page: Page, k: string): Promise<void> {
  const box = (await key(page, k).boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
}
