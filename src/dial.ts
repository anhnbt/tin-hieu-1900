import type { PhoneKey } from './input'
import { STEP_MS } from './sim/config'

export interface DialCue {
  down?: PhoneKey
  up?: PhoneKey
  ring?: true
}

const PRESS_MS = 180
const KEYS: [number, PhoneKey][] = [[0, '1'], [250, '9'], [500, '0'], [750, '0']]
const CUES: [number, DialCue][] = [
  ...KEYS.flatMap(([t, k]): [number, DialCue][] => [[t, { down: k }], [t + PRESS_MS, { up: k }]]),
  [1100, { ring: true }],
  [1800, { ring: true }],
]

/** The digits dialled so far, for the tv to show. */
export const dialled = (sceneMs: number): string => KEYS.filter(([t]) => t < sceneMs).map(([, k]) => k).join(' ')

/** What the phone does by itself in the step that brings the dialling scene to `sceneMs`. */
export function dialCue(sceneMs: number): DialCue | undefined {
  return CUES.find(([t]) => t === sceneMs - STEP_MS)?.[1]
}
