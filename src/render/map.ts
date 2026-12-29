import { turnUp, type Maze } from '../sim/maze'
import type { Run } from '../sim/run'
import { back, span } from './ease'
import type { G } from './parts'

const [W, H] = [320, 240]

export function oval(g: G, x: number, y: number, rx: number, ry: number, colour: string): void {
  g.fillStyle = colour
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, 7)
  g.fill()
}

export function drawJuice(g: G, x: number, y: number, s: number, full = 1): void {
  g.fillStyle = '#2d3a22'
  g.fillRect(x - 6 * s, y - 15 * s, 12 * s, 16 * s)
  g.fillStyle = '#b9d66a'
  g.fillRect(x - 5 * s, y - 11 * s * full, 10 * s, 11 * s * full)
  g.fillStyle = '#f2f7e2'
  g.fillRect(x - 5 * s, y - (11 * full + 3) * s, 10 * s, 3 * s)
  g.fillStyle = '#c4472f'
  g.fillRect(x + 1 * s, y - 21 * s, 2 * s, 9 * s)
}

/** The sheet he drew himself, turned so that the way he looks is up. */
export function placeMap(maze: Maze, leg: number, wide: number, high: number): { at: (x: number, y: number) => [number, number]; cell: number } {
  const { heading } = maze.junctions[leg]
  const all = [[maze.start.x, maze.start.y], [maze.goal.x, maze.goal.y], ...maze.junctions.map((j) => [j.x, j.y]), ...maze.branches.flatMap((b) => b.way)].map(([x, y]) => turnUp(x, y, heading))
  const xs = all.map(([x]) => x)
  const ys = all.map(([, y]) => y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const cell = Math.min(38, wide / Math.max(1, x1 - x0), high / Math.max(1, y1 - y0))
  return {
    cell,
    at(x, y) {
      const [u, v] = turnUp(x, y, heading)
      return [(u - (x0 + x1) / 2) * cell, -(v - (y0 + y1) / 2) * cell]
    },
  }
}

export function drawMap(g: G, r: Run, still: boolean): void {
  const { maze, leg, sinceMs } = r
  g.fillStyle = '#13201d'
  g.fillRect(-8, -8, W + 16, H + 16)
  g.save()
  const open = still ? 1 : back(span(sinceMs, 0, 260))
  g.translate(160, 106 + 200 * (1 - open))
  g.rotate(-0.012 * open)
  // The paper: yellowed, one corner eaten.
  const paper = () => {
    g.beginPath()
    for (const [x, y] of [[-150, -98], [-60, -101], [40, -98], [118, -100], [116, -88], [127, -84], [124, -72], [138, -68], [137, -56], [150, -52], [148, 20], [151, 98], [40, 101], [-70, 98], [-151, 100], [-148, 10]]) g.lineTo(x, y)
    g.closePath()
  }
  paper()
  g.fillStyle = '#e3cd98'
  g.fill()
  g.save()
  g.clip()
  g.strokeStyle = 'rgb(122 74 34 / 0.35)'
  g.lineWidth = 4
  g.beginPath()
  g.arc(108, 70, 20, 0.4, 5.9)
  g.stroke()
  oval(g, -118, 82, 30, 12, 'rgb(150 104 52 / 0.16)')
  g.fillStyle = 'rgb(120 82 40 / 0.13)'
  g.fillRect(-52, -110, 2, 220)
  g.fillRect(50, -110, 2, 220)
  g.restore()
  paper()
  g.strokeStyle = '#8a6335'
  g.lineWidth = 2
  g.stroke()

  const { at, cell } = placeMap(maze, leg, 236, 158)
  const lines: [number, number][][] = [
    [[maze.start.x, maze.start.y], ...maze.junctions.map((j): [number, number] => [j.x, j.y]), [maze.goal.x, maze.goal.y]],
    ...maze.branches.map((b): [number, number][] => [[maze.junctions[b.from].x, maze.junctions[b.from].y], ...b.way]),
  ]
  g.lineCap = g.lineJoin = 'round'
  // One ink for every way: which one is right has to be read, not seen.
  for (const [wide, colour] of [[Math.min(13, cell * 0.44), '#4a3018'], [Math.min(8, cell * 0.27), '#f6e8c2']] as const) {
    g.strokeStyle = colour
    g.lineWidth = wide
    for (const line of lines) {
      g.beginPath()
      for (const [x, y] of line) g.lineTo(...at(x, y))
      g.stroke()
    }
  }
  g.strokeStyle = '#b3202c'
  g.lineWidth = 3
  for (const b of maze.branches) {
    const [x, y] = at(...b.way[b.way.length - 1])
    g.beginPath()
    g.moveTo(x - 5, y - 5)
    g.lineTo(x + 5, y + 5)
    g.moveTo(x + 5, y - 5)
    g.lineTo(x - 5, y + 5)
    g.stroke()
  }
  const [gx, gy] = at(maze.goal.x, maze.goal.y)
  drawJuice(g, gx, gy + 9, 1.1)
  const [hx, hy] = at(maze.junctions[leg].x, maze.junctions[leg].y)
  const pulse = still ? 0 : (sinceMs % 700) / 700
  g.strokeStyle = `rgb(28 122 62 / ${1 - pulse})`
  g.lineWidth = 2
  g.beginPath()
  g.arc(hx, hy, 6 + pulse * 9, 0, 7)
  g.stroke()
  oval(g, hx, hy, 6.5, 6.5, '#f6e8c2')
  oval(g, hx, hy, 5, 5, '#1c7a3e')
  g.restore()
}
