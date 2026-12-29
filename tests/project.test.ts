import { describe, expect, test } from 'vitest'
import { FAR, NEAR, project } from '../src/render/project'
import { LEAD_MS } from '../src/sim/config'

describe('project', () => {
  test.each(LEAD_MS)('goes from an eighth of the size to full size within %i ms', (lead) => {
    expect(project(0, lead)).toEqual({ scale: 1, x: 160, y: 132 })
    expect(project(lead, lead).scale).toBeCloseTo(0.125)
  })

  test('grows all the way in and stays between the far and the near point', () => {
    let before = 0
    for (let ms = 2600; ms >= 0; ms -= 50) {
      const p = project(ms, 2600)
      expect(p.scale).toBeGreaterThan(before)
      expect(p.x).toBe(160)
      expect(p.y).toBeGreaterThan(FAR.y)
      expect(p.y).toBeLessThanOrEqual(NEAR.y)
      before = p.scale
    }
  })

  test('what has passed keeps growing towards the viewer', () => {
    expect(project(-100, 2600).scale).toBeGreaterThan(1)
  })
})
