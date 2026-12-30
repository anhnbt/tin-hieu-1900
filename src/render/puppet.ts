import where from '../art/puppet.json'
import url from '../art/puppet.webp?inline'
import type { G } from './parts'

export type Piece = keyof typeof where
const AT = where as unknown as Record<Piece, [number, number, number, number, number, number]>
/** Pieces are stored at twice their size. */
const SHARP = 2
const RAD = Math.PI / 180
const sheet = new Image()
export const loadPuppet = (): Promise<void> => {
  sheet.src = url
  return sheet.decode()
}

/** Angles in degrees. Limbs hang down at 0; the second one of a limb bends from the first. */
export interface Pose {
  turn: number
  head: number
  near: readonly [number, number]
  far: readonly [number, number]
  nearLeg: readonly [number, number]
  farLeg: readonly [number, number]
  /** Turned against the world, not against him. */
  scarf: number
  face: 0 | 1 | 2 | 3
  /** Off his head: how far from it, and how much it has turned. */
  hat: readonly [x: number, y: number, turn: number]
}

/** A piece with its joint at the origin. */
export function piece(g: G, name: Piece): void {
  const [x, y, w, h, jx, jy] = AT[name]
  g.drawImage(sheet, x, y, w, h, -jx / SHARP, -jy / SHARP, w / SHARP, h / SHARP)
}
function at(g: G, x: number, y: number, deg: number, draw: () => void): void {
  g.save()
  g.translate(x, y)
  g.rotate(deg * RAD)
  draw()
  g.restore()
}
const arm = (g: G, x: number, y: number, [a, b]: readonly [number, number]): void =>
  at(g, x, y, a, () => {
    piece(g, 'upper')
    at(g, -4, 19, b, () => piece(g, 'fore'))
  })
const leg = (g: G, x: number, y: number, [a, b]: readonly [number, number]): void =>
  at(g, x, y, a, () => {
    piece(g, 'thigh')
    at(g, -1, 30, b, () => piece(g, 'shin'))
  })

/** The miner, with the middle of his hips at the origin. */
export function drawMiner(g: G, p: Pose): void {
  g.save()
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.rotate(p.turn * RAD)
  at(g, -4, -44, p.scarf - p.turn, () => piece(g, 'scarf'))
  arm(g, 17, -36, p.far)
  leg(g, 10, -3, p.farLeg)
  leg(g, -9, -3, p.nearLeg)
  piece(g, 'trunk')
  at(g, 0, -47, p.head, () => {
    piece(g, `head${p.face}`)
    // In the air it turns by itself.
    at(g, 5, -38, 0, () => {
      g.rotate(-(p.turn + p.head) * RAD)
      g.translate(p.hat[0], p.hat[1])
      const off = Math.min(1, Math.hypot(p.hat[0], p.hat[1]) / 16)
      g.rotate(((p.turn + p.head) * (1 - off) + p.hat[2]) * RAD)
      piece(g, 'hat')
    })
  })
  arm(g, -19, -33, p.near)
  g.restore()
}

/** The cart from the side, its middle at the origin; `inside` is drawn between its far and its near wall. */
export function drawCartSide(g: G, inside?: () => void): void {
  g.imageSmoothingEnabled = true
  piece(g, 'cart')
  if (!inside) return
  inside()
  g.save()
  g.beginPath()
  const rim: [number, number][] = [[-73, -40], [25, -21], [74, -32], [74, 54], [-73, 54]]
  rim.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.clip()
  piece(g, 'cart')
  g.restore()
}
