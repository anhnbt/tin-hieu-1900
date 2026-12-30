import { describe, expect, test } from 'vitest'
import { again, begin, choose, createFlow, press, SCENE_MS, stepFlow, type Flow, type Game } from '../src/flow'
import { createDirector } from '../src/render/director'
import { STEP_MS } from '../src/sim/config'
import { makeRng } from '../src/sim/rng'
import { DEFAULT_SAVE } from '../src/storage'
import lengths from '../src/sounds/lengths.json'
import { LINES, VOICES, type LineKey } from '../src/text'

const LENGTHS: Record<string, number> = lengths
const keyOf = (line: string) => VOICES[line].replace(/-\d+$/, '') as LineKey
/** Only a cry of pain or fright may break into what is being said. */
const CRIES = new Set<LineKey>([
  'hitSide', 'hitTop', 'again', 'practice', 'lastLife', 'fallHang', 'wake', 'runSnatch', 'runBoar', 'runScream',
  'runBump', 'runTrousers', 'runHive', 'runHoney', 'runCamel', 'runBoarHit', 'runFaint', 'climbMonkey', 'climbFruit', 'climbSnake',
])

/** Plays the show as main.ts does and writes down who was cut off, by what. */
function stage(seed: number, delay: 'cable' | 'phone' = 'cable') {
  const f = createFlow({ ...DEFAULT_SAVE(), delay }, () => seed)
  const d = createDirector(makeRng(seed))
  const cuts: string[] = []
  const said: string[] = []
  let line: string | null = null
  let since = 0
  const note = () => {
    if (d.bubble === line) return
    if (line && since < LENGTHS[VOICES[line]] && !(d.bubble && CRIES.has(keyOf(d.bubble)))) cuts.push(`${f.scene}: "${line}" after ${since} ms, by "${d.bubble}"`)
    line = d.bubble
    since = 0
    if (line) said.push(line)
  }
  const step = () => {
    for (const e of stepFlow(f)) {
      d.onEvent(e, f)
      note()
    }
    d.tick(STEP_MS)
    since += STEP_MS
    f.hold = d.busy
    note()
  }
  const until = (done: () => boolean) => { for (let i = 0; i < 30000 && !done(); i++) step(); expect(done()).toBe(true) }
  return { f, d, cuts, said, step, until, wait: (ms: number) => { for (let t = 0; t < ms; t += STEP_MS) step() } }
}
const win = (f: Flow) => {
  if (f.ride && f.scene === 'RIDING') f.ride.status = 'finished'
  if (f.run && f.scene === 'RUNNING') f.run.status = 'finished'
  if (f.climb && f.scene === 'CLIMBING') f.climb.status = 'finished'
}
const PLAYING = ['RIDING', 'RUNNING', 'CLIMBING']

test('every line has a length', () => {
  for (const line of Object.values(LINES).flat()) expect(LENGTHS[VOICES[line]], line).toBeGreaterThan(300)
})

describe.each<Game>(['cart', 'ostrich', 'rope'])('nobody is cut off in the %s', (game) => {
  test.each([1, 2, 3, 4, 5, 6])('doing nothing until the end, seed %i', (seed) => {
    const s = stage(seed, seed % 2 ? 'cable' : 'phone')
    begin(s.f)
    s.wait(6000)
    choose(s.f, game)
    s.until(() => s.f.scene === 'RESULT')
    s.wait(4000)
    expect(s.cuts).toEqual([])
  })

  test.each([1, 2, 3, 4])('in a hurry through the menu, a win, and once more, seed %i', (seed) => {
    const s = stage(seed)
    begin(s.f)
    s.wait(300 * seed)
    choose(s.f, game)
    s.until(() => PLAYING.includes(s.f.scene))
    s.wait(400)
    win(s.f)
    s.until(() => s.f.scene === 'RESULT')
    s.wait(200)
    again(s.f)
    s.wait(9000)
    expect(s.cuts).toEqual([])
  })

  test('skipping everything there is to skip', () => {
    const s = stage(3)
    begin(s.f)
    s.wait(200)
    choose(s.f, game)
    for (let i = 0; i < 6000 && s.f.scene !== 'RESULT'; i++) {
      if (!PLAYING.includes(s.f.scene)) press(s.f, null)
      s.step()
    }
    s.wait(3000)
    expect(s.cuts).toEqual([])
  })
})

describe('waiting for a speaker', () => {
  test('a scene that ends by itself waits, a player who skips does not', () => {
    const f = createFlow(DEFAULT_SAVE(), () => 1)
    begin(f)
    choose(f, 'cart')
    f.hold = true
    for (let t = 0; t < SCENE_MS.ON_AIR + 1000; t += STEP_MS) stepFlow(f)
    expect(f.scene).toBe('ON_AIR')
    press(f, null)
    expect(f.scene).toBe('MAP')
  })

  test('nothing keeps the show standing for long', () => {
    for (let seed = 1; seed < 20; seed++) {
      const s = stage(seed)
      begin(s.f)
      s.wait(100)
      choose(s.f, 'cart')
      s.wait(SCENE_MS.ON_AIR + SCENE_MS.MAP + 1500)
      expect(s.f.scene).toBe('RIDING')
    }
  })
})
