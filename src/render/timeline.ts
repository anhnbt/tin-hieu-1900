/** Which drawing until when, in ms: held on the poses that tell the joke, quick in between. */
export type Timeline = readonly (readonly [until: number, frame: number])[]

export const frameAt = (line: Timeline, ms: number): number => (line.find(([until]) => ms < until) ?? line[line.length - 1])[1]

/** He notices, he slides out, he swims, he catches the cart, and says goodbye. */
export const FALL_LINE: Timeline = [
  [260, 0], [520, 1], [1040, 2], [1140, 3], [1300, 3], [1400, 4],
  [1500, 5], [1600, 6], [1700, 5], [1800, 6], [1900, 5], [2000, 6],
  [2110, 7], [2240, 8], [2560, 9], [2700, 10], [2820, 11], [2940, 10], [3060, 11], [3180, 10], [Infinity, 11],
]
