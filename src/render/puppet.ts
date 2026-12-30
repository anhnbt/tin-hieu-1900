import where from '../art/puppet.json'
import url from '../art/puppet.webp?inline'
import { ELBOW, SHOULDER } from './bones'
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
  /** Null: behind what he rides on. */
  farLeg: readonly [number, number] | null
  /** How much longer than usual his arms are. */
  long?: number
  /** Hands that hold on to something; an arm that reaches up then passes behind his head. */
  fists?: { near: boolean; far: boolean }
  /** Turned against the world, not against him. */
  scarf: number
  face: 0 | 1 | 2 | 3
  /** Off his head: how far from it, and how much it has turned. Null: somebody else has it. */
  hat: readonly [x: number, y: number, turn: number] | null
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
const arm = (g: G, x: number, y: number, [a, b]: readonly [number, number], long = 1, fist = false): void =>
  at(g, x, y, a, () => {
    g.scale(long, long)
    piece(g, 'upper')
    at(g, ...ELBOW, b, () => piece(g, fist ? 'fist' : 'fore'))
  })
const leg = (g: G, x: number, y: number, [a, b]: readonly [number, number]): void =>
  at(g, x, y, a, () => {
    piece(g, 'thigh')
    at(g, -1, 30, b, () => piece(g, 'shin'))
  })

/** The miner, with the middle of his hips at the origin; `over` is drawn on his head, from the middle of his face. */
export function drawMiner(g: G, p: Pose, over?: () => void): void {
  g.save()
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.rotate(p.turn * RAD)
  at(g, -4, -44, p.scarf - p.turn, () => piece(g, 'scarf'))
  arm(g, ...SHOULDER.far, p.far, p.long, p.fists?.far)
  if (p.farLeg) leg(g, 10, -3, p.farLeg)
  leg(g, -9, -3, p.nearLeg)
  piece(g, 'trunk')
  if (p.fists?.near) arm(g, ...SHOULDER.near, p.near, p.long, true)
  at(g, 0, -47, p.head, () => {
    piece(g, `head${p.face}`)
    // In the air it turns by itself.
    const { hat } = p
    if (hat) at(g, 5, -38, 0, () => {
      g.rotate(-(p.turn + p.head) * RAD)
      g.translate(hat[0], hat[1])
      const off = Math.min(1, Math.hypot(hat[0], hat[1]) / 16)
      g.rotate(((p.turn + p.head) * (1 - off) + hat[2]) * RAD)
      piece(g, 'hat')
    })
    if (over) at(g, 3, -24, 0, over)
  })
  if (!p.fists?.near) arm(g, ...SHOULDER.near, p.near, p.long)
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

/** The ostrich from the side, the middle of its hips at the origin; angles in degrees. */
export interface BirdPose {
  turn: number
  neck: number
  shocked: boolean
  near: readonly [number, number]
  far: readonly [number, number]
  /** Null: folded. */
  wing: number | null
}
/** From its hips to the ground with straight legs. */
export const BIRD_HIP = 66
export function drawBirdSide(g: G, p: BirdPose, rider?: () => void): void {
  const limb = (x: number, [a, b]: readonly [number, number]) =>
    at(g, x, 0, a, () => {
      at(g, -5, 28, b, () => piece(g, 'birdShin'))
      piece(g, 'birdThigh')
    })
  g.save()
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  limb(6, p.far)
  g.rotate(p.turn * RAD)
  if (p.wing !== null) at(g, 6, -20, p.wing + 14, () => piece(g, 'wing'))
  at(g, 32, -28, p.neck, () => piece(g, p.shocked ? 'birdShock' : 'birdSly'))
  piece(g, 'birdBody')
  g.rotate(-p.turn * RAD)
  limb(-4, p.near)
  g.rotate(p.turn * RAD)
  if (p.wing !== null) at(g, -4, -18, p.wing, () => piece(g, 'wing'))
  if (rider) {
    g.translate(-6, -31)
    rider()
  }
  g.restore()
}

/** The boar from the side: hind and front legs, near and far. */
export const BOAR_HIP = 34
export function drawBoarSide(g: G, turn: number, legs: readonly [number, number, number, number], rider?: () => void): void {
  g.save()
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.rotate(turn * RAD)
  at(g, -12, -2, legs[1], () => piece(g, 'boarLeg'))
  at(g, 25, 0, legs[3], () => piece(g, 'boarLeg'))
  piece(g, 'boarBody')
  at(g, -18, -2, legs[0], () => piece(g, 'boarLeg'))
  at(g, 18, 1, legs[2], () => piece(g, 'boarLeg'))
  if (rider) {
    g.translate(-8, -29)
    rider()
  }
  g.restore()
}
