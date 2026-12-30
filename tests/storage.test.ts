import { describe, expect, test } from 'vitest'
import { DEFAULT_SAVE, loadSave, SAVE_KEY, writeSave, type Save } from '../src/storage'

function memory(value?: string): Storage {
  const map = new Map(value === undefined ? [] : [[SAVE_KEY, value]])
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  } as unknown as Storage
}
const blocked = {
  getItem() { throw new Error('blocked') },
  setItem() { throw new Error('blocked') },
} as unknown as Storage

describe('save', () => {
  test('starts from the defaults', () => {
    expect(loadSave(memory())).toEqual({
      best: { cable: 0, phone: 0, busy: 0 }, bestRun: { cable: 0, phone: 0, busy: 0 }, bestClimb: { cable: 0, phone: 0, busy: 0 }, learned: [], delay: 'cable', muted: false, pressOnce: false, invited: false,
    })
  })

  test('comes back as it was written', () => {
    const store = memory()
    const save: Save = { best: { cable: 1, phone: 2, busy: 3 }, bestRun: { cable: 4, phone: 5, busy: 6 }, bestClimb: { cable: 7, phone: 8, busy: 9 }, learned: ['top'], delay: 'busy', muted: true, pressOnce: true, invited: true }
    writeSave(save, store)
    expect(loadSave(store)).toEqual(save)
  })

  test.each(['', '{', 'null', '7', '[]', '"x"'])('broken data %j gives the defaults', (text) => {
    expect(loadSave(memory(text))).toEqual(DEFAULT_SAVE())
  })

  test('keeps good fields and replaces bad ones', () => {
    const text = JSON.stringify({
      best: { cable: 'many', phone: 900, busy: -4 }, learned: ['left', 'nonsense', 'left'], delay: 'toString', muted: 1, pressOnce: true, invited: 'yes',
    })
    expect(loadSave(memory(text))).toEqual({
      best: { cable: 0, phone: 900, busy: 0 }, bestRun: { cable: 0, phone: 0, busy: 0 }, bestClimb: { cable: 0, phone: 0, busy: 0 }, learned: ['left'], delay: 'cable', muted: false, pressOnce: true, invited: false,
    })
  })

  test('a blocked store never throws', () => {
    expect(loadSave(blocked)).toEqual(DEFAULT_SAVE())
    expect(() => writeSave(DEFAULT_SAVE(), blocked)).not.toThrow()
  })
})
