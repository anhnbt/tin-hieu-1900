import abyssUrl from '../art/bg_abyss.webp?inline'
import mapUrl from '../art/bg_map.webp?inline'
import treasureUrl from '../art/bg_treasure.webp?inline'
import floorUrl from '../art/floor.png?inline'
import where from '../art/ride.json'
import rideUrl from '../art/ride.webp?inline'
import wallUrl from '../art/wall.png?inline'
import { makeTexture, type Textures } from './tunnel'

/** Pictures travel inside the program: the game either has them all or has not started. */
export type ArtId = keyof typeof where
interface Entry {
  w: number
  h: number
  anchor: number
  levels: number[][]
}
const ART = where as Record<ArtId, Entry>

const BACKDROPS = { abyss: abyssUrl, map: mapUrl, treasure: treasureUrl }
export type BackdropId = keyof typeof BACKDROPS

let sheet: HTMLImageElement
const backdrops = {} as Record<BackdropId, HTMLImageElement>
export let textures: Textures

async function load(url: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

/** Reads a picture as texels; `at` turns across and along into a place in the picture. */
function texture(img: HTMLImageElement, at: (u: number, v: number, n: number) => number) {
  const n = img.width
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0)
  const src = new Uint32Array(g.getImageData(0, 0, n, n).data.buffer)
  const out = new Uint32Array(n * n)
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) out[v * n + u] = src[at(u, v, n)]
  return makeTexture(n, n, out)
}

export async function loadArt(): Promise<void> {
  const whole = Object.entries(BACKDROPS).map(async ([id, url]) => {
    backdrops[id as BackdropId] = await load(url)
  })
  const [ride, wall, floor] = await Promise.all([load(rideUrl), load(wallUrl), load(floorUrl), ...whole])
  sheet = ride
  textures = {
    // On the walls the picture stands upright, so its height runs across the tunnel.
    wall: texture(wall, (u, v, n) => u * n + v),
    ceiling: texture(wall, (u, v, n) => v * n + u),
    floor: texture(floor, (u, v, n) => (n - 1 - v) * n + u),
  }
}

/** Fills the screen, with a little over the edges for shaking. */
export function drawBackdrop(g: CanvasRenderingContext2D, id: BackdropId, dx = 0, dy = 0): void {
  g.drawImage(backdrops[id], Math.round(dx) - 8, Math.round(dy) - 6)
}

/**
 * Draws a picture with its anchor at `x` and its top or bottom edge at `y`. Uses the copy nearest in
 * size, so that pixels stay whole.
 */
export function drawArt(g: CanvasRenderingContext2D, id: ArtId, x: number, y: number, scale = 1, edge: 'top' | 'bottom' = 'top', flip = false): void {
  const { w, h, anchor, levels } = ART[id]
  const [sx, sy, sw, sh] = levels[Math.max(0, Math.min(levels.length - 1, Math.round(Math.log(scale) / Math.log(0.87))))]
  const dw = Math.max(1, Math.round(w * scale))
  const dh = Math.max(1, Math.round(h * scale))
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(Math.round(x), Math.round(edge === 'top' ? y : y - dh))
  if (flip) g.scale(-1, 1)
  g.drawImage(sheet, sx, sy, sw, sh, Math.round(-anchor * scale), 0, dw, dh)
  g.restore()
}
