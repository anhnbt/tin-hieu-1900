const calm = matchMedia('(prefers-reduced-motion: reduce)')
export const isCalm = (): boolean => calm.matches

const SPRING = 'cubic-bezier(.3, 1.7, .5, 1)'

/** Plays a movement on an element once, from the start. Nothing moves if the player asked for calm. */
export function play(el: Element, frames: Keyframe[], duration: number, easing = SPRING): void {
  if (isCalm()) return
  for (const a of el.getAnimations()) if (a.id === 'play') a.cancel()
  el.animate(frames, { duration, easing, id: 'play' })
}

export const pop = (el: Element): void => play(el, [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260)
export const bump = (el: Element, size = 1.25): void => play(el, [{ transform: `scale(${size})` }, { transform: 'none' }], 320)

/** A number that runs up to its new value. Going down, and for calm players, it jumps. */
export function counter(write: (n: number) => void, duration: number): (to: number) => void {
  let shown = 0
  let target = 0
  let frame = 0
  return (to) => {
    if (to === target) return
    cancelAnimationFrame(frame)
    target = to
    if (to < shown || isCalm()) {
      write((shown = to))
      return
    }
    const from = shown
    const start = performance.now()
    const run = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration))
      write((shown = Math.round(from + (to - from) * (1 - (1 - t) ** 3))))
      if (t < 1) frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
  }
}
