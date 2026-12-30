import type { Flow } from '../flow'
import type { PhoneKey } from '../input'
import { ropeToBe } from '../sim/climb'
import { HINT_MS } from '../sim/config'
import type { ObstacleKind } from '../sim/track'

const KEY: Record<ObstacleKind, PhoneKey> = { left: '6', right: '4', top: '8' }

/** The key to press now for a practice obstacle, early enough for the line's delay. */
export function hintKey(f: Flow): PhoneKey | null {
  const { ride } = f
  if (f.scene !== 'RIDING' || ride?.status !== 'riding') return null
  for (const item of ride.track.items.filter((i) => i.practice)) {
    const pressBy = item.at - ride.opts.delayMs
    const kind = item.kind as ObstacleKind
    if (ride.trackMs >= pressBy - HINT_MS && ride.trackMs < pressBy && f.hints.includes(kind)) return KEY[kind]
  }
  return null
}

const WAY_KEY = { left: '4', up: '2', right: '6' } as const

/** Every key worth pressing now, for the phone to light up. */
export function litKeys(f: Flow): PhoneKey[] {
  if (f.scene === 'MENU') return ['1', '2', '3']
  if (f.scene === 'CLIMBING' && !f.paused) {
    const c = f.climb!
    const row = c.rows[c.nextRow]
    const wait = row ? row.at - c.opts.delayMs - c.upMs : 0
    const near = c.status === 'climbing' && row?.practice && wait >= 0 && wait <= 1300 && row.blocks.some((b) => b.rope === ropeToBe(c))
    return near ? (['4', '6'] as PhoneKey[]).filter((k) => ropeToBe(c) !== (k === '4' ? 0 : 2)) : []
  }
  const { run } = f
  if (f.scene !== 'RUNNING' || !run || f.paused) {
    const key = hintKey(f)
    return key ? [key] : []
  }
  if (run.status === 'junction') return [...run.maze.junctions[run.leg].exits.map((d) => WAY_KEY[d]), '0']
  const row = run.legs[run.leg][run.nextRow]
  const wait = row ? row.at - run.opts.delayMs - run.legMs : 0
  if (run.status !== 'running' || !row?.practice || row.block !== run.lane || wait < 0 || wait > 1300) return []
  return [row.block > 0 ? '4' : '6']
}
