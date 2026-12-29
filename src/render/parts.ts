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

/** One band of rows of a part, laid anywhere at any height. */
export function band(g: G, id: PartId, row: number, rows: number, x: number, y: number, high: number): void {
  const [ax, ay, w] = AT[id]
  g.drawImage(sheet, ax, ay + row, w, rows, x, y, w, high)
}

/** Continues the top edge of a part upwards to the top of the picture, as a trunk goes on growing. */
export function grow(g: G, id: PartId, x: number, top: number, wide: number, flip: boolean): void {
  if (top <= 0) return
  const [ax, ay, w] = AT[id]
  g.save()
  g.translate(x, 0)
  if (flip) g.scale(-1, 1)
  g.drawImage(sheet, ax, ay + 1, w, 1, -wide / 2, 0, wide, top + 1)
  g.restore()
}
