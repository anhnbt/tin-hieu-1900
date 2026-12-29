import { expect, test } from 'vitest'
import { hintKey } from '../src/render/hint'
import { call, createFlow, press, stepFlow } from '../src/flow'
import { DEFAULT_SAVE } from '../src/storage'

function hintsSeen(delay: 'cable' | 'busy', learned: 'top'[] = []) {
  const f = createFlow({ ...DEFAULT_SAVE(), delay, learned }, () => 1)
  call(f)
  while (f.scene !== 'RIDING') {
    if (f.sceneMs >= 500) press(f, null)
    stepFlow(f)
  }
  const seen: [string, number, number][] = []
  while (f.ride!.trackMs < 6500) {
    stepFlow(f)
    const k = hintKey(f)
    const last = seen.at(-1)
    if (!k) continue
    if (last?.[0] === k) last[2] = f.ride!.trackMs
    else seen.push([k, f.ride!.trackMs, f.ride!.trackMs])
  }
  return { seen, items: f.ride!.track.items }
}

test.each([['cable', 0], ['busy', 750]] as const)('shows 6, 4, 8 in time for the %s line', (delay, ms) => {
  const { seen, items } = hintsSeen(delay)
  expect(seen).toEqual(['6', '4', '8'].map((k, i) => [k, items[i].at - ms - 900, items[i].at - ms - 10]))
})

test('is silent about what the player already knows', () => {
  expect(hintsSeen('cable', ['top']).seen.map(([k]) => k)).toEqual(['6', '4'])
})
