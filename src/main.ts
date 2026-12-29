import './style.css'
import { call, createFlow, pause, press, release, setDelay, stepFlow, type FlowEvent } from './flow'
import { actionOf, bindInput, PHONE_KEYS, type PhoneKey } from './input'
import { DELAYS, STEP_MS, type DelayId } from './sim/config'
import { loadSave, writeSave } from './storage'
import { DELAY_NAMES, KEY_LABELS, UI } from './text'

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!
const app = $<HTMLElement>('#app')
const tv = $<HTMLElement>('#tv')
const keypad = $<HTMLElement>('#keypad')
const notice = $<HTMLElement>('#notice')
const callButton = $<HTMLButtonElement>('#call')
const delaySelect = $<HTMLSelectElement>('#delay')
const muteButton = $<HTMLButtonElement>('#mute')
const pressOnceButton = $<HTMLButtonElement>('#press-once')

const testMode = import.meta.env.DEV ? new URLSearchParams(location.search).get('test') : null
const randomSeed = () => Math.floor(Math.random() * 2 ** 32)
const flow = createFlow(loadSave(), testMode === null ? randomSeed : () => 1)

/* ---------- the page around the picture ---------- */

const ARROW = { left: 'M15 4 7 12l8 8z', right: 'M9 4l8 8-8 8z', duck: 'M4 9h16l-8 8z' }
const LETTERS: Partial<Record<PhoneKey, string>> = {
  '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ',
}
keypad.setAttribute('aria-label', UI.keypad)
keypad.innerHTML = PHONE_KEYS.map((k) => {
  const action = actionOf(k)
  const label = action ? KEY_LABELS[action] : `${KEY_LABELS.other} ${k}`
  const mark = action
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW[action]}"/></svg>`
    : `<small aria-hidden="true">${LETTERS[k] ?? ''}</small>`
  return `<button type="button" data-key="${k}" aria-label="${label}"${action ? ' class="main"' : ''}><b>${k}</b>${mark}</button>`
}).join('')

tv.setAttribute('aria-label', UI.screen)
notice.textContent = UI.paused
delaySelect.setAttribute('aria-label', UI.line)
delaySelect.innerHTML = (Object.keys(DELAYS) as DelayId[])
  .map((id) => `<option value="${id}">${DELAY_NAMES[id]}</option>`)
  .join('')
pressOnceButton.textContent = UI.pressOnce

const keyButton = (k: PhoneKey) => $<HTMLElement>(`[data-key="${CSS.escape(k)}"]`)

function setAttr(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value)
}

function syncPage(): void {
  const { scene, paused, save } = flow
  const between = scene === 'IDLE' || scene === 'RESULT'
  setAttr(app, 'data-scene', scene)
  setAttr(app, 'data-paused', String(paused))
  notice.hidden = !paused
  callButton.hidden = !between
  const label = scene === 'RESULT' ? UI.recall : UI.call
  if (callButton.textContent !== label) callButton.textContent = label
  delaySelect.disabled = !between
  if (delaySelect.value !== save.delay) delaySelect.value = save.delay
  setAttr(muteButton, 'aria-label', save.muted ? UI.unmute : UI.mute)
  setAttr(muteButton, 'data-muted', String(save.muted))
  setAttr(pressOnceButton, 'aria-pressed', String(save.pressOnce))
}

/* ---------- what the player does ---------- */

bindInput(keypad, tv, {
  down(key) {
    keyButton(key).classList.add('down')
    press(flow, actionOf(key))
  },
  up(key) {
    keyButton(key).classList.remove('down')
    const action = actionOf(key)
    if (action) release(flow, action)
  },
})
callButton.addEventListener('click', () => {
  callButton.blur()
  call(flow)
})
delaySelect.addEventListener('change', () => {
  setDelay(flow, delaySelect.value as DelayId)
  writeSave(flow.save)
})
muteButton.addEventListener('click', () => {
  flow.save.muted = !flow.save.muted
  writeSave(flow.save)
  syncPage()
})
pressOnceButton.addEventListener('click', () => {
  flow.save.pressOnce = !flow.save.pressOnce
  writeSave(flow.save)
  syncPage()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(flow)
})

/* ---------- the clock ---------- */

function onEvent(e: FlowEvent): void {
  if (e.type === 'scene') writeSave(flow.save)
}

function advance(ms: number): void {
  for (let t = 0; t < ms; t += STEP_MS) stepFlow(flow).forEach(onEvent)
  syncPage()
}

const g = $<HTMLCanvasElement>('#tv canvas').getContext('2d')!
let last = performance.now()
let owed = 0
function frame(now: number): void {
  // A long gap is a stutter or a sleeping tab, not time the player had.
  owed += Math.min(now - last, 250)
  last = now
  const steps = Math.floor(owed / STEP_MS)
  owed -= steps * STEP_MS
  if (testMode === null || testMode === 'live') advance(steps * STEP_MS)
  g.fillStyle = '#10141f'
  g.fillRect(0, 0, 320, 240)
  requestAnimationFrame(frame)
}
syncPage()
requestAnimationFrame(frame)

if (testMode !== null) Object.assign(window, { __game: { flow, advance } })
