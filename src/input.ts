import type { Action } from './sim/ride'
import type { RunAction } from './sim/run'

/** The keys of a phone. None is drawn: they are what a touch, an arrow or a digit stands for, and how it sounds. */
export const PHONE_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'] as const
export type PhoneKey = (typeof PHONE_KEYS)[number]

const ACTIONS: Partial<Record<PhoneKey, Action>> = { '4': 'left', '6': 'right', '8': 'duck' }
export const actionOf = (key: PhoneKey): Action | null => ACTIONS[key] ?? null

const WAYS: Partial<Record<PhoneKey, RunAction>> = { '4': 'left', '2': 'up', '6': 'right', '0': 'map' }
export const wayOf = (key: PhoneKey): RunAction | null => WAYS[key] ?? null

export interface InputSink {
  down(key: PhoneKey): void
  up(key: PhoneKey): void
  /** Does holding on mean something now? If not, every press counts by itself and none can be taken back. */
  holds(): boolean
  /** Do touches steer now? If not, they are left to whatever is on the page. */
  steers(): boolean
  /** A computer key that is no phone key: enough for "press any key". */
  other(key: string): void
}

const ARROWS: Record<string, PhoneKey> = { ArrowLeft: '4', ArrowRight: '6', ArrowDown: '8', ArrowUp: '2' }
const SWIPE_PX = 24
/** A finger that moved less than this is resting. */
const REST_PX = 8
/** So long a touch waits to see whether it becomes a swipe. */
export const REST_MS = 90
/** Where a press counts by itself there is no hurry to know: most fingers have let go or swiped by then. */
const LONG_REST_MS = 250

const isAnyKey = (k: string) => k.length === 1 || ['Enter', 'Escape', 'Backspace'].includes(k)
const isPhoneKey = (k: string): k is PhoneKey => (PHONE_KEYS as readonly string[]).includes(k)

/** A slow swipe may first pass for a resting finger. So long after the touch it can still correct that. */
const CORRECT_MS = 300

interface Touch { x: number; y: number; dx: number; dy: number; timer: number; since: number }

/**
 * Touches anywhere on the page and computer keys all end up as phone keys going down and up.
 * A touch on the left or right half of the picture steers that way, a swipe goes where it points,
 * and both last until the finger lets go.
 */
export function bindInput(screen: HTMLElement, sink: InputSink): void {
  /** What each finger or computer key is holding. */
  const held = new Map<string, PhoneKey>()
  const down = (source: string, key: PhoneKey) => {
    if (held.has(source)) return
    held.set(source, key)
    sink.down(key)
  }
  const up = (source: string) => {
    const key = held.get(source)
    if (!key) return
    held.delete(source)
    sink.up(key)
  }

  /** Fingers that have not swiped, or not said yet what they want. */
  const touches = new Map<number, Touch>()
  const forget = (id: number) => {
    clearTimeout(touches.get(id)?.timer)
    touches.delete(id)
  }
  const decide = (id: number, key: PhoneKey) => {
    forget(id)
    if (held.get(`pointer${id}`) === key) return
    up(`pointer${id}`)
    down(`pointer${id}`, key)
  }
  const side = (x: number): PhoneKey => {
    const box = screen.getBoundingClientRect()
    return x < box.x + box.width / 2 ? '4' : '6'
  }

  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.target as Element).closest?.('button, select') || !sink.steers()) return
    // The mouse may let go outside the window.
    if (e.pointerType === 'mouse') document.documentElement.setPointerCapture(e.pointerId)
    const touch: Touch = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, timer: 0, since: performance.now() }
    touch.timer = window.setTimeout(() => {
      if (Math.hypot(touch.dx, touch.dy) < REST_PX) down(`pointer${e.pointerId}`, side(touch.x))
    }, sink.holds() ? REST_MS : LONG_REST_MS)
    touches.set(e.pointerId, touch)
  })
  window.addEventListener('pointermove', (e) => {
    const touch = touches.get(e.pointerId)
    if (!touch) return
    const dx = (touch.dx = e.clientX - touch.x)
    const dy = (touch.dy = e.clientY - touch.y)
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return
    if (held.has(`pointer${e.pointerId}`) && (!sink.holds() || performance.now() - touch.since > CORRECT_MS)) return forget(e.pointerId)
    if (Math.abs(dx) > Math.abs(dy)) decide(e.pointerId, dx < 0 ? '4' : '6')
    else decide(e.pointerId, dy > 0 ? '8' : '2')
  })
  window.addEventListener('pointerup', (e) => {
    const touch = touches.get(e.pointerId)
    if (touch) decide(e.pointerId, held.get(`pointer${e.pointerId}`) ?? side(touch.x))
    up(`pointer${e.pointerId}`)
  })
  window.addEventListener('pointercancel', (e) => {
    forget(e.pointerId)
    up(`pointer${e.pointerId}`)
  })
  window.addEventListener('contextmenu', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') e.preventDefault()
  })

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('select')) return
    const key = ARROWS[e.key] ?? (isPhoneKey(e.key) ? e.key : undefined)
    if (!key) {
      // Enter and Space on a button press that button.
      const onButton = (e.target as Element).closest?.('button') && (e.key === 'Enter' || e.key === ' ')
      if (isAnyKey(e.key) && !onButton && !e.repeat) sink.other(e.key)
      return
    }
    e.preventDefault()
    if (!e.repeat) down(e.code, key)
  })
  window.addEventListener('keyup', (e) => up(e.code))
  window.addEventListener('blur', () => {
    for (const source of [...held.keys()]) up(source)
    for (const { timer } of touches.values()) clearTimeout(timer)
    touches.clear()
  })
}
