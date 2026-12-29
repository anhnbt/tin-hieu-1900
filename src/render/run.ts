import type { SoundName } from '../audio'
import { LIVES } from '../sim/config'
import { laneToBe, LEG_MS, LEGS, RUN, type Obstacle, type Run, type RunStatus } from '../sim/run'
import { drawArt, type ArtId } from './art'
import { BEATS, drawCamel } from './camel'
import { back, easeOut, span } from './ease'
import { drawForest, FEET, onPath, type Crossing } from './forest'
import { drawJuice, drawMap, oval } from './map'
import { createOstrich, GROUND, type Ostrich } from './ostrich'
import { part, sizeOf, type G, type PartId } from './parts'

const [W, H] = [320, 240]
/** How much road goes by in a millisecond, and how much a leg takes up with its junction. */
const PACE = 0.03
const LEG_LONG = LEG_MS * PACE + 70
const LANE = 50
const CUES: [number, SoundName][] = [[BEATS.wake, 'lean'], [BEATS.hit, 'bonk'], [BEATS.wipe + 150, 'lean'], [BEATS.wipe + 1050, 'lean']]

export interface RunView {
  step(r: Run, ms: number): void
  draw(g: G, r: Run, still: boolean): void
  drawGoal(g: G, ms: number, still: boolean): void
}

/** Follows the rules with a body: the rules know lanes and times, this knows weight. */
export function createRunView(play: (name: SoundName) => void): RunView {
  let shown: Run | null = null
  let bird: Ostrich = createOstrich()
  let status: RunStatus = 'running'
  let way = 0
  let view = 0
  let clock = 0

  const base = (r: Run) => r.leg * LEG_LONG
  const filming = (r: Run) => r.status === 'hit' && r.met === 'camel' && r.sinceMs < BEATS.end && r.lastsMs - r.sinceMs > RUN.windupMs
  const drawBird = (g: G, still: boolean) => {
    g.save()
    g.translate(160 - Math.round(still ? 0 : view * 0.87), 0)
    bird.draw(g)
    g.restore()
  }

  return {
    step(r, ms) {
      if (shown !== r) {
        shown = r
        bird = createOstrich()
        status = 'running'
        way = view = 0
      }
      if (status !== r.status) {
        status = r.status
        if (status === 'hit' || status === 'junction' || status === 'tired') {
          bird.waiting = true
          bird.brake()
        }
        if (status === 'turning') bird.hurry()
      }
      if (status === 'hit' && bird.waiting && r.lastsMs - r.sinceMs <= RUN.windupMs) bird.hurry()
      if (status === 'running' && bird.lane !== r.lane) {
        bird.steer(r.lane)
        if (bird.lane === r.lane) play('lean')
      }
      if (filming(r)) for (const [at, name] of CUES) if (r.sinceMs - ms < at && r.sinceMs >= at) play(name)
      bird.step(ms)
      clock += ms
      const goal = base(r) + r.legMs * PACE + (status === 'turning' ? Math.max(0, r.sinceMs - RUN.windupMs) * PACE : 0)
      way = Math.abs(goal - way) > 25 ? goal : way + (goal - way) * Math.min(1, ms / 70)
      view += (bird.lane * 16 - view) * Math.min(1, ms / 260)
    },

    draw(g, r, still) {
      const sway = still ? 0 : view
      if (filming(r)) return drawCamel(g, r.sinceMs, way)
      if (r.status === 'map') return drawMap(g, r, still)
      const { exits } = r.leg < LEGS - 1 ? r.maze.junctions[r.leg] : { exits: null }
      const cross: Crossing | undefined = r.status === 'deadEnd'
        ? { at: way - 2, left: false, up: false, right: false }
        : exits ? { at: base(r) + LEG_MS * PACE + 17, left: exits.includes('left'), up: exits.includes('up'), right: exits.includes('right') } : undefined
      const gone = r.status === 'turning' ? span(r.sinceMs, RUN.windupMs - 100, 480) : 0
      g.save()
      if (!still && r.way !== 'up') g.translate(Math.round((r.way === 'left' ? 1 : -1) * 150 * gone * gone), 0)
      drawForest(g, way, sway, still ? 0 : clock, cross)
      const rowsShown = r.status === 'running' || r.status === 'hit' || r.status === 'tired'
      if (rowsShown) drawRows(g, r, sway, true)
      g.restore()
      if (r.status === 'running') drawGhost(g, r, sway)
      g.save()
      if (r.status === 'tired') {
        // Over he goes, on his side, and bounces once.
        const over = still ? 1 : back(span(r.sinceMs, 500, 420))
        const x = 160 - Math.round(sway * 0.87) + bird.lane * LANE
        g.translate(x, GROUND)
        g.rotate(-bird.lane * 1.35 * over)
        g.translate(-x, -GROUND)
      }
      drawBird(g, still)
      g.restore()
      if (rowsShown) drawRows(g, r, sway, false)
      if (r.status === 'hit' && r.met === 'hive') hiveHat(g, 160 - sway * 0.87 + bird.lane * LANE, r.sinceMs, still)

      const dark = Math.max(
        r.status === 'turning' ? span(r.sinceMs, 780, 280) : 0,
        r.status === 'deadEnd' ? Math.max(1 - span(r.sinceMs, 80, 320), span(r.sinceMs, RUN.deadEndMs - 260, 260)) : 0,
        r.status === 'running' ? 1 - span(r.legMs, 0, 320) : 0,
      )
      if (dark > 0) {
        g.fillStyle = `rgb(8 18 18 / ${dark})`
        g.fillRect(-8, -8, W + 16, H + 16)
      }
      for (let i = 0; i < LIVES; i++) drawArt(g, i < r.lives ? 'life' : 'lifeLost', 18 + i * 22, 7)
      drawStrength(g, r, still ? 0 : clock)
    },

    drawGoal(g, ms, still) {
      drawForest(g, way, 0, still ? 0 : ms)
      drawJuice(g, 160 - bird.lane * 45, 196, 2.2)
      drawBird(g, true)
    },
  }

  function drawRows(g: G, r: Run, sway: number, front: boolean): void {
    const rows = r.legs[r.leg]
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i]
      const left = row.at - r.legMs
      const far = base(r) + row.at * PACE + FEET - way
      if (left > row.lead || far < 4.6 || (far > FEET) !== front) continue
      g.save()
      g.globalAlpha = Math.min(1, (row.lead - left) / 220)
      if (row.block) {
        const p = ahead(far, row.block, sway)
        drawObstacle(g, row.kind, p.x, p.y, p.s, clock)
      }
      // What he picked up is gone.
      const kept = i >= r.nextRow || (row.gem ?? row.melon) !== r.lane
      const treat = row.gem ?? row.melon
      if (treat && kept) {
        const p = ahead(far, treat, sway)
        if (row.gem) drawArt(g, `gold${Math.floor(clock / 110) % 4}` as ArtId, p.x, p.y - 26 * p.s, p.s)
        else drawMelon(g, p.x, p.y, p.s)
      }
      g.restore()
    }
  }
}

/** Far things are drawn larger and further apart than they are: the player must choose while they are far. */
function ahead(far: number, lane: number, sway: number): { x: number; y: number; s: number } {
  const p = onPath(far, 0, sway)
  return { x: p.x + lane * Math.max(LANE * p.s, 15), y: p.y, s: p.s * (1 + 1.3 * Math.max(0, 1 - p.s)) }
}

function drawGhost(g: G, r: Run, sway: number): void {
  const lane = laneToBe(r)
  if (lane === r.lane) return
  // Where he will be once the line has delivered.
  g.strokeStyle = '#f4e3a8'
  g.lineWidth = 2
  g.setLineDash([5, 4])
  g.beginPath()
  g.ellipse(160 - sway * 0.87 + lane * LANE, GROUND - 2, 30, 8, 0, 0, 7)
  g.stroke()
  g.setLineDash([])
}


/** Stand-ins until the pictures are drawn. Orange-red at the foot always means: not here. */
function drawObstacle(g: G, kind: Obstacle, x: number, y: number, s: number, ms: number): void {
  oval(g, x, y, 42 * s, 9 * s, '#e2512b')
  oval(g, x, y, 37 * s, 7 * s, '#3a1d16')
  if (kind === 'camel') {
    const id: PartId = 'camelSleep'
    part(g, id, x, y + 4 * s, 0.5, 1, 0, (92 * s) / sizeOf(id)[0])
  } else if (kind === 'bamboo') {
    const id: PartId = s > 0.55 ? 'bamboo2' : 'bamboo5'
    for (const k of [-1, 1, 0]) part(g, id, x + k * 17 * s, y + (k ? 0 : 3) * s, 0.5, 1, k * 0.22, (62 * s) / sizeOf(id)[0])
  } else {
    drawHive(g, x, y - 30 * s, s)
    bees(g, x, y - 34 * s, s, ms)
  }
}
function drawHive(g: G, x: number, y: number, s: number): void {
  for (const [dy, rx] of [[-26, 13], [-14, 21], [0, 26], [14, 22], [25, 13]] as const) {
    oval(g, x, y + dy * s, (rx + 2) * s, 10 * s, '#4a2814')
    oval(g, x, y + dy * s, rx * s, 8 * s, '#b9793a')
    oval(g, x - rx * 0.3 * s, y + (dy - 2) * s, rx * 0.5 * s, 3 * s, '#d99c55')
  }
  oval(g, x, y + 8 * s, 7 * s, 6 * s, '#2a140a')
}
function bees(g: G, x: number, y: number, s: number, ms: number): void {
  for (let i = 0; i < 6; i++) {
    const a = ms / (150 + i * 17) + i * 1.9
    const [bx, by] = [Math.round(x + Math.cos(a) * (28 + i * 3) * s), Math.round(y + Math.sin(a * 1.3) * 24 * s)]
    const n = Math.max(1, Math.round(4 * s))
    g.fillStyle = '#241a10'
    g.fillRect(bx, by, n + 1, n)
    g.fillStyle = '#e9e4d0'
    g.fillRect(bx, by - 1, n, 1)
  }
}
function hiveHat(g: G, x: number, ms: number, still: boolean): void {
  const drop = still ? 0 : 60 * (1 - easeOut(span(ms, 0, 160)))
  const shake = still ? 0 : Math.sin(ms / 28) * 2
  drawHive(g, x - 17 + shake, 96 - drop, 0.85)
  if (!still) bees(g, x - 17, 96, 1.2, ms * 1.6)
}
function drawMelon(g: G, x: number, y: number, s: number): void {
  oval(g, x, y, 24 * s, 5 * s, 'rgb(6 14 14 / 0.5)')
  oval(g, x, y - 16 * s, 24 * s, 18 * s, '#143a1c')
  oval(g, x, y - 16 * s, 22 * s, 16 * s, '#3f8f3a')
  g.strokeStyle = '#1d5a26'
  g.lineWidth = Math.max(1, 3 * s)
  for (const k of [-13, 0, 13]) {
    g.beginPath()
    g.ellipse(x, y - 16 * s, Math.abs(k * s) || 0.1, 16 * s, 0, k < 0 ? 1.57 : -1.57, k < 0 ? 4.71 : 1.57)
    g.stroke()
  }
  oval(g, x - 8 * s, y - 24 * s, 5 * s, 3 * s, '#9fd48a')
}

/** A ring that empties around his face. */
function drawStrength(g: G, r: Run, ms: number): void {
  const [x, y] = [297, 66]
  const share = r.stamina / RUN.full
  const low = share <= 0.3
  const beat = low ? 1 + 0.06 * Math.sin(ms / 110) : 1
  oval(g, x, y, 18 * beat, 18 * beat, 'rgb(8 18 18 / 0.75)')
  g.lineWidth = 4
  g.strokeStyle = '#3a4a44'
  g.beginPath()
  g.arc(x, y, 15.5 * beat, 0, 7)
  g.stroke()
  g.strokeStyle = low ? '#e0574a' : share < 0.6 ? '#d8c58a' : '#7fce8d'
  g.beginPath()
  g.arc(x, y, 15.5 * beat, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share)
  g.stroke()
  g.save()
  g.beginPath()
  g.arc(x, y, 12.5, 0, 7)
  g.clip()
  part(g, 'birdHead', x - 1, y + 2, 108 / 162, 24 / 115, low ? 0.35 : 0, 0.55)
  g.restore()
}
