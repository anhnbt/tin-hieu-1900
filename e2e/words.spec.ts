import { expect, test } from '@playwright/test'
import { LINES } from '../src/text'
import { advance, open, toRide } from './helpers'

const IN_THE_TUNNEL = ['enter', 'hitSide', 'hitTop', 'practice', 'gold', 'forkSeen', 'forkRight', 'fallHang', 'fall', 'lastLife', 'chat', 'proud', 'again', 'key1', 'key2', 'key3', 'key5', 'key7', 'key9', 'key0', 'keyStar', 'keyHash'] as const

for (const width of [360, 430]) {
  test(`every line fits the tv at ${width} px`, async ({ page }) => {
    // Measured at rest, not half way through its entrance.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 740 })
    await open(page)
    const bad = await page.evaluate(([all, tunnel]) => {
      const screen = document.querySelector('#screen')!.getBoundingClientRect()
      const bubble = document.querySelector<HTMLElement>('#bubble')!
      bubble.hidden = false
      const wrong: string[] = []
      const check = (scene: string, text: string, lowest: number) => {
        bubble.dataset.scene = scene
        bubble.textContent = text
        const b = bubble.getBoundingClientRect()
        const cut = bubble.scrollWidth > bubble.clientWidth + 1
        if (cut || b.left < screen.left || b.right > screen.right || b.bottom > screen.top + screen.height * lowest) wrong.push(`${scene}: ${text}`)
      }
      for (const text of all) check('MAP', text, 1)
      for (const text of tunnel) check('RIDING', text, 60 / 240)
      return wrong
    }, [Object.values(LINES).flat(), IN_THE_TUNNEL.flatMap((k) => LINES[k])] as const)
    expect(bad).toEqual([])
  })
}

test('the hint leaves the middle of the tunnel free', async ({ page }) => {
  await open(page)
  await toRide(page)
  await advance(page, 1900)
  const hint = (await page.locator('#hint-right').boundingBox())!
  const screen = (await page.locator('#screen').boundingBox())!
  expect(hint.x).toBeGreaterThan(screen.x + screen.width * 0.6)
})
