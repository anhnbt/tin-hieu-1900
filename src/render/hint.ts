import type { Flow } from '../flow'
import type { PhoneKey } from '../input'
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
