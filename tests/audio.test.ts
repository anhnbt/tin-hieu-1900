import { describe, expect, test, vi } from 'vitest'
import { createSound, DTMF, SOUND_NAMES, SYNTHS, type Sound } from '../src/audio'
import { PHONE_KEYS } from '../src/input'

function useAll(s: Sound): void {
  s.unlock()
  for (const k of PHONE_KEYS) s.key(k)
  for (const name of SOUND_NAMES) s.play(name)
  s.speak('Cháu bấm bằng chân à?')
  s.wheels(true, 0)
  s.wheels(true, 4)
  s.wheels(false, 4)
  s.air({ place: 'mine', strength: 0.5 }, false)
  s.air({ place: null, strength: 0 }, true)
  s.setMuted(true)
  s.setMuted(false)
}

describe('phone tones', () => {
  test('follow the standard grid', () => {
    const rows = [697, 770, 852, 941]
    const columns = [1209, 1336, 1477]
    expect(PHONE_KEYS).toHaveLength(12)
    PHONE_KEYS.forEach((k, i) => expect(DTMF[k]).toEqual([rows[Math.floor(i / 3)], columns[i % 3]]))
    expect([DTMF['2'], DTMF['4'], DTMF['6'], DTMF['8']]).toEqual([[697, 1336], [770, 1209], [770, 1477], [852, 1336]])
  })
})

describe('sound', () => {
  test('opens nothing before the first press', () => {
    const make = vi.fn()
    const s = createSound({}, make)
    s.key('4')
    s.play('hit')
    s.wheels(true, 1)
    s.air({ place: 'line', strength: 0 }, false)
    s.setMuted(true)
    expect(make).not.toHaveBeenCalled()
  })

  test('a browser that refuses sound stays silent without errors', () => {
    const make = vi.fn(() => { throw new Error('no sound here') })
    const s = createSound({}, make)
    expect(() => useAll(s)).not.toThrow()
    expect(make).toHaveBeenCalledTimes(1)
  })

  test('every recording the game asks for is there', () => {
    const files = Object.keys(import.meta.glob('../src/sounds/*.mp3')).map((f) => f.replace(/.*\/|\.mp3/g, ''))
    for (const name of [...SOUND_NAMES, 'wheels']) if (!(SYNTHS as readonly string[]).includes(name)) expect(files).toContain(name)
  })

  test('a context that breaks later does not stop the game', () => {
    const s = createSound({}, () => ({}) as AudioContext)
    expect(() => useAll(s)).not.toThrow()
  })
})
