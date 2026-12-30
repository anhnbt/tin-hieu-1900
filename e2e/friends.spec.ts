import { expect, test } from '@playwright/test'
import { UI } from '../src/text'
import { advance, root } from './helpers'

test('the page for friends: one call, no menu, one junction, a score, and again', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/thu-da-dieu.html?test')
  await page.waitForFunction(() => '__game' in window)
  await page.locator('#delay').selectOption('cable')
  await page.locator('#play').click()
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'RUNNING')
  // Every joke of the opening passes by while a careful player dodges.
  await page.evaluate(async () => {
    const g = window.__game
    const r = g.flow.run!
    for (let i = 0; i < 3000 && r.status !== 'junction'; i++) {
      const row = r.legs[0][r.nextRow]
      if (row?.block === r.lane && row.at - r.legMs < 600) r.lane = -r.lane as 1 | -1
      g.advance(10)
      if (i % 40 === 0) await new Promise(requestAnimationFrame)
    }
    g.advance(600)
  })
  const way = await page.evaluate(() => window.__game.flow.run!.maze.junctions[0].correct)
  await page.locator(`#exits [data-sign="${{ left: '4', up: '2', right: '6' }[way]}"]`).click()
  await advance(page, 1200)
  await expect(root(page)).toHaveAttribute('data-scene', 'GOAL')
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 1000 && g.flow.scene !== 'RESULT'; i++) g.advance(10) })
  await expect(root(page)).toHaveAttribute('data-scene', 'RESULT')
  await expect(page.locator('#result')).toContainText(UI.newBest)
  await expect(page.locator('#others')).toBeHidden()
  await page.locator('#play').click()
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'RUNNING')
  expect(errors).toEqual([])
})

test('every film plays to its end, in both versions', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/thu-da-dieu.html?test')
  await page.waitForFunction(() => '__game' in window)
  await page.locator('#play').click()
  await advance(page, 10)
  const ends = await page.evaluate(async () => {
    const g = window.__game
    const r = g.flow.run!
    const seen: string[] = []
    while (r.status === 'intro') g.advance(10)
    for (const kind of ['bamboo', 'hive', 'boar', 'camel'] as const) for (let k = 0; k < 2; k++) {
      r.lives = 3
      r.stamina = 100
      r.nextRow = 0
      r.legs[0].splice(0, 99, { at: r.legMs + 100, lead: 2000, block: r.lane, kind, gem: null, melon: null, practice: false })
      while (r.status === 'running') g.advance(10)
      seen.push(kind + r.ending)
      while (r.status === 'hit') { g.advance(250); await new Promise(requestAnimationFrame) }
    }
    return seen
  })
  expect(ends.sort()).toEqual(['bamboo0', 'bamboo1', 'boar0', 'boar1', 'camel0', 'camel1', 'hive0', 'hive1'])
  expect(errors).toEqual([])
})
