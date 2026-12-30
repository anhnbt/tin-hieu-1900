/** Every number of the design's section 6, in milliseconds unless noted. */
export const STEP_MS = 10

export const SEGMENTS = 5
export const SEGMENT_MS = 11000
export const FORK_WINDOW_MS = 3000
/** How long an item is visible before it arrives, per segment. */
export const LEAD_MS = [2600, 2425, 2250, 2075, 1900]
/** Time between two items, per segment. */
export const GAP_MS = [1800, 1675, 1550, 1425, 1300]
export const GOLD_RATE = 0.3

export const DELAYS = { cable: 0, phone: 400, busy: 750 } as const
export type DelayId = keyof typeof DELAYS

export const MIN_HOLD_MS = 600
export const PRESS_ONCE_MS = 900
/** Practice: how long the key is shown, and a pose that lasts until the obstacle however fast the tap. */
export const HINT_MS = 900
export const PRACTICE_HOLD_MS = 1000
/** After a pause nothing hurts for the delay of the line plus this. */
export const RESUME_GRACE_MS = 1000
export const STALL_MS = 600
export const INVULN_MS = 1500
export const FALL_MS = 3300
export const LIVES = 3
/** When his fist meets the glass: twice, a pause, twice. The last one breaks it. */
export const KNOCKS_MS = [0, 180, 750, 930]
/** The beats of his jokes, from the start of each scene or moment. */
export const TIMING = {
  /** He hangs in the air before he falls. */
  hang: 1100,
  /** After the glass: first the fright, then the tongue. */
  oops: 1000,
  taunt: 4000,
  /** The stone lands on his foot. */
  drop: 2600,
  /** The bird empties the glass. */
  sip: 2550,
  /** Startled out of his sleep, he has his say before the operator. */
  wake: 1900,
  /** Silence before he nags for a call, and before he chats in the tunnel. */
  nag: 3500,
  chat: 6000,
}

export const POINTS = { dodge: 20, gold: 50, fork: 200, finish: 500, perLife: 300 }
