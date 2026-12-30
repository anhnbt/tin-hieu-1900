import where from '../art/moves.json'
import url from '../art/moves.webp?inline'
import type { G } from './parts'

export type Move = keyof typeof where
const AT = where as unknown as Record<Move, [number, number, number, number, number, number][]>
const sheet = new Image()
export const loadMoves = (): Promise<void> => {
  sheet.src = url
  return sheet.decode()
}

/** One drawing of a move, with the middle of its cell at (`x`, `y`). */
export function drawMove(g: G, move: Move, frame: number, x: number, y: number, angle = 0, sx = 1, sy = Math.abs(sx)): void {
  const [ax, ay, w, h, dx, dy] = AT[move][frame]
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(Math.round(x), Math.round(y))
  g.rotate(angle)
  g.scale(sx, sy)
  g.drawImage(sheet, ax, ay, w, h, dx, dy, w, h)
  g.restore()
}
