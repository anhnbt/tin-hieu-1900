import { fallAt } from './fall-moves'
import { drawCartSide, drawMiner } from './puppet'
import type { G } from './parts'

/** With the middle of the cart at the origin. */
export function drawFall(g: G, ms: number): void {
  const { x, y, pose, cart: [cx, cy, turn] } = fallAt(ms)
  const miner = () => {
    g.save()
    g.translate(x, y)
    drawMiner(g, pose)
    g.restore()
  }
  g.save()
  g.translate(cx, cy)
  g.rotate((turn * Math.PI) / 180)
  // In the cart until his hips are over the rim.
  const within = ms < 1400
  drawCartSide(g, within ? () => {
    g.rotate((-turn * Math.PI) / 180)
    g.translate(-cx, -cy)
    miner()
    g.translate(cx, cy)
    g.rotate((turn * Math.PI) / 180)
  } : undefined)
  g.restore()
  if (!within) miner()
}
