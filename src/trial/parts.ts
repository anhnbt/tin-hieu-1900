import where from '../art/ostrich.json'
import url from '../art/ostrich.webp?inline'

export type G = CanvasRenderingContext2D
export type PartId = keyof typeof where
const AT = where as unknown as Record<PartId, [number, number, number, number]>
const sheet = new Image()
export const loadParts = (): Promise<void> => {
  sheet.src = url
  return sheet.decode()
}
export const sizeOf = (id: PartId): [number, number] => [AT[id][2], AT[id][3]]

/** Draws a part turned by `angle` around its joint, which is at (`px`, `py`) in shares of its size. */
export function part(g: G, id: PartId, x: number, y: number, px: number, py: number, angle = 0, sx = 1, sy = sx): void {
  const [ax, ay, w, h] = AT[id]
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(x, y)
  g.rotate(angle)
  g.scale(sx, sy)
  g.drawImage(sheet, ax, ay, w, h, -px * w, -py * h, w, h)
  g.restore()
}

/** Stretches a part from one joint to the next. */
export function bone(g: G, id: PartId, x0: number, y0: number, x1: number, y1: number, wide: number): void {
  const [ax, ay, w, h] = AT[id]
  const long = Math.hypot(x1 - x0, y1 - y0)
  const over = 4
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(x0, y0)
  g.rotate(Math.atan2(x0 - x1, y1 - y0))
  g.drawImage(sheet, ax, ay, w, h, (-w * wide) / 2, -over, w * wide, long + over * 2)
  g.restore()
}

/** Bends a part along a curve through three points, in thin slices. */
export function hose(g: G, id: PartId, p0: number[], p1: number[], p2: number[]): void {
  const [ax, ay, w, h] = AT[id]
  const at = (t: number, k: number) => (1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * p1[k] + t * t * p2[k]
  const n = 14
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n]
    const [x0, y0, x1, y1] = [at(t0, 0), at(t0, 1), at(t1, 0), at(t1, 1)]
    g.save()
    g.imageSmoothingEnabled = false
    g.translate(x0, y0)
    g.rotate(Math.atan2(x1 - x0, y0 - y1))
    const long = Math.hypot(x1 - x0, y1 - y0)
    // The picture has the root of the neck at the bottom.
    g.drawImage(sheet, ax, ay + h * (1 - t1), w, h / n, -w / 2, -long - 1.5, w, long + 2.5)
    g.restore()
  }
}
