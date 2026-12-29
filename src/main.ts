import './style.css'
import { createSound, type SoundName } from './audio'
import { dialCue } from './dial'
import { call, createFlow, pause, press, release, setDelay, stepFlow, type FlowEvent } from './flow'
import { createHud } from './hud'
import { actionOf, bindInput, PHONE_KEYS, type PhoneKey } from './input'
import { loadArt } from './render/art'
import { createDirector } from './render/director'
import { hintKey } from './render/hint'
import { render } from './render/scenes'
import { DELAYS, KNOCKS_MS, STEP_MS, type DelayId } from './sim/config'
import { makeRng } from './sim/rng'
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

await loadArt()

const testMode = import.meta.env.DEV ? new URLSearchParams(location.search).get('test') : null
const randomSeed = () => Math.floor(Math.random() * 2 ** 32)
const flow = createFlow(loadSave(), testMode === null ? randomSeed : () => 1)

const sound = createSound()
sound.setMuted(flow.save.muted)
const director = createDirector(makeRng(testMode === null ? randomSeed() : 1))
const hud = createHud($('#screen'))
const calm = matchMedia('(prefers-reduced-motion: reduce)')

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
  hud.sync(flow, director.bubble)
  const hinted = hintKey(flow)
  for (const k of ['4', '6', '8'] as const) keyButton(k).classList.toggle('hinted', k === hinted)
}

/* ---------- what the player does ---------- */

for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) {
  window.addEventListener(type, () => sound.unlock(), { capture: true })
}

const tx = $<HTMLElement>('#tx')
tx.textContent = UI.tx
let txTimer = 0
function blinkTx(): void {
  tx.classList.add('on')
  clearTimeout(txTimer)
  txTimer = window.setTimeout(() => tx.classList.remove('on'), 140)
}

bindInput(keypad, tv, {
  down(key) {
    keyButton(key).classList.add('down')
    sound.key(key)
    blinkTx()
    navigator.vibrate?.(25)
    press(flow, actionOf(key))
  },
  up(key) {
    keyButton(key).classList.remove('down')
    const action = actionOf(key)
    if (action) release(flow, action)
  },
  other() {
    press(flow, null)
  },
  touchTv() {
    if (flow.paused) press(flow, null)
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
  sound.setMuted(flow.save.muted)
  writeSave(flow.save)
  syncPage()
})
pressOnceButton.addEventListener('click', () => {
  flow.save.pressOnce = !flow.save.pressOnce
  writeSave(flow.save)
  syncPage()
})
// A clicked button must not keep the keyboard: Space would press it again in the tunnel.
for (const button of [muteButton, pressOnceButton]) {
  button.addEventListener('click', (e) => {
    if (e.detail > 0) button.blur()
  })
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  pause(flow)
  // A hidden page draws no more frames, so the noise has to stop right here.
  syncWheels()
  syncPage()
})

/* ---------- the clock ---------- */

const EVENT_SOUNDS: Partial<Record<FlowEvent['type'], SoundName>> = {
  hit: 'hit', gold: 'gold', fall: 'fall', forkRight: 'forkRight',
}

function onEvent(e: FlowEvent): void {
  const before = director.bubble
  director.onEvent(e, flow)
  const operator = flow.scene === 'DIALING' || flow.scene === 'RESULT'
  if (director.bubble && director.bubble !== before && !operator) sound.play('babble')
  const name = EVENT_SOUNDS[e.type]
  if (name) sound.play(name)
  if (e.type !== 'scene') return
  if (e.scene === 'TREASURE') sound.play('win')
  if (e.scene === 'KNOCK_SCREEN') sound.play('knock')
  if (e.scene !== 'DIALING') for (const el of keypad.querySelectorAll('.dialled')) el.classList.remove('dialled')
  writeSave(flow.save)
}

/** Sounds with the last knock, when the glass gives way. */
function smash(): void {
  if (flow.scene === 'KNOCK_SCREEN' && flow.sceneMs === KNOCKS_MS[KNOCKS_MS.length - 1]) sound.play('smash')
}

/** The phone dials 1-9-0-0 by itself. */
function dial(): void {
  const cue = flow.scene === 'DIALING' ? dialCue(flow.sceneMs) : undefined
  if (cue?.down) {
    keyButton(cue.down).classList.add('dialled')
    sound.key(cue.down)
  }
  if (cue?.up) keyButton(cue.up).classList.remove('dialled')
  if (cue?.ring) sound.play('ring')
}

let wheels = ''
function syncWheels(): void {
  const { scene, paused, ride } = flow
  const on = scene === 'RIDING' && !paused && ride?.status === 'riding'
  const segment = ride?.nextFork ?? 0
  if (wheels === `${on}${segment}`) return
  wheels = `${on}${segment}`
  sound.wheels(on, segment)
}

function advance(ms: number): void {
  for (let t = 0; t < ms; t += STEP_MS) {
    stepFlow(flow).forEach(onEvent)
    dial()
    smash()
    if (!flow.paused) director.tick(STEP_MS)
  }
  syncWheels()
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
  render(g, { flow, shake: director.shake, reducedMotion: calm.matches })
  requestAnimationFrame(frame)
}
syncPage()
requestAnimationFrame(frame)

if (testMode !== null) Object.assign(window, { __game: { flow, advance } })
