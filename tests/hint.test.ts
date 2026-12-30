import { describe, expect, test } from 'vitest'
import { hintKey } from '../src/render/hint'
import { begin, choose, createFlow, press, release, stepFlow } from '../src/flow'
import { DEFAULT_SAVE } from '../src/storage'

function hintsSeen(delay: 'cable' | 'busy', learned: 'top'[] = []) {
  const f = createFlow({ ...DEFAULT_SAVE(), delay, learned }, () => 1)
  begin(f)
  while (f.scene !== 'RIDING') {
    choose(f, 'cart')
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

describe('doing what the hint says works', () => {
  for (const delay of ['cable', 'phone', 'busy'] as const) {
    for (const pressOnce of [false, true]) {
      test.each([0, 100, 290, 600, 850])(`${delay}, press once ${pressOnce}: a tap %i ms after the hint`, (reaction) => {
        const f = createFlow({ ...DEFAULT_SAVE(), delay, pressOnce }, () => 1)
        begin(f)
        while (f.scene !== 'RIDING') {
          choose(f, 'cart')
          stepFlow(f)
        }
        const action = { '6': 'right', '4': 'left', '8': 'duck' } as const
        const dodged: string[] = []
        let shown = null as { key: '4' | '6' | '8'; since: number } | null
        while (f.ride!.trackMs < 6500) {
          const now = f.ride!.timeMs
          const k = hintKey(f) as '4' | '6' | '8' | null
          if (k && shown?.key !== k) shown = { key: k, since: now }
          if (shown && now === shown.since + reaction) press(f, action[shown.key])
          if (shown && now === shown.since + reaction + 100) release(f, action[shown.key])
          for (const e of stepFlow(f)) if (e.type === 'dodge') dodged.push(e.kind)
        }
        expect(dodged).toEqual(['left', 'right', 'top'])
      })
    }
  }
})
