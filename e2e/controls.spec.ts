import { expect, test } from '@playwright/test'
import { UI } from '../src/text'
import { advance, hold, open, pose, root, swipe, tap, toRide } from './helpers'

const SIZES = [[390, 664], [360, 640], [430, 932], [1280, 800], [844, 390]] as const

test.describe('layout', () => {
  for (const [width, height] of SIZES) {
    test(`fits ${width}×${height} without scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await open(page)
      const over = await page.evaluate(() => {
        const e = document.scrollingElement!
        return [e.scrollHeight - innerHeight, e.scrollWidth - innerWidth]
      })
      expect(Math.max(...over)).toBeLessThanOrEqual(0)
      for (const box of [page.locator('#tv'), page.locator('#delay'), page.locator('#play'), page.locator('#mute'), page.locator('#press-once')]) {
        const b = (await box.boundingBox())!
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.y).toBeGreaterThanOrEqual(0)
        expect(b.x + b.width).toBeLessThanOrEqual(width)
        expect(b.y + b.height).toBeLessThanOrEqual(height)
      }
      const tv = (await page.locator('#tv canvas').boundingBox())!
      expect(tv.width / tv.height).toBeCloseTo(4 / 3, 1)
      // Nothing takes room from the picture any more: it fills the page one way or the other.
      expect(Math.max(tv.width / width, tv.height / height)).toBeGreaterThan(0.8)
    })
  }
})

test('the button opens the menu and leaves the screen', async ({ page }) => {
  await open(page)
  await expect(page.locator('#play')).toHaveText(UI.play)
  await page.locator('#play').click()
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
  await expect(page.locator('#play')).toBeHidden()
  await expect(page.locator('#delay')).toBeDisabled()
})

test('a touch on the tv starts too, and chooses nothing yet', async ({ page }) => {
  await open(page)
  const box = (await page.locator('#tv').boundingBox())!
  // Right where the first sign of the menu is about to be.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.15)
  await page.waitForTimeout(350)
  await advance(page, 10)
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
})

test('Enter starts, and plays the same game again', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Enter')
  await expect(root(page)).toHaveAttribute('data-scene', 'MENU')
  await page.keyboard.press('3')
  await page.evaluate(() => { const g = window.__game; while (g.flow.scene !== 'RESULT') g.advance(10) })
  await page.keyboard.press('Enter')
  await expect(root(page)).toHaveAttribute('data-scene', 'RESULT')
  await advance(page, 600)
  await page.keyboard.press('Enter')
  await expect(root(page)).toHaveAttribute('data-scene', 'CLIMBING')
})

for (const [width, height] of SIZES) {
  test(`the first win offers the old line, all of it readable at ${width}×${height}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height })
    await open(page)
    await expect(page.locator('#delay')).toHaveValue('cable')
    await page.locator('#play').click()
    await page.keyboard.press('3')
    await page.evaluate(() => {
      const g = window.__game
      g.advance(10)
      g.flow.climb!.status = 'finished'
      while (g.flow.scene !== 'RESULT') g.advance(10)
      g.advance(1500)
    })
    await page.screenshot({ path: `test-results/scenes/${test.info().project.name}-invite-${width}.png` })
    const screen = (await page.locator('#screen').boundingBox())!
    const boxes = await Promise.all(['#bubble', '#result', '#invite', '#play', '#others'].map(async (s) => (await page.locator(s).boundingBox())!))
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(screen.x)
      expect(b.x + b.width).toBeLessThanOrEqual(screen.x + screen.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(screen.y + screen.height)
    }
    const [bubble, result, invite] = boxes
    expect(result.y).toBeGreaterThanOrEqual(bubble.y + bubble.height - 1)
    expect(invite.y).toBeGreaterThanOrEqual(result.y + result.height - 1)
    await page.locator('#invite').click()
    await expect(root(page)).toHaveAttribute('data-scene', 'CLIMBING')
    await expect(page.locator('#delay')).toHaveValue('phone')
  })
}

test.describe('in the tunnel', () => {
  test.beforeEach(async ({ page }) => {
    await open(page)
    await page.locator('#delay').selectOption('phone')
    await toRide(page)
  })

  test('a finger resting on the left half leans left after the line delay and lets go on release', async ({ page }) => {
    await hold(page, '4')
    await advance(page, 390)
    expect(await pose(page)).toBe('sit')
    await advance(page, 20)
    expect(await pose(page)).toBe('left')
    await advance(page, 800)
    expect(await pose(page)).toBe('left')
    await page.mouse.up()
    await advance(page, 420)
    expect(await pose(page)).toBe('sit')
  })

  test('sliding off the tv still lets go', async ({ page }) => {
    await hold(page, '8')
    await advance(page, 1100)
    expect(await pose(page)).toBe('duck')
    await page.mouse.move(2, 2)
    await page.mouse.up()
    await advance(page, 420)
    expect(await pose(page)).toBe('sit')
  })

  test('there is no keypad, and below the tv is as good as on it', async ({ page }) => {
    await expect(page.locator('#keypad')).toHaveCount(0)
    await page.mouse.click(8, page.viewportSize()!.height - 8)
    await advance(page, 420)
    expect(await pose(page)).toBe('left')
  })

  test('a swipe lasts as long as the finger stays', async ({ page }) => {
    await hold(page, '8')
    await advance(page, 1500)
    expect(await pose(page)).toBe('duck')
    await page.mouse.up()
    await advance(page, 420)
    expect(await pose(page)).toBe('sit')
  })

  test('a swipe that starts slowly still ducks', async ({ page }) => {
    await page.evaluate(() => {
      const send = (type: string, dy: number) => document.querySelector('canvas')!.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', button: 0, clientX: 200, clientY: 200 + dy }))
      send('pointerdown', 0)
      return new Promise<void>((done) => setTimeout(() => { send('pointermove', 40); done() }, 150))
    })
    await advance(page, 1100)
    expect(await pose(page)).toBe('duck')
  })

  test('key 5 beeps but does nothing', async ({ page }) => {
    await page.keyboard.press('5')
    await advance(page, 500)
    expect(await pose(page)).toBe('sit')
  })

  test('a held computer key counts once', async ({ page }) => {
    for (let i = 0; i < 5; i++) await page.keyboard.down('ArrowLeft')
    expect(await page.evaluate(() => window.__game.flow.inputs)).toEqual([{ type: 'down', action: 'left' }])
    await advance(page, 420)
    expect(await pose(page)).toBe('left')
  })

  test('computer digits work like phone keys', async ({ page }) => {
    await page.keyboard.down('8')
    await advance(page, 420)
    expect(await pose(page)).toBe('duck')
  })

  test('losing the window lets go of held keys', async ({ page }) => {
    await page.keyboard.down('ArrowRight')
    await advance(page, 1100)
    expect(await pose(page)).toBe('right')
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await advance(page, 420)
    expect(await pose(page)).toBe('sit')
  })

  for (const [name, dx, dy, expected] of [
    ['left', -60, 5, 'left'], ['right', 60, -5, 'right'], ['down', 4, 60, 'duck'], ['up', 0, -60, 'sit'],
  ] as const) {
    test(`swiping ${name} on the tv gives ${expected}`, async ({ page }) => {
      const tv = (await page.locator('#tv').boundingBox())!
      const [x, y] = [tv.x + tv.width / 2, tv.y + tv.height / 2]
      await swipe(page, x, y, dx, dy)
      await page.mouse.up()
      await advance(page, 450)
      expect(await pose(page)).toBe(expected)
    })
  }

  for (const [k, expected] of [['4', 'left'], ['6', 'right']] as const) {
    test(`a tap on the ${expected} half gives ${expected}`, async ({ page }) => {
      await tap(page, k)
      await advance(page, 450)
      expect(await pose(page)).toBe(expected)
    })
  }

  test('hiding the page pauses, any key goes on', async ({ page }) => {
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await advance(page, 1000)
    await expect(root(page)).toHaveAttribute('data-paused', 'true')
    await expect(page.locator('#notice')).toHaveText(UI.paused)
    await page.keyboard.press('5')
    await advance(page, 10)
    await expect(root(page)).toHaveAttribute('data-paused', 'false')
  })
})

test('settings are remembered', async ({ page }) => {
  await open(page)
  await page.locator('#delay').selectOption('busy')
  await page.locator('#mute').click()
  await page.locator('#press-once').click()
  await open(page)
  await expect(page.locator('#delay')).toHaveValue('busy')
  await expect(page.locator('#mute')).toHaveAttribute('aria-label', UI.unmute)
  await expect(page.locator('#press-once')).toHaveAttribute('aria-pressed', 'true')
  await toRide(page)
  expect(await page.evaluate(() => window.__game.flow.ride!.opts)).toEqual({ seed: 1, delayMs: 750, pressOnce: true })
})

test('choosing a line with the arrow keys does not steer the cart', async ({ page }) => {
  await open(page)
  await page.locator('#delay').focus()
  await page.keyboard.press('ArrowDown')
  expect(await page.evaluate(() => window.__game.flow.scene)).toBe('IDLE')
  await expect(page.locator('#delay')).toBeFocused()
})

test('two drifting thumbs neither zoom the page nor let go', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'needs the Chrome touch protocol')
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 }, baseURL: 'http://127.0.0.1:5281' })
  const page = await context.newPage()
  await open(page)
  await toRide(page)
  const [a, b] = [{ x: 100, y: 560 }, { x: 290, y: 560 }]
  const cdp = await context.newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove', dx: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x: a.x - dx, y: a.y, id: 1 }, { x: b.x + dx, y: b.y, id: 2 }] })
  await touch('touchStart', 0)
  await page.waitForTimeout(130)
  for (let dx = 5; dx <= 40; dx += 5) await touch('touchMove', dx)
  await advance(page, 1500)
  expect(await pose(page)).toBe('right')
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1)
  await context.close()
})

test.describe('paused', () => {
  test.beforeEach(async ({ page }) => {
    await open(page)
    await toRide(page)
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(root(page)).toHaveAttribute('data-paused', 'true')
  })
  const paused = (page: import('@playwright/test').Page) => page.evaluate(() => window.__game.flow.paused)

  for (const k of ['Space', 'Enter', 'a', 'ArrowUp']) {
    test(`${k} goes on`, async ({ page }) => {
      await page.keyboard.press(k)
      expect(await paused(page)).toBe(false)
    })
  }

  test('Tab and Shift do not', async ({ page }) => {
    await page.keyboard.press('Shift')
    await page.keyboard.press('Tab')
    expect(await paused(page)).toBe(true)
  })

  test('touching the tv goes on', async ({ page }) => {
    await page.locator('#notice').click()
    expect(await paused(page)).toBe(false)
  })

  test('Space goes on even after a click on a setting', async ({ page }) => {
    await page.locator('#mute').click()
    await page.keyboard.press('Space')
    expect(await paused(page)).toBe(false)
    expect(await page.evaluate(() => window.__game.flow.save.muted)).toBe(true)
  })
})
