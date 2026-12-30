import said from '../src/sounds/voices.json'
import { describe, expect, test } from 'vitest'
import { DELAYS } from '../src/sim/config'
import { makeRng } from '../src/sim/rng'
import { DELAY_NAMES, HOW, LINES, makeSpeaker, RANKS, RUN_RANKS, UI, VOICES, type LineKey } from '../src/text'

const keys = Object.keys(LINES) as LineKey[]
const all = [...Object.values(UI), ...Object.values(DELAY_NAMES), ...Object.values(HOW).flatMap((h) => Object.values(h)), ...Object.values(RANKS), ...Object.values(RUN_RANKS), ...Object.values(LINES).flat()]

describe('text', () => {
  test('every moment has a line and every delay a name', () => {
    for (const k of keys) expect(LINES[k].length, k).toBeGreaterThan(0)
    expect(Object.keys(DELAY_NAMES).sort()).toEqual(Object.keys(DELAYS).sort())
  })

  test('is composed Unicode and never names the old show', () => {
    for (const s of all) {
      expect(s).toBe(s.normalize('NFC'))
      expect(s).not.toMatch(/hugo/i)
      expect(s.trim()).not.toBe('')
    }
  })

  test('never says the same line twice in a row', () => {
    const say = makeSpeaker(makeRng(3))
    for (const k of keys.filter((key) => LINES[key].length > 1)) {
      const said = Array.from({ length: 50 }, () => say(k))
      said.forEach((line, i) => expect(line).not.toBe(said[i + 1]))
      expect(new Set(said)).toEqual(new Set(LINES[k]))
    }
  })

  test('every line has a recording that says just this', () => {
    const files = import.meta.glob('../src/sounds/voice-*.mp3', { query: '?url' })
    for (const line of Object.values(LINES).flat()) {
      expect((said as Record<string, string>)[`voice-${VOICES[line]}`], line).toBe(line)
      expect(`../src/sounds/voice-${VOICES[line]}.mp3` in files, line).toBe(true)
    }
  })

  test('repeats the only line there is', () => {
    const say = makeSpeaker(makeRng(3))
    expect([say('lastLife'), say('lastLife')]).toEqual([LINES.lastLife[0], LINES.lastLife[0]])
  })
})
