import { glide, type Keys } from './curve'
import type { Pose } from './puppet'

/**
 * Down into the hole. He sits, looks down, looks at us, and only then falls: out of the cart, swimming,
 * until he lands astride the cart, his hat lands on him, and he waves.
 */
const BODY: Keys = [
  // ms, hips x y, turn, head, near arm, far arm
  [0, -5, -12, 0, 0, 42, -78, -34, -30],
  [420, -5, -12, 0, 0, 42, -78, -34, -30],
  [600, -1, -13, 9, 13, 36, -70, -40, -24],
  [700, -1, -13, 9, 13, 36, -70, -40, -24],
  [840, -6, -15, -5, -7, 46, -84, -30, -36],
  [1000, -6, -15, -5, -7, 46, -84, -30, -36],
  [1110, -5, -7, -3, 6, 60, -96, -44, -50],
  [1260, 2, -30, 6, -12, 152, 10, -150, -10],
  [1480, 22, -50, 38, -20, 210, -10, -70, -20],
  [1700, 34, -48, 78, -34, 370, -24, 110, -24],
  [1950, 36, -50, 84, -40, 550, -24, 290, -24],
  [2200, 28, -62, 70, -34, 690, -20, 450, -20],
  [2400, 8, -70, 16, -6, 760, -10, 640, 10],
  [2540, 0, -36, -4, 14, 748, -14, 692, 16],
  [2680, 0, -43, 2, -4, 756, -20, 688, 20],
  [2790, 0, -40, 0, 8, 752, -18, 690, 18],
  [2920, 0, -43, -3, -4, 754, -20, 622, -20],
  [3040, 0, -43, -4, -6, 754, -20, 604, -44],
]
const LEGS: Keys = [
  // ms, near leg, far leg, how hard he kicks, scarf, hat x y turn
  [0, -82, 78, -84, 80, 0, 214, 0, 0, 0],
  [900, -82, 78, -84, 80, 0, 200, 0, 0, 0],
  [1110, -86, 88, -88, 90, 0, 150, 0, 0, 0],
  [1260, -70, 60, -74, 64, 0, 40, 0, -5, -4],
  [1480, -20, 30, -30, 36, 0.4, -20, -8, -24, -30],
  [1700, 4, 26, -8, 26, 1, -40, -16, -44, 80],
  [2200, 10, 26, -10, 26, 1, -40, -14, -50, 260],
  [2400, 40, -20, -40, 10, 0.3, -30, -4, -48, 330],
  [2540, 58, -52, -58, 46, 0, -20, 0, -38, 352],
  [2770, 54, -48, -54, 42, 0, -28, 0, 0, 360],
  [3040, 54, -48, -54, 42, 0, -28, 0, 0, 360],
]
const CART: Keys = [
  // ms, x y, turn
  [0, 0, 0, 0],
  [1080, 0, 0, 0],
  [1260, 0, 2, 7],
  [1480, -8, 6, 34],
  [1800, -26, 14, 92],
  [2150, -14, 16, 150],
  [2400, 0, 10, 180],
  [2540, 0, 17, 184],
  [2680, 0, 10, 179],
  [3040, 0, 11, 180],
]

export interface Falling { x: number; y: number; pose: Pose & { hat: NonNullable<Pose['hat']>; farLeg: NonNullable<Pose['farLeg']> }; cart: readonly number[] }

export function fallAt(ms: number): Falling {
  const [x, y, turn, head, na, nb, fa, fb] = glide(BODY, ms)
  // Hands and feet come a moment after what they hang on.
  const late = glide(BODY, ms - 45)
  const [nl, nk, fl, fk, kick, scarf, hx, hy, ht] = glide(LEGS, ms)
  const beat = (ms / 230) * Math.PI
  const air = Math.min(1, Math.max(0, (ms - 1200) / 300))
  const wave = Math.min(1, Math.max(0, (ms - 2920) / 120))
  return {
    x, y,
    cart: glide(CART, ms),
    pose: {
      turn: turn + kick * Math.sin(beat) * 3,
      head: head + kick * Math.sin(beat - 0.8) * 5,
      near: [na, nb + (late[4] - na) * 0.35],
      far: [fa, fb + (late[6] - fa) * 0.35 + wave * Math.sin((ms - 2920) / 62) * 24],
      nearLeg: [nl + kick * Math.sin(beat) * 34, nk + kick * Math.sin(beat - 1.1) * 26],
      farLeg: [fl - kick * Math.sin(beat) * 34, fk - kick * Math.sin(beat - 1.1) * 26],
      scarf: scarf + Math.sin(ms / 70) * 11 * air,
      face: ms < 610 ? 0 : ms < 1090 ? 1 : ms < 2380 ? (ms > 1650 && Math.floor(ms / 150) % 3 === 0 ? 1 : 2) : ms < 2800 ? 3 : 0,
      hat: [hx, hy, ht],
    },
  }
}
