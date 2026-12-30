/** Key poses: a time in ms, then one number per joint. */
export type Keys = readonly (readonly number[])[]

/** The way through all key poses without a stop or a jerk; it never swings past a pose that is held or turned back from. */
export function glide(keys: Keys, ms: number): number[] {
  const last = keys.length - 1
  if (ms <= keys[0][0]) return keys[0].slice(1)
  if (ms >= keys[last][0]) return keys[last].slice(1)
  const i = keys.findIndex((k) => k[0] > ms) - 1
  const slope = (n: number, c: number) => (n < 0 || n >= last ? 0 : (keys[n + 1][c] - keys[n][c]) / (keys[n + 1][0] - keys[n][0]))
  const tangent = (n: number, c: number) => {
    const [a, b] = [slope(n - 1, c), slope(n, c)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const h = keys[i + 1][0] - keys[i][0]
  const t = (ms - keys[i][0]) / h
  const s = 1 - t
  return keys[i].slice(1).map((from, n) => {
    const c = n + 1
    return from * (1 + 2 * t) * s * s + keys[i + 1][c] * t * t * (3 - 2 * t) + h * t * s * (tangent(i, c) * s - tangent(i + 1, c) * t)
  })
}
