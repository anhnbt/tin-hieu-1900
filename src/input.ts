import type { Action } from './sim/ride'
import type { RunAction } from './sim/run'

export const PHONE_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'] as const
export type PhoneKey = (typeof PHONE_KEYS)[number]

const ACTIONS: Partial<Record<PhoneKey, Action>> = { '4': 'left', '6': 'right', '8': 'duck' }
export const actionOf = (key: PhoneKey): Action | null => ACTIONS[key] ?? null

const WAYS: Partial<Record<PhoneKey, RunAction>> = { '4': 'left', '2': 'up', '6': 'right', '0': 'map' }
export const wayOf = (key: PhoneKey): RunAction | null => WAYS[key] ?? null

export interface InputSink {
  down(key: PhoneKey): void
  up(key: PhoneKey): void
  /** A computer key that is no phone key: enough for "press any key". */
  other(): void
  /** A touch on the tv that was no swipe. */
  touchTv(): void
}

const ARROWS: Record<string, PhoneKey> = { ArrowLeft: '4', ArrowRight: '6', ArrowDown: '8', ArrowUp: '2' }
const SWIPE_PX = 24

const isAnyKey = (k: string) => k.length === 1 || ['Enter', 'Escape', 'Backspace'].includes(k)
const isPhoneKey = (k: string): k is PhoneKey => (PHONE_KEYS as readonly string[]).includes(k)

/** Fingers, swipes and computer keys all end up as phone keys going down and up. */
export function bindInput(keypad: HTMLElement, tv: HTMLElement, sink: InputSink): void {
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
  const tap = (key: PhoneKey) => {
    sink.down(key)
    sink.up(key)
  }

  keypad.addEventListener('pointerdown', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-key]')
    const key = button?.dataset.key
    if (!button || !key || !isPhoneKey(key) || e.button !== 0) return
    button.setPointerCapture(e.pointerId)
    down(`pointer${e.pointerId}`, key)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    keypad.addEventListener(type, (e) => up(`pointer${e.pointerId}`))
  }
  keypad.addEventListener('click', (e) => {
    // Enter, Space or a screen reader: a click that no finger made.
    const key = (e.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key
    if (e.detail === 0 && key && isPhoneKey(key)) tap(key)
  })
  keypad.addEventListener('contextmenu', (e) => e.preventDefault())

  const swipes = new Map<number, { x: number; y: number }>()
  tv.addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest('button')) swipes.set(e.pointerId, { x: e.clientX, y: e.clientY })
  })
  window.addEventListener('pointermove', (e) => {
    const from = swipes.get(e.pointerId)
    if (!from) return
    const dx = e.clientX - from.x
    const dy = e.clientY - from.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return
    swipes.delete(e.pointerId)
    if (Math.abs(dx) > Math.abs(dy)) tap(dx < 0 ? '4' : '6')
    else tap(dy > 0 ? '8' : '2')
  })
  window.addEventListener('pointerup', (e) => {
    if (swipes.delete(e.pointerId)) sink.touchTv()
  })
  window.addEventListener('pointercancel', (e) => swipes.delete(e.pointerId))

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('select')) return
    const key = ARROWS[e.key] ?? (isPhoneKey(e.key) ? e.key : undefined)
    if (!key) {
      // Enter and Space on a button press that button.
      const onButton = (e.target as Element).closest?.('button') && (e.key === 'Enter' || e.key === ' ')
      if (isAnyKey(e.key) && !onButton && !e.repeat) sink.other()
      return
    }
    e.preventDefault()
    if (!e.repeat) down(e.code, key)
  })
  window.addEventListener('keyup', (e) => up(e.code))
  window.addEventListener('blur', () => {
    for (const source of [...held.keys()]) up(source)
    swipes.clear()
  })
}
