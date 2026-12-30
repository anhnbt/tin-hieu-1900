import { describe, expect, test } from 'vitest'
import { createDirector } from '../src/render/director'
import { createFlow, type Flow, type FlowEvent } from '../src/flow'
import { TIMING } from '../src/sim/config'
import { makeRng } from '../src/sim/rng'
import { DEFAULT_SAVE } from '../src/storage'
import lengths from '../src/sounds/lengths.json'
import { LINES, VOICES, type LineKey } from '../src/text'

const flowAt = (delay: 'cable' | 'phone' = 'phone') => createFlow({ ...DEFAULT_SAVE(), delay }, () => 1)
const lines = (k: LineKey): readonly string[] => LINES[k]
/** What is said `after` so many ms: some jokes have more than one beat. */
function said(events: FlowEvent[], f: Flow = flowAt(), after = 0): string | null {
  const d = createDirector(makeRng(1))
  for (const e of events) d.onEvent(e, f)
  for (let t = 0; t < after; t += 10) d.tick(10)
  return d.bubble
}
const hit = (kind: 'left' | 'right' | 'top', lives: number, practice = false): FlowEvent => ({ type: 'hit', kind, lives, practice })

describe('who says what', () => {
  test.each<[string, FlowEvent, LineKey]>([
    ['on air', { type: 'scene', scene: 'ON_AIR' }, 'onAir'],
    ['the map', { type: 'scene', scene: 'MAP' }, 'map'],
    ['entering the tunnel', { type: 'scene', scene: 'RIDING' }, 'enter'],
    ['the treasure', { type: 'scene', scene: 'TREASURE' }, 'treasure'],
    ['the result', { type: 'scene', scene: 'RESULT' }, 'bye'],
    ['a side hit', hit('left', 2), 'hitSide'],
    ['a roof hit', hit('top', 2), 'hitTop'],
    ['a practice hit', hit('left', 3, true), 'practice'],
    ['the last lamp', hit('left', 1), 'lastLife'],
    ['a fork', { type: 'forkSeen', index: 0 }, 'forkSeen'],
    ['the right way', { type: 'forkRight', index: 0 }, 'forkRight'],
    ['the edge', { type: 'fall', index: 0, lives: 2 }, 'fallHang'],
    ['gold', { type: 'gold' }, 'gold'],
  ])('%s', (_, event, key) => {
    expect(lines(key)).toContain(said([event]))
  })

  test('he is startled awake, then the operator asks; later only she speaks', () => {
    const menu: FlowEvent = { type: 'scene', scene: 'MENU' }
    expect(lines('wake')).toContain(said([menu]))
    expect(lines('menu')).toContain(said([menu], flowAt(), 2400))
    expect(lines('menu')).toContain(said([{ type: 'scene', scene: 'RESULT' }, menu], flowAt(), 2500))
  })

  test('the operator offers the old line instead of saying goodbye', () => {
    const f = flowAt('cable')
    f.invited = true
    expect(lines('invite')).toContain(said([{ type: 'scene', scene: 'RESULT' }], f))
  })

  test('without delay nobody blames the line', () => {
    const f = flowAt('cable')
    expect(lines('hitSide')).toContain(said([hit('left', 3, true)], f))
    expect(lines('hitTop')).toContain(said([hit('top', 3, true)], f))
    expect(lines('knockCable')).toContain(said([{ type: 'scene', scene: 'KNOCK_SCREEN' }], f, TIMING.taunt))
    expect(lines('knockDelay')).toContain(said([{ type: 'scene', scene: 'KNOCK_SCREEN' }], flowAt(), TIMING.taunt))
  })

  test('gold is praised once per segment', () => {
    const d = createDirector(makeRng(1))
    const f = flowAt()
    d.onEvent({ type: 'gold' }, f)
    d.tick(1500)
    expect(d.bubble).toBeNull()
    d.onEvent({ type: 'gold' }, f)
    expect(d.bubble).toBeNull()
    d.onEvent({ type: 'segment', index: 1 }, f)
    d.onEvent({ type: 'gold' }, f)
    expect(d.bubble).not.toBeNull()
  })

  test('a line in the tunnel lasts 1.5 s or as long as it takes to say, a line of a scene as long as the scene', () => {
    const d = createDirector(makeRng(1))
    d.onEvent(hit('top', 2), flowAt())
    const last = Math.max(1500, (lengths as Record<string, number>)[VOICES[d.bubble!]] + 100)
    d.tick(last - 10)
    expect(d.bubble).not.toBeNull()
    d.tick(10)
    expect(d.bubble).toBeNull()
    d.onEvent({ type: 'scene', scene: 'MAP' }, flowAt())
    d.tick(4900)
    expect(d.bubble).not.toBeNull()
  })

  test('hits and falls shake the picture for a quarter of a second', () => {
    const d = createDirector(makeRng(1))
    expect(d.shake).toBe(0)
    d.onEvent(hit('top', 2), flowAt())
    expect(d.shake).toBe(1)
    d.tick(125)
    expect(d.shake).toBeCloseTo(0.5)
    d.tick(125)
    expect(d.shake).toBe(0)
  })
})

test('a fall that leaves one lamp says so', () => {
  expect(LINES.lastLife).toContain(said([{ type: 'fall', index: 0, lives: 1 }], flowAt(), 2000))
  expect(LINES.fall).toContain(said([{ type: 'fall', index: 0, lives: 2 }], flowAt(), 2000))
})
