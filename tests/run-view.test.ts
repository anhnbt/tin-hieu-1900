import { describe, expect, test } from 'vitest'
import { choose, createFlow, call, stepFlow, type Flow } from '../src/flow'
import { litKeys } from '../src/render/hint'
import { paceAt, roadAt } from '../src/render/road'
import { placeMap } from '../src/render/map'
import { makeMaze } from '../src/sim/maze'
import { DEFAULT_SAVE } from '../src/storage'

function toRun(): Flow {
  const f = createFlow(DEFAULT_SAVE(), () => 5)
  call(f)
  for (let i = 0; i < 251; i++) stepFlow(f)
  choose(f, 'ostrich')
  stepFlow(f)
  return f
}

test('on the drawn map the way to take lies where its key points, inside the paper', () => {
  for (let seed = 0; seed < 200; seed++) {
    const maze = makeMaze(seed)
    maze.junctions.forEach((j, leg) => {
      const { at } = placeMap(maze, leg, 236, 158)
      const next = maze.junctions[leg + 1] ?? maze.goal
      const [x0, y0] = at(j.x, j.y)
      const [x1, y1] = at(next.x, next.y)
      const dir = Math.abs(x1 - x0) > Math.abs(y1 - y0) ? (x1 < x0 ? 'left' : 'right') : y1 < y0 ? 'up' : 'down'
      expect(dir).toBe(j.correct)
      for (const [x, y] of [maze.start, maze.goal, ...maze.junctions].map((p) => at(p.x, p.y))) {
        expect(Math.abs(x)).toBeLessThanOrEqual(118.01)
        expect(Math.abs(y)).toBeLessThanOrEqual(79.01)
      }
    })
  }
})

test('the road never jumps when he speeds up', () => {
  for (let ms = 0; ms < 20600; ms += 10) {
    const step = roadAt(0, ms + 10) - roadAt(0, ms)
    expect(step).toBeCloseTo(0.3 * paceAt(0, ms + 5), 2)
  }
})

describe('the phone lights up', () => {
  test('all three games in the menu', () => {
    const f = createFlow(DEFAULT_SAVE(), () => 5)
    expect(litKeys(f)).toEqual([])
    f.scene = 'MENU'
    expect(litKeys(f)).toEqual(['1', '2', '3'])
  })

  test('the ways of a junction and the map', () => {
    const f = toRun()
    f.run!.status = 'junction'
    const keys = f.run!.maze.junctions[0].exits.map((d) => ({ left: '4', up: '2', right: '6' })[d])
    expect(litKeys(f)).toEqual([...keys, '0'])
  })

  test('the key that saves him from a practice row, early enough for the line', () => {
    const f = toRun()
    const lit: string[] = []
    while (f.run!.status === 'intro') stepFlow(f)
    while (f.run!.status === 'running') {
      lit.push(...litKeys(f))
      if (litKeys(f).length) expect(f.run!.legMs).toBeLessThanOrEqual(2600 - 400)
      stepFlow(f)
    }
    expect(new Set(lit)).toEqual(new Set(['4']))
  })
})
