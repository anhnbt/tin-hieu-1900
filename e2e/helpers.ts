import { expect, type Page } from '@playwright/test'
import type { Flow } from '../src/flow'
import { REST_MS } from '../src/input'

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
export const root = (page: Page) => page.locator('#app')

export async function toRide(page: Page): Promise<void> {
  await page.locator('#play').click()
  await advance(page, 10)
  await page.keyboard.press('1')
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 1500 && g.flow.scene !== 'RIDING'; i++) g.advance(10) })
  await expect(root(page)).toHaveAttribute('data-scene', 'RIDING')
}

/** Down and away in one go: a busy computer must not turn it into a resting finger. */
export async function swipe(page: Page, x: number, y: number, dx: number, dy: number): Promise<void> {
  await page.mouse.move(x, y)
  await Promise.all([page.mouse.down(), page.mouse.move(x + dx, y + dy)])
}

/** What a player does on the picture for a phone key: a finger resting on one half, or a swipe that stays down. */
export async function hold(page: Page, k: '2' | '4' | '6' | '8'): Promise<void> {
  const box = (await page.locator('#tv').boundingBox())!
  const [x, y] = [box.x + box.width * ({ '4': 0.2, '6': 0.8 }[k as string] ?? 0.5), box.y + box.height * 0.75]
  await page.mouse.move(x, y)
  if (k === '8' || k === '2') return swipe(page, x, y, 0, k === '8' ? 40 : -40)
  await page.mouse.down()
  await page.waitForTimeout(REST_MS + 40)
}
export const tap = async (page: Page, k: '2' | '4' | '6' | '8') => { await hold(page, k); await page.mouse.up() }
export const sign = (page: Page, k: string) => page.locator(`[data-sign="${k}"]:visible`)
