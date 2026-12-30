import { LIVES, RESUME_GRACE_MS, STEP_MS } from './config'
import { makeRng } from './rng'

/** The climb to the aerial: three ropes, he climbs by himself, the player swings him from rope to rope. */
export type Rope = 0 | 1 | 2
export type Foe = 'monkey' | 'fruit' | 'snake'
export type Hop = 'left' | 'right'

export const CLIMB = {
  topMs: 52000, gem: 50, finish: 500, perLife: 300,
  startMs: 2600, gapFrom: 1950, gapTo: 1350, leadFrom: 2700, leadTo: 2000,
  /** Nothing hangs in the last stretch: there he sees the moon. */
  clearMs: 3200,
  hitMs: 2700,
  /** The end of a blow: both hands back on the rope. */
  catchMs: 450,
  skipAfterMs: 500,
}

export interface ClimbRow {
  at: number
  lead: number
  blocks: { rope: Rope; kind: Foe }[]
  gem: Rope | null
  practice: boolean
}
export type ClimbStatus = 'climbing' | 'hit' | 'dead' | 'finished'
export type ClimbEvent =
  | { type: 'hop'; rope: Rope }
  | { type: 'jewel' | 'high' }
  | { type: 'thud'; kind: Foe; practice: boolean; lives: number }

export interface Climb {
  readonly opts: { seed: number; delayMs: number }
  readonly rows: ClimbRow[]
  status: ClimbStatus
  timeMs: number
  /** How far up he is, in ms of undisturbed climbing. */
  upMs: number
  sinceMs: number
  lastsMs: number
  nextRow: number
  rope: Rope
  lives: number
  score: number
  met: Foe
  blows: number
  line: { action: Hop; at: number }[]
  /** @internal */
  safeUntil: number
}

function makeRows(seed: number): ClimbRow[] {
  const rng = makeRng(seed)
  const pick = <T>(all: T[]): T => all[Math.floor(rng() * all.length)]
  const kinds: Foe[] = ['monkey', 'fruit', 'snake']
  let n = Math.floor(rng() * 3)
  const rows: ClimbRow[] = []
  const end = CLIMB.topMs - CLIMB.clearMs
  /** Where somebody who dodges everything would be. */
  let safe: Rope = 1
  for (let at = CLIMB.startMs; at < end;) {
    const share = at / end
    const practice = rows.length < 2
    const others = ([0, 1, 2] as Rope[]).filter((r) => r !== safe)
    // Mostly right where he is: hanging still must not be the way up.
    const first: Rope = practice || rng() < 0.75 ? safe : pick(others)
    const free: Rope[] = ([0, 1, 2] as Rope[]).filter((r) => r !== first)
    const next: Rope = free.includes(safe) ? safe : pick(free.filter((r) => Math.abs(r - safe) === 1))
    const second = !practice && rng() < 0.15 + 0.5 * share ? free.find((r) => r !== next)! : null
    const kind = practice ? kinds[rows.length] : kinds[n++ % 3]
    rows.push({
      at, practice, lead: Math.round(CLIMB.leadFrom + (CLIMB.leadTo - CLIMB.leadFrom) * share),
      blocks: [{ rope: first, kind }, ...(second === null ? [] : [{ rope: second, kind: kinds[n++ % 3] }])],
      gem: !practice && rng() < 0.6 ? next : null,
    })
    safe = next
    at += Math.round((CLIMB.gapFrom + (CLIMB.gapTo - CLIMB.gapFrom) * share) / STEP_MS) * STEP_MS
  }
  return rows
}

export function createClimb(opts: { seed: number; delayMs: number }): Climb {
  return {
    opts, rows: makeRows(opts.seed), status: 'climbing', timeMs: 0, upMs: 0, sinceMs: 0, lastsMs: Infinity, nextRow: 0,
    rope: 1, lives: LIVES, score: 0, met: 'monkey', blows: 0, line: [], safeUntil: 0,
  }
}

const hop = (rope: Rope, action: Hop): Rope => Math.min(2, Math.max(0, rope + (action === 'left' ? -1 : 1))) as Rope

/** Where he will hang once the line has delivered everything. */
export const ropeToBe = (c: Climb): Rope => c.line.reduce((rope, { action }) => hop(rope, action), c.rope)

export function forgetHops(c: Climb): void {
  c.line = []
  c.safeUntil = c.timeMs + c.opts.delayMs + RESUME_GRACE_MS
}

/** Moves the climb on by exactly one STEP_MS. `null` is a key that means nothing here. */
export function stepClimb(c: Climb, presses: (Hop | null)[]): ClimbEvent[] {
  if (c.status === 'dead' || c.status === 'finished') return []
  const events: ClimbEvent[] = []
  for (const action of presses) {
    if (c.status === 'hit') {
      if (c.sinceMs >= CLIMB.skipAfterMs) c.lastsMs = Math.min(c.lastsMs, c.sinceMs + CLIMB.catchMs)
    } else if (action) c.line.push({ action, at: c.timeMs + c.opts.delayMs })
  }
  c.timeMs += STEP_MS
  c.sinceMs += STEP_MS
  if (c.status === 'hit') {
    if (c.sinceMs >= c.lastsMs) {
      c.status = c.lives ? 'climbing' : 'dead'
      c.sinceMs = 0
    }
    return events
  }
  while (c.line.length && c.line[0].at <= c.timeMs) {
    const to = hop(c.rope, c.line.shift()!.action)
    if (to === c.rope) continue
    c.rope = to
    events.push({ type: 'hop', rope: to })
  }
  c.upMs += STEP_MS
  if (c.upMs === CLIMB.topMs - CLIMB.clearMs) events.push({ type: 'high' })
  const row: ClimbRow | undefined = c.rows[c.nextRow]
  if (row && c.upMs >= row.at) {
    c.nextRow++
    if (row.gem === c.rope) {
      c.score += CLIMB.gem
      events.push({ type: 'jewel' })
    }
    const foe = row.blocks.find((b) => b.rope === c.rope)
    if (foe && c.timeMs >= c.safeUntil) {
      if (!row.practice) c.lives--
      c.met = foe.kind
      c.blows++
      c.status = 'hit'
      c.sinceMs = 0
      c.lastsMs = CLIMB.hitMs
      c.line = []
      events.push({ type: 'thud', kind: foe.kind, practice: row.practice, lives: c.lives })
    }
  }
  if (c.status === 'climbing' && c.upMs >= CLIMB.topMs) {
    c.status = 'finished'
    c.score += CLIMB.finish + CLIMB.perLife * c.lives
  }
  return events
}
