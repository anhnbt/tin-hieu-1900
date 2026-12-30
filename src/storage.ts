import { DELAYS, type DelayId } from './sim/config'
import type { ObstacleKind } from './sim/track'

export const SAVE_KEY = 'tin-hieu-1900.v1'

export interface Save {
  best: Record<DelayId, number>
  /** Records on the ostrich. */
  bestRun: Record<DelayId, number>
  /** Records on the ropes. */
  bestClimb: Record<DelayId, number>
  /** Obstacles the player has dodged before: no more key hints for these. */
  learned: ObstacleKind[]
  delay: DelayId
  muted: boolean
  pressOnce: boolean
  /** The delay of the old days is offered only once. */
  invited: boolean
}

export const DEFAULT_SAVE = (): Save => ({
  best: { cable: 0, phone: 0, busy: 0 },
  bestRun: { cable: 0, phone: 0, busy: 0 },
  bestClimb: { cable: 0, phone: 0, busy: 0 },
  learned: [],
  delay: 'cable',
  muted: false,
  pressOnce: false,
  invited: false,
})

const KINDS: ObstacleKind[] = ['left', 'right', 'top']
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** Never throws: anything missing, broken or blocked falls back to the default. */
export function loadSave(store?: Storage): Save {
  const save = DEFAULT_SAVE()
  let raw: unknown
  try {
    raw = JSON.parse((store ?? window.localStorage).getItem(SAVE_KEY) ?? 'null')
  } catch {
    return save
  }
  if (!isRecord(raw)) return save
  for (const game of ['best', 'bestRun', 'bestClimb'] as const) {
    const kept = raw[game]
    if (!isRecord(kept)) continue
    for (const id of Object.keys(DELAYS) as DelayId[]) {
      const n = kept[id]
      if (typeof n === 'number' && Number.isFinite(n) && n > 0) save[game][id] = n
    }
  }
  const { learned, delay } = raw
  if (Array.isArray(learned)) save.learned = KINDS.filter((k) => learned.includes(k))
  if (typeof delay === 'string' && Object.hasOwn(DELAYS, delay)) save.delay = delay as DelayId
  save.muted = raw.muted === true
  save.pressOnce = raw.pressOnce === true
  save.invited = raw.invited === true
  return save
}

/** Never throws: a game that cannot save is still a game. */
export function writeSave(save: Save, store?: Storage): void {
  try {
    ;(store ?? window.localStorage).setItem(SAVE_KEY, JSON.stringify(save))
  } catch {
    // Private mode or a full store: the record lasts until the page closes.
  }
}
