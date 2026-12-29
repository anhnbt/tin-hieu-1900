import { LIVES, RESUME_GRACE_MS, STEP_MS } from './config'
import { JUNCTIONS, makeMaze, type Dir, type Maze } from './maze'
import { makeRng } from './rng'

/** The ride on the ostrich: two lanes, five junctions, one map, and a bird that gets tired. */
export const LEGS = JUNCTIONS + 1
export const LEG_MS = 8000
const ROW_AT = [2600, 4150, 5700, 7100]
const LEAD_MS = [2600, 2450, 2300, 2150, 2000, 1900]
export const RUN = {
  gem: 50, right: 100, finish: 500, perLife: 300, perStamina: 3,
  full: 100, map: 8, bump: 10, leg: 5, melon: 15, idle: 3, idleAfterMs: 4000,
  mapMs: 3000, turnMs: 1100, deadEndMs: 2800, tiredMs: 2400,
  /** The legs race before the road moves again. */
  windupMs: 620,
  /** A press this soon after stopping was meant for the road, not for the junction. */
  deafMs: 500,
  skipAfterMs: 500,
}
export type Obstacle = 'bamboo' | 'hive' | 'camel'
export const BUMP_MS: Record<Obstacle, number> = { bamboo: 1800, hive: 1800, camel: 8220 }

export type Lane = -1 | 1
export type RunAction = Dir | 'map'
export interface Row {
  at: number
  lead: number
  block: Lane | null
  kind: Obstacle
  gem: Lane | null
  melon: Lane | null
  practice: boolean
}
export type RunStatus = 'running' | 'hit' | 'junction' | 'map' | 'turning' | 'deadEnd' | 'tired' | 'dead' | 'spent' | 'finished'
export type RunEvent =
  | { type: 'bump'; kind: Obstacle; practice: boolean; lives: number }
  | { type: 'gem' | 'melon' | 'mapOpen' | 'mapShut' | 'noWay' | 'deadEndLeft' | 'tired' }
  | { type: 'junction' | 'rightWay' | 'leg'; index: number }
  | { type: 'deadEnd'; lives: number }

export interface Run {
  readonly opts: { seed: number; delayMs: number }
  readonly maze: Maze
  readonly legs: Row[][]
  timeMs: number
  leg: number
  /** How far along this leg. Stands still unless he runs. */
  legMs: number
  nextRow: number
  status: RunStatus
  /** Time in this status, and how long it lasts if it ends by itself. */
  sinceMs: number
  lastsMs: number
  lane: Lane
  lives: number
  stamina: number
  score: number
  /** The way just taken, and the kind just met: for the picture. */
  way: Dir
  met: Obstacle
  /** Presses on their way down the line. */
  line: { action: RunAction; at: number }[]
  /** @internal */
  idleMs: number
  /** @internal */
  deaf: boolean
  /** @internal */
  safeUntil: number
}

function makeLegs(seed: number): Row[][] {
  const rng = makeRng(seed)
  const lane = (): Lane => (rng() < 0.5 ? -1 : 1)
  const kinds: Obstacle[] = ['bamboo', 'hive', 'bamboo', 'camel', 'hive', 'bamboo']
  let n = 0
  return LEAD_MS.map((lead, leg) => {
    const melonAt = leg % 2 ? Math.floor(rng() * ROW_AT.length) : -1
    return ROW_AT.map((at, i): Row => {
      const practice = leg === 0 && i < 2
      // He starts on the right: first the way over is taught, then the way back.
      const block = practice ? (i ? -1 : 1) : i !== melonAt && rng() < 0.8 ? lane() : null
      const treat = block ? -block as Lane : lane()
      const kind = block && !practice ? kinds[n++ % kinds.length] : 'bamboo'
      return { at, lead, block, kind, practice, melon: i === melonAt ? treat : null, gem: i !== melonAt && !practice && (!block || rng() < 0.5) ? treat : null }
    })
  })
}

export function createRun(opts: { seed: number; delayMs: number }): Run {
  return {
    opts, maze: makeMaze(opts.seed), legs: makeLegs(opts.seed),
    timeMs: 0, leg: 0, legMs: 0, nextRow: 0,
    status: 'running', sinceMs: 0, lastsMs: Infinity,
    lane: 1, lives: LIVES, stamina: RUN.full, score: 0, way: 'up', met: 'bamboo',
    line: [], idleMs: 0, deaf: false, safeUntil: 0,
  }
}

/** Where he will be once the line has delivered everything. */
export const laneToBe = (r: Run): Lane => {
  const last = r.status === 'running' ? r.line.at(-1)?.action : undefined
  return last === 'left' ? -1 : last === 'right' ? 1 : r.lane
}

export function forgetPresses(r: Run): void {
  r.line = []
  r.safeUntil = r.timeMs + r.opts.delayMs + RESUME_GRACE_MS
}

function enter(r: Run, status: RunStatus, lasts = Infinity): void {
  r.status = status
  r.sinceMs = 0
  r.lastsMs = lasts
  r.line = []
}
function tire(r: Run, by: number): void {
  r.stamina = Math.max(0, r.stamina - by)
}
function lieDown(r: Run, events: RunEvent[]): void {
  enter(r, 'tired', RUN.tiredMs)
  events.push({ type: 'tired' })
}

/** Moves the run on by exactly one STEP_MS. `null` is a key that means nothing here. */
export function stepRun(r: Run, presses: (RunAction | null)[]): RunEvent[] {
  if (r.status === 'dead' || r.status === 'spent' || r.status === 'finished') return []
  const events: RunEvent[] = []
  for (const p of presses) take(r, p, events)
  r.timeMs += STEP_MS
  r.sinceMs += STEP_MS
  while (r.line.length && r.line[0].at <= r.timeMs) receive(r, r.line.shift()!.action, events)
  if (r.status === 'running') runOn(r, events)
  else if (r.status === 'junction') {
    r.idleMs += STEP_MS
    const late = r.idleMs - RUN.idleAfterMs
    if (late > 0 && late % 1000 === 0) tire(r, RUN.idle)
    if (!r.stamina) lieDown(r, events)
  } else if (r.sinceMs >= r.lastsMs) goOn(r, events)
  return events
}

/** What a press does before it enters the line. */
function take(r: Run, action: RunAction | null, events: RunEvent[]): void {
  if (r.status === 'map') {
    if (r.sinceMs >= RUN.skipAfterMs) shutMap(r, events)
  } else if (r.status === 'hit') {
    if (r.sinceMs >= RUN.skipAfterMs) r.lastsMs = Math.min(r.lastsMs, r.sinceMs + RUN.windupMs)
  } else if (action && ((r.status === 'running' && (action === 'left' || action === 'right')) || (r.status === 'junction' && !(r.deaf && r.sinceMs < RUN.deafMs)))) {
    r.line.push({ action, at: r.timeMs + r.opts.delayMs })
  }
}

function receive(r: Run, action: RunAction, events: RunEvent[]): void {
  if (r.status === 'running') r.lane = action === 'left' ? -1 : 1
  if (r.status !== 'junction') return
  if (action === 'map') {
    tire(r, RUN.map)
    if (!r.stamina) return lieDown(r, events)
    enter(r, 'map', RUN.mapMs)
    events.push({ type: 'mapOpen' })
    return
  }
  const { exits, correct } = r.maze.junctions[r.leg]
  if (!exits.includes(action)) {
    events.push({ type: 'noWay' })
    return
  }
  r.way = action
  if (action === correct) {
    r.score += RUN.right
    enter(r, 'turning', RUN.turnMs)
    events.push({ type: 'rightWay', index: r.leg })
  } else {
    r.lives--
    enter(r, 'deadEnd', RUN.deadEndMs)
    events.push({ type: 'deadEnd', lives: r.lives })
  }
}

function shutMap(r: Run, events: RunEvent[]): void {
  enter(r, 'junction')
  r.deaf = false
  events.push({ type: 'mapShut' })
}

/** The end of whatever ends by itself. */
function goOn(r: Run, events: RunEvent[]): void {
  if (r.status === 'map') return shutMap(r, events)
  if (r.status === 'tired') return enter(r, 'spent')
  if (r.lives === 0) return enter(r, 'dead')
  if (!r.stamina) return lieDown(r, events)
  if (r.status === 'deadEnd') {
    enter(r, 'junction')
    r.idleMs = 0
    r.deaf = true
    events.push({ type: 'deadEndLeft' })
    return
  }
  if (r.status === 'turning') {
    r.leg++
    r.legMs = r.nextRow = 0
    events.push({ type: 'leg', index: r.leg })
  }
  enter(r, 'running')
}

function runOn(r: Run, events: RunEvent[]): void {
  r.legMs += STEP_MS
  const row: Row | undefined = r.legs[r.leg][r.nextRow]
  if (row && r.legMs >= row.at) {
    r.nextRow++
    if (row.gem === r.lane) {
      r.score += RUN.gem
      events.push({ type: 'gem' })
    }
    if (row.melon === r.lane) {
      r.stamina = Math.min(RUN.full, r.stamina + RUN.melon)
      events.push({ type: 'melon' })
    }
    if (row.block === r.lane && r.timeMs >= r.safeUntil) {
      if (!row.practice) {
        r.lives--
        tire(r, RUN.bump)
      }
      r.met = row.kind
      enter(r, 'hit', BUMP_MS[row.kind])
      events.push({ type: 'bump', kind: row.kind, practice: row.practice, lives: r.lives })
      return
    }
  }
  if (r.legMs < LEG_MS) return
  tire(r, RUN.leg)
  if (r.leg === LEGS - 1) {
    r.score += RUN.finish + RUN.perLife * r.lives + RUN.perStamina * r.stamina
    enter(r, 'finished')
  } else if (!r.stamina) lieDown(r, events)
  else {
    enter(r, 'junction')
    r.idleMs = 0
    r.deaf = true
    events.push({ type: 'junction', index: r.leg })
  }
}
