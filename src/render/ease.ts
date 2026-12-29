/** How far `ms` is through a stretch of time, from 0 to 1. */
export const span = (ms: number, from: number, length: number): number => Math.max(0, Math.min(1, (ms - from) / length))

export const easeOut = (t: number): number => 1 - (1 - t) ** 3

/** Always the same number between 0 and 1 for the same `n` and `salt`, spread evenly. */
export function chance(n: number, salt: number): number {
  let x = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return ((x ^ (x >>> 15)) >>> 0) / 2 ** 32
}

/** Goes a little too far and comes back. */
export const back = (t: number): number => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
