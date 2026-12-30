import { RUN, type Run } from '../sim/run'
import { back, span } from './ease'
import { drawForest } from './forest'
import { GROUND } from './ostrich'
import { part, type G, type PartId } from './parts'

/** Where in a film the picture changes, in ms after the blow. */
export const CUTS = { flungFrom: 110, flungTo: 1400, honey: 700, faint: 170 }

/** A pose standing on the ground, that squashes when it appears and then breathes. */
function pose(g: G, id: PartId, x: number, since: number, still: boolean, flip = false): void {
  const land = still ? 0 : Math.exp(-since / 130) * Math.cos(since / 45)
  const breath = still ? 0 : Math.sin(since / 190) * 0.008
  const s = 1 + land * 0.14 - breath
  part(g, id, x, GROUND + 3, 0.5, 1, 0, flip ? -s : s, 1 - land * 0.16 + breath)
}

function shadow(g: G, x: number, wide: number): void {
  g.fillStyle = 'rgb(6 14 14 / 0.45)'
  g.beginPath()
  g.ellipse(x, GROUND + 1, wide, 7, 0, 0, 7)
  g.fill()
}

/** The two of them while something befalls them. False: nothing special, draw them as always. */
export function drawFilm(g: G, r: Run, x: number, way: number, clock: number, still: boolean): boolean {
  const t = r.sinceMs
  if (r.status === 'tired' && t > 500) {
    shadow(g, x, 66)
    pose(g, 'faint', x, t - 500, still)
    return true
  }
  // The last moments of every film belong to the start of the run.
  if (r.status !== 'hit' || r.lastsMs - t <= RUN.windupMs) return false
  if (r.met === 'bamboo') {
    if (t < CUTS.flungFrom) return false
    if (t < CUTS.flungTo) {
      const u = span(t, CUTS.flungFrom, CUTS.flungTo - CUTS.flungFrom)
      shadow(g, x, 40 * (1 - 0.7 * Math.sin(u * Math.PI)))
      part(g, 'flung', x, 150 - (still ? 60 : 330 * u * (1 - u)), 0.5, 0.5, still ? 0 : -0.35 + u * Math.PI * 2.05, 1 + 0.25 * Math.sin(u * Math.PI))
      return true
    }
    if (r.ending) return false
    shadow(g, x, 40)
    pose(g, 'backwards', x, t - CUTS.flungTo, still)
    return true
  }
  if (r.met === 'hive') {
    if (r.ending && t >= CUTS.honey) {
      const since = t - CUTS.honey
      drawForest(g, way, 0)
      g.fillStyle = 'rgb(8 18 18 / 0.35)'
      g.fillRect(-8, -8, 336, 256)
      // Each lick pushes his face over a little.
      const lick = still ? 0 : Math.max(0, Math.sin(since / 125))
      part(g, 'honey', 160 - lick * 7, 243, 0.5, 1, -lick * 0.05, (1 + 0.12 * lick) * (0.86 + 0.14 * back(span(since, 0, 200))), 1.02 - 0.04 * lick)
      return true
    }
    const shake = still ? 0 : Math.sin(t / 26) * 2.5
    shadow(g, x, 44)
    pose(g, 'hiveRide', x + shake, t, still)
    return true
  }
  if (r.met === 'boar' && r.ending) {
    // The boar has stopped right in front of him and is sorry.
    const other = x - r.lane * 96
    shadow(g, other, 30)
    part(g, 'boarFront', other, GROUND + 2, 0.5, 1, still ? 0 : Math.sin(t / 210) * 0.05)
    if (t < CUTS.faint) return false
    shadow(g, x, 66)
    pose(g, 'faint', x, t - CUTS.faint, still)
    return true
  }
  if (r.met === 'boar') {
    // The camera goes along with the boar.
    const gallop = still ? 0 : Math.sin(clock / 52)
    const off = still ? 0 : 330 * span(t, 1500, 420) ** 2
    const enter = still ? 1 : back(span(t, 0, 260))
    shadow(g, 160 + off, 58 - gallop * 8)
    part(g, 'boarRide', 160 + off - (1 - enter) * 60, GROUND + 2 - Math.max(0, gallop) * 15, 0.5, 1, gallop * 0.09, 1.12)
    return true
  }
  return false
}
