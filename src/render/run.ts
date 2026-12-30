import type { SoundName } from '../audio'
import { LIVES, TIMING } from '../sim/config'
import { laneToBe, legLength, LEGS, RUN, type Obstacle, type Run, type RunEvent, type RunStatus } from '../sim/run'
import { drawArt, type ArtId } from './art'
import { BEATS, drawCamel } from './camel'
import { back, easeOut, span } from './ease'
import { drawForest, FEET, onPath, type Crossing } from './forest'
import { CUTS, drawFilm } from './films'
import { drawMap, oval } from './map'
import { createOstrich, GROUND, type Ostrich } from './ostrich'
import { PACE, paceAt, roadAt } from './road'
import { part, sizeOf, type G, type PartId } from './parts'

const [W, H] = [320, 240]
const LANE = 50
const CUES: [number, SoundName][] = [[BEATS.wake, 'lean'], [BEATS.hit, 'bonk'], [BEATS.wipe + 150, 'lean'], [BEATS.wipe + 1050, 'lean']]

export interface RunView {
  onEvent(e: RunEvent, r: Run): void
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

  const base = (r: Run) => { let far = 0; for (let i = 0; i < r.leg; i++) far += roadAt(i, legLength(i)) + 70; return far }
  const newBird = () => {
    bird = createOstrich()
    bird.onStep = (loud) => play(loud < 1 || bird.rush > 1.25 ? 'stepFast' : 'step')
  }
  const filming = (r: Run) => r.status === 'hit' && r.met === 'camel' && r.sinceMs < BEATS.end && r.lastsMs - r.sinceMs > RUN.windupMs
  const drawBird = (g: G, still: boolean) => {
    g.save()
    g.translate(160 - Math.round(still ? 0 : view * 0.87), 0)
    bird.draw(g)
    g.restore()
  }

  return {
    onEvent(e, r) {
      if (e.type === 'beat') {
        if (e.beat === 'glare' || e.beat === 'snatch' || e.beat === 'giveBack') bird.act(e.beat)
        if (e.beat === 'quarrel') bird.act(r.opts.seed % 2 ? 'peck' : 'glare')
        if (e.beat === 'glare' || e.beat === 'quarrel') play('squawk')
        if (e.beat === 'snatch') play('gulp')
        if (e.beat === 'boar') play('squeal')
        if (e.beat === 'rush') play('squawk')
      }
      if (e.type === 'bump') {
        if (e.kind === 'bamboo') play('boing')
        if (e.kind === 'boar') play('squeal')
      }
      if (e.type === 'deadEnd' || e.type === 'junction') play('pant')
      if (e.type === 'tired') play('squawk')
      if (e.type === 'melon') play('gulp')
    },
    step(r, ms) {
      if (shown !== r) {
        shown = r
        newBird()
        status = r.status
        if (status === 'intro') bird.stand()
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
      if ((status === 'hit' || status === 'intro') && bird.waiting && r.lastsMs - r.sinceMs <= RUN.windupMs) bird.hurry()
      if (status === 'running' && bird.lane !== r.lane) {
        bird.steer(r.lane)
        if (bird.lane === r.lane) play('lean')
      }
      // Whoever is to blame, it is never him.
      const reached = (at: number) => r.sinceMs - ms < at && r.sinceMs >= at
      if (status === 'hit' && r.met !== 'camel') {
        if (r.met === 'hive' && r.ending) { if (reached(700)) { bird.act('peck'); play('gulp') } }
        else if (reached(r.met === 'bamboo' ? 1450 : 1150)) { bird.act('glare'); play('squawk') }
        if (r.met === 'bamboo' && reached(1400)) play('bonk')
      }
      if (status === 'deadEnd' && reached(700)) { bird.act('glare'); play('squawk') }
      bird.rush = status === 'running' ? 1 + (paceAt(r.leg, r.legMs) - 1) * 0.75 : 1
      if (filming(r)) for (const [at, name] of CUES) if (r.sinceMs - ms < at && r.sinceMs >= at) play(r.ending && name === 'bonk' ? 'kiss' : name)
      bird.step(ms)
      clock += ms
      const goal = base(r) + roadAt(r.leg, r.legMs) + (status === 'turning' ? Math.max(0, r.sinceMs - RUN.windupMs) * PACE : 0)
      way = Math.abs(goal - way) > 25 ? goal : way + (goal - way) * Math.min(1, ms / 70)
      view += (bird.lane * 16 - view) * Math.min(1, ms / 260)
    },

    draw(g, r, still) {
      const sway = still ? 0 : view
      if (filming(r)) return drawCamel(g, r.sinceMs, way, r.ending === 1)
      if (r.status === 'map') return drawMap(g, r, still)
      const { exits } = r.leg < LEGS - 1 ? r.maze.junctions[r.leg] : { exits: null }
      const cross: Crossing | undefined = r.status === 'deadEnd'
        ? { at: way - 2, left: false, up: false, right: false }
        : exits ? { at: base(r) + roadAt(r.leg, legLength(r.leg)) + 17, left: exits.includes('left'), up: exits.includes('up'), right: exits.includes('right') } : undefined
      const gone = r.status === 'turning' ? span(r.sinceMs, RUN.windupMs - 100, 480) : 0
      g.save()
      if (!still && r.way !== 'up') g.translate(Math.round((r.way === 'left' ? 1 : -1) * 150 * gone * gone), 0)
      drawForest(g, way, sway, still ? 0 : clock, cross)
      const rowsShown = r.status === 'running' || r.status === 'hit' || r.status === 'tired'
      if (rowsShown) drawRows(g, r, sway, true, still)
      g.restore()
      if (r.status === 'running') drawGhost(g, r, sway)
      const x = 160 - Math.round(sway * 0.87) + bird.lane * LANE
      if (r.status === 'hit' && r.met === 'bamboo' && r.ending && r.sinceMs > 500) {
        part(g, 'trousers', x + bird.lane * 52, GROUND + 4, 0.35, 1, still ? 0 : Math.sin(r.sinceMs / 120) * 0.05, bird.lane)
      }
      if (!drawFilm(g, r, x, way, still)) {
        g.save()
        if (r.status === 'hit' && !still) comeBack(g, r)
        drawBird(g, still)
        g.restore()
      }
      const closeUp = r.status === 'hit' && r.met === 'hive' && r.ending === 1 && r.sinceMs >= CUTS.honey && r.lastsMs - r.sinceMs > RUN.windupMs
      if (rowsShown && !closeUp) drawRows(g, r, sway, false, still)
      const carried = r.status === 'hit' && r.met === 'boar' && !r.ending && r.lastsMs - r.sinceMs > RUN.windupMs
      const fast = r.status === 'running' ? paceAt(r.leg, r.legMs) - 1 : carried ? 1 : 0
      if (fast > 0.15 && !still) streaks(g, clock, fast)
      if (r.status === 'hit' && r.met === 'hive' && !closeUp && !still) bees(g, x - 12, 92, 1.3, r.sinceMs * 1.6)

      const dark = Math.max(
        r.status === 'turning' ? span(r.sinceMs, 780, 280) : 0,
        r.status === 'deadEnd' ? Math.max(1 - span(r.sinceMs, 80, 320), span(r.sinceMs, RUN.deadEndMs - 260, 260)) : 0,
        r.status === 'intro' ? 1 - span(r.sinceMs, 0, 320) : r.status === 'running' && r.leg ? 1 - span(r.legMs, 0, 320) : 0,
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
      drawBird(g, true)
      const x = 160 - bird.lane * 62
      const [wide, high] = sizeOf('juice')
      const full = 1 - span(ms, TIMING.sip, 700)
      const slurp = !still && full > 0 && full < 1 ? Math.sin(ms / 22) * 1.5 : 0
      const drop = still ? 0 : 140 * (1 - back(span(ms, 100, 420)))
      part(g, 'juiceEmpty', x + slurp, 226 - drop, 0.5, 1)
      // What is left stands at the bottom of the glass; the straw above it stays.
      g.save()
      g.beginPath()
      g.rect(x - wide, 226 - drop - high * 0.76 * full, wide * 2, high)
      g.clip()
      part(g, 'juice', x + slurp, 226 - drop, 0.5, 1)
      g.restore()
    },
  }

  function drawRows(g: G, r: Run, sway: number, front: boolean, still: boolean): void {
    const rows = r.legs[r.leg]
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i]
      const left = row.at - r.legMs
      const far = base(r) + roadAt(r.leg, row.at) + FEET - way
      if (left > row.lead || far < 4.6 || (far > FEET) !== front) continue
      g.save()
      g.globalAlpha = Math.min(1, (row.lead - left) / 220)
      // What is on his head, or under him, no longer lies on the road.
      const taken = r.status === 'hit' && i === r.nextRow - 1 && (row.kind === 'hive' || row.kind === 'boar')
      if (row.block && !taken) {
        const p = ahead(far, row.block, sway)
        if (row.kind === 'boar') drawBoar(g, p, row.block, i < r.nextRow ? 9999 : row.lead - left, clock)
        else drawObstacle(g, row.kind, p.x, p.y, p.s, clock, still)
      }
      // What he picked up is gone.
      const kept = i >= r.nextRow || (row.gem ?? row.melon) !== r.lane
      const treat = row.gem ?? row.melon
      if (treat && kept) {
        const p = ahead(far, treat, sway)
        if (row.gem) drawArt(g, `gold${Math.floor(clock / 110) % 4}` as ArtId, p.x, p.y - 26 * p.s, p.s)
        else part(g, 'melon', p.x, p.y + 2 - Math.abs(Math.sin(clock / 170)) * 5 * p.s, 0.5, 1, 0, p.s)
      }
      g.restore()
    }
  }
}

/** After the boar has had them they come back on foot. */
function comeBack(g: G, r: Run): void {
  if (r.met !== 'boar' || r.ending) return
  const home = easeOut(span(r.lastsMs - r.sinceMs, 0, 620))
  g.translate(-r.lane * 230 * home, home > 0.02 ? -Math.abs(Math.sin(r.sinceMs / 70)) * 9 : 0)
}

function streaks(g: G, ms: number, fast: number): void {
  g.strokeStyle = `rgb(214 232 214 / ${0.35 * fast})`
  g.lineWidth = 2
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2
    const t = ((ms * (0.0022 + (i % 4) * 0.0005) + i * 0.37) % 1) ** 2
    const [near, far] = [120 + t * 90, 135 + t * 130]
    g.beginPath()
    g.moveTo(160 + Math.cos(a) * near, 100 + Math.sin(a) * near * 0.8)
    g.lineTo(160 + Math.cos(a) * far, 100 + Math.sin(a) * far * 0.8)
    g.stroke()
  }
}

/** First the bush shakes, then it comes out on that side and stands in the way. */
function drawBoar(g: G, p: { x: number; y: number; s: number }, side: number, ms: number, clock: number): void {
  const { y } = p
  const s = Math.max(p.s, 0.62)
  oval(g, p.x, y, 42 * s, 9 * s, SHADOW)
  const out = span(ms, 220, 1000)
  const rustle = ms < 700 ? Math.sin(ms / 24) * 4 : 0
  const bush: PartId = s > 0.4 ? 'fern1' : 'fern3'
  // From far out at the side, however far ahead it is: this must not be missed.
  const edge = p.x + side * Math.max(110 * s, 128)
  const x = edge + (p.x - edge) * out
  if (out > 0) {
    // He charges, stands there puzzled, and looks at who is coming.
    const charging = out < 1
    const id: PartId = !charging ? 'boarFront' : Math.sin(clock / 42) > 0 ? 'boarRun1' : 'boarRun2'
    const size = charging ? 0.92 * s : 0.86 * s
    part(g, id, x, y + 2 - (charging ? Math.abs(Math.sin(clock / 42)) * 5 * s : 0), 0.5, 1, 0, charging && side < 0 ? -size : size, size)
  }
  if (ms < 1300) part(g, bush, edge + rustle * s, y + 3 * s, 0.5, 1, rustle * 0.03, Math.max(120 * s, 80) / sizeOf(bush)[0])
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


const SHADOW = 'rgb(8 18 18 / 0.4)'

/** Only a soft shadow at the foot: the thing itself says not here. */
function drawObstacle(g: G, kind: Obstacle, x: number, y: number, s: number, ms: number, still: boolean): void {
  oval(g, x, y, 42 * s, 9 * s, SHADOW)
  if (kind === 'camel') {
    const id: PartId = 'camelSleep'
    part(g, id, x, y + 4 * s, 0.5, 1, 0, (92 * s) / sizeOf(id)[0])
  } else if (kind === 'bamboo') {
    const id: PartId = s > 0.55 ? 'bamboo2' : 'bamboo5'
    const clump = () => { for (const k of [-1, 1, 0]) part(g, id, x + k * 17 * s, y + (k ? 0 : 3) * s, 0.5, 1, k * 0.22, (62 * s) / sizeOf(id)[0]) }
    clump()
    // Lit up, or it would be one more bush of the forest.
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha *= 0.7
    clump()
    g.restore()
  } else if (kind === 'hive') {
    part(g, 'hive', x, y + (still ? 0 : Math.sin(ms / 160) * 1.5 * s), 0.5, 1, 0, s)
    bees(g, x, y - 40 * s, s, ms)
  }
}
function bees(g: G, x: number, y: number, s: number, ms: number): void {
  for (let i = 0; i < 6; i++) {
    const a = ms / (150 + i * 17) + i * 1.9
    const [bx, by] = [Math.round(x + Math.cos(a) * (30 + i * 3) * s), Math.round(y + Math.sin(a * 1.3) * 26 * s)]
    const n = Math.max(1, Math.round(4 * s))
    g.fillStyle = '#e8b93a'
    g.fillRect(bx, by, n + 1, n)
    g.fillStyle = '#241a10'
    g.fillRect(bx + (n >> 1), by, Math.max(1, n >> 1), n)
    g.fillStyle = '#e9e4d0'
    g.fillRect(bx, by - 1, n, 1)
  }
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
