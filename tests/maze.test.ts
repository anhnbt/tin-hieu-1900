import { describe, expect, test } from 'vitest'
import { makeMaze, turnUp, type Dir } from '../src/sim/maze'

const SEEDS = Array.from({ length: 300 }, (_, i) => i)
const SIDE: Record<Dir, [number, number]> = { left: [-1, 0], up: [0, 1], right: [1, 0] }

describe('the maze', () => {
  test('has five junctions with two or three ways, one of them right', () => {
    for (const seed of SEEDS) {
      const { junctions } = makeMaze(seed)
      expect(junctions).toHaveLength(5)
      for (const { exits, correct } of junctions) {
        expect(exits.length).toBeGreaterThanOrEqual(2)
        expect(new Set(exits).size).toBe(exits.length)
        expect(exits).toContain(correct)
      }
    }
  })

  test('on the map turned the way he looks, every way lies on the side of its key', () => {
    for (const seed of SEEDS) {
      const { junctions, goal, branches } = makeMaze(seed)
      junctions.forEach((j, i) => {
        const next = junctions[i + 1] ?? goal
        const [x, y] = turnUp(next.x - j.x, next.y - j.y, j.heading)
        expect([x + 0, y + 0]).toEqual(SIDE[j.correct])
        const wrong = branches.filter((b) => b.from === i)
        expect(wrong.map((b) => b.dir).sort()).toEqual(j.exits.filter((d) => d !== j.correct).sort())
        for (const b of wrong) {
          const [bx, by] = turnUp(b.way[0][0] - j.x, b.way[0][1] - j.y, j.heading)
          expect([Math.sign(Math.round(bx * 10)) + 0, Math.sign(Math.round(by * 10)) + 0]).toEqual(SIDE[b.dir])
        }
      })
    }
  })

  test('never crosses itself', () => {
    for (const seed of SEEDS) {
      const m = makeMaze(seed)
      const cells = [m.start, ...m.junctions, m.goal].map(({ x, y }) => `${x},${y}`)
      for (const b of m.branches) for (const [x, y] of b.way) if (Number.isInteger(x) && Number.isInteger(y)) cells.push(`${x},${y}`)
      expect(new Set(cells).size, `seed ${seed}`).toBe(cells.length)
    }
  })

  test('no wrong way points at a place it does not lead to', () => {
    for (const seed of SEEDS) for (const { way } of makeMaze(seed).branches) expect(way.flat().every(Number.isInteger), `seed ${seed}`).toBe(true)
  })

  test('is the same for the same seed and differs between seeds', () => {
    expect(makeMaze(7)).toEqual(makeMaze(7))
    expect(new Set(SEEDS.map((s) => makeMaze(s).junctions.map((j) => j.correct).join())).size).toBeGreaterThan(40)
  })
})
