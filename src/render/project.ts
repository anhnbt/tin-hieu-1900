/** Middle of the tunnel at the end of sight and right in front of the viewer. */
export const FAR = { x: 160, y: 100 }
export const NEAR = { x: 160, y: 132 }

/** Where a slice of tunnel is drawn that the cart reaches in `remainingMs`. */
export function project(remainingMs: number, leadMs: number): { scale: number; x: number; y: number } {
  const scale = 1 / (1 + (7 * remainingMs) / leadMs)
  return { scale, x: FAR.x + (NEAR.x - FAR.x) * scale, y: FAR.y + (NEAR.y - FAR.y) * scale }
}
