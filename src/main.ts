import './style.css'
import { airOf } from './ambience'
import { createSound, loadRecordings, type Recordings, type SoundName } from './audio'
import { again, begin, choose, createFlow, pause, press, release, setDelay, SKIP_AFTER_MS, stepFlow, takeInvite, type FlowEvent, type Game } from './flow'
import { createHud, type Sent } from './hud'
import { actionOf, bindInput, wayOf } from './input'
import { bump, isCalm, play } from './motion'
import { loadArt } from './render/art'
import { createClimbView, loadTree } from './render/climb'
import { createDirector } from './render/director'
import { loadForest } from './render/forest'
import { loadParts } from './render/parts'
import { loadPuppet } from './render/puppet'
import { createRunView } from './render/run'
import { render } from './render/scenes'
import { DELAYS, KNOCKS_MS, STEP_MS, TIMING, type DelayId } from './sim/config'
import { pendingAction } from './sim/ride'
import type { ClimbEvent } from './sim/climb'
import type { RunEvent } from './sim/run'
import { makeRng } from './sim/rng'
import { loadSave, writeSave } from './storage'
import { DELAY_NAMES, UI } from './text'

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!
const app = $<HTMLElement>('#app')
const tv = $<HTMLElement>('#tv')
const notice = $<HTMLElement>('#notice')
const canvas = $<HTMLCanvasElement>('#tv canvas')
const tx = $<HTMLElement>('#tx')
tx.textContent = UI.tx
const playButton = $<HTMLButtonElement>('#play')
const othersButton = $<HTMLButtonElement>('#others')
const inviteButton = $<HTMLButtonElement>('#invite')
const delaySelect = $<HTMLSelectElement>('#delay')
const muteButton = $<HTMLButtonElement>('#mute')
const pressOnceButton = $<HTMLButtonElement>('#press-once')

const testMode = import.meta.env.DEV ? new URLSearchParams(location.search).get('test') : null
const randomSeed = () => Math.floor(Math.random() * 2 ** 32)
/** The page for friends: only the ostrich, only the first junction. */
const demo = 'demo' in document.documentElement.dataset
const games: Game[] = demo ? ['ostrich'] : ['cart', 'ostrich', 'rope']
const flow = createFlow(loadSave(), testMode === null ? randomSeed : () => 1, { games, short: demo })

const recordings: Recordings = {}
const recorded = loadRecordings().then((r) => Object.assign(recordings, r))
const sound = createSound(recordings)
sound.setMuted(flow.save.muted)
const director = createDirector(makeRng(testMode === null ? randomSeed() : 1))
const hud = createHud($('#screen'))
const runView = createRunView((name) => sound.play(name))
const climbView = createClimbView((name) => sound.play(name))

/* ---------- the page around the picture ---------- */

tv.setAttribute('aria-label', UI.screen)
notice.textContent = UI.paused
othersButton.textContent = UI.others
inviteButton.textContent = UI.invite
delaySelect.setAttribute('aria-label', UI.line)
delaySelect.innerHTML = (Object.keys(DELAYS) as DelayId[])
  .map((id) => `<option value="${id}">${DELAY_NAMES[id]}</option>`)
  .join('')
pressOnceButton.textContent = UI.pressOnce

function setAttr(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value)
}

/** The press that is still on its way down the line. */
function sentNow(): Sent | null {
  const { scene, paused, ride, run, climb } = flow
  if (paused) return null
  if (scene === 'RIDING') return ride && pendingAction(ride)
  const way = scene === 'RUNNING' ? run!.line.at(-1)?.action : scene === 'CLIMBING' ? climb!.line.at(-1)?.action : null
  return way && way !== 'map' ? way : null
}

let showing = flow.scene
function syncPage(): void {
  const { scene, paused, save } = flow
  const between = scene === 'IDLE' || scene === 'RESULT'
  setAttr(app, 'data-scene', scene)
  setAttr(app, 'data-game', flow.game)
  setAttr(app, 'data-paused', String(paused))
  notice.hidden = !paused
  playButton.hidden = !between
  othersButton.hidden = scene !== 'RESULT' || games.length === 1
  inviteButton.hidden = !flow.invited
  app.toggleAttribute('data-invited', flow.invited)
  // On its way out the button keeps its word.
  const label = scene === 'RESULT' ? UI.again : UI.play
  if (between && playButton.textContent !== label) playButton.textContent = label
  delaySelect.disabled = !between
  if (delaySelect.value !== save.delay) delaySelect.value = save.delay
  setAttr(muteButton, 'aria-label', save.muted ? UI.unmute : UI.mute)
  setAttr(muteButton, 'data-muted', String(save.muted))
  setAttr(pressOnceButton, 'aria-pressed', String(save.pressOnce))
  const sent = sentNow()
  hud.sync(flow, director.bubble, sent)
  tx.classList.toggle('busy', sent !== null)
  if (showing === scene) return
  showing = scene
  // The tube warms up: a line that opens into the picture.
  if (scene === 'ON_AIR') play(canvas, [{ transform: 'scale(1, .01)', filter: 'brightness(4)' }, { transform: 'scale(1, .01)', filter: 'brightness(4)', offset: 0.25 }, { transform: 'none', filter: 'none' }], 420, 'ease-out')
}

/* ---------- what the player does ---------- */

for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) {
  window.addEventListener(type, () => sound.unlock(), { capture: true })
}

let txTimer = 0
function blinkTx(): void {
  tx.classList.add('on')
  clearTimeout(txTimer)
  txTimer = window.setTimeout(() => tx.classList.remove('on'), 140)
}

/** One of the ways from a standing picture into the next thing. */
function go(where: (f: typeof flow) => void): void {
  sound.play('pickUp')
  where(flow)
  syncPage()
}

bindInput(tv, {
  holds: () => flow.scene === 'RIDING',
  steers: () => flow.scene !== 'IDLE' && flow.scene !== 'RESULT',
  down(key) {
    sound.key(key)
    blinkTx()
    navigator.vibrate?.(25)
    if (flow.scene === 'MENU') {
      if (key === '1') choose(flow, 'cart')
      if (key === '2') choose(flow, 'ostrich')
      if (key === '3') choose(flow, 'rope')
    } else press(flow, actionOf(key), wayOf(key))
    if (!flow.paused) director.poke(key, flow)
  },
  up(key) {
    const action = actionOf(key)
    if (action) release(flow, action)
  },
  other(key) {
    if (key === 'Enter' && flow.scene === 'IDLE') go(begin)
    // Whoever was still hammering the keys at the end has not read the score yet.
    else if (key === 'Enter' && flow.scene === 'RESULT' && flow.sceneMs >= SKIP_AFTER_MS) go(again)
    else press(flow, null)
  },
})
hud.onKey = (key) => {
  sound.key(key)
  blinkTx()
  press(flow, actionOf(key), wayOf(key))
}
hud.onChoose = (game) => {
  sound.play('pickUp')
  choose(flow, game)
  syncPage()
}
for (const [button, where] of [
  [playButton, () => go(flow.scene === 'IDLE' ? begin : again)],
  [othersButton, () => go(begin)],
  [inviteButton, () => go(takeInvite)],
] as const) {
  button.addEventListener('click', (e) => {
    // The picture below would take the same click.
    e.stopPropagation()
    button.blur()
    where()
  })
}
tv.addEventListener('click', () => {
  if (flow.scene === 'IDLE') go(begin)
})
delaySelect.addEventListener('change', () => {
  setDelay(flow, delaySelect.value as DelayId)
  syncPage()
  bump(delaySelect, 1.04)
  writeSave(flow.save)
})
muteButton.addEventListener('click', () => {
  flow.save.muted = !flow.save.muted
  sound.setMuted(flow.save.muted)
  syncPage()
  bump(muteButton)
  writeSave(flow.save)
})
pressOnceButton.addEventListener('click', () => {
  flow.save.pressOnce = !flow.save.pressOnce
  syncPage()
  bump(pressOnceButton, 1.08)
  writeSave(flow.save)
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
  syncAir()
  syncPage()
})

/* ---------- the clock ---------- */

const EVENT_SOUNDS: Partial<Record<FlowEvent['type'], SoundName>> = {
  gold: 'gold', fall: 'fall', forkSeen: 'forkSeen', forkRight: 'forkRight',
  gem: 'gold', jewel: 'gold', high: 'forkRight', melon: 'gold', junction: 'forkSeen', rightWay: 'forkRight', deadEnd: 'fall', mapOpen: 'lean', tired: 'fall',
}

function onEvent(e: FlowEvent): void {
  director.onEvent(e, flow)
  if (flow.scene === 'RUNNING' && flow.run && e.type !== 'scene') runView.onEvent(e as RunEvent, flow.run)
  if (flow.scene === 'CLIMBING' && flow.climb && e.type !== 'scene') climbView.onEvent(e as ClimbEvent, flow.climb)
  const name = EVENT_SOUNDS[e.type]
  if (name) sound.play(name)
  if (e.type === 'bump' || e.type === 'thud') sound.play('hit')
  if (e.type === 'hit') sound.play(e.kind === 'top' ? 'bonk' : 'hit')
  if (e.type !== 'scene') return
  if (e.scene === 'ON_AIR') sound.play('tvOn')
  if (e.scene === 'TREASURE' || e.scene === 'GOAL') sound.play('win')
  if (e.scene === 'KNOCK_SCREEN') sound.play('knock')
  writeSave(flow.save)
}

let said: string | null = null
/** Every new line is said aloud. */
function syncVoice(): void {
  if (director.bubble === said) return
  said = director.bubble
  if (said) sound.speak(said)
}

/** Sounds with the last knock, when the glass gives way, and when the stone lands on his foot. */
function smash(): void {
  if (flow.scene === 'GOAL' && flow.sceneMs === TIMING.sip) sound.play(flow.game === 'rope' ? 'tvOn' : 'gulp')
  if (flow.scene === 'TREASURE' && flow.sceneMs === TIMING.drop) sound.play('bonk')
  if (flow.scene === 'KNOCK_SCREEN' && flow.sceneMs === KNOCKS_MS[KNOCKS_MS.length - 1]) sound.play('smash')
}

/** Cloth and air when the line delivers a new pose. */
let posed = 'sit'
function syncPose(): void {
  const pose = flow.scene === 'RIDING' && flow.ride ? flow.ride.pose : 'sit'
  if (pose !== posed && pose !== 'sit') sound.play('lean')
  posed = pose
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

let air = ''
/** Wind and leaves around the game, a hiss on the line before it. */
function syncAir(): void {
  const now = airOf(flow, document.hidden)
  const talking = director.talking
  const key = `${now.place}${now.strength}${talking}`
  if (air === key) return
  air = key
  sound.air(now, talking)
}

function advance(ms: number): void {
  for (let t = 0; t < ms; t += STEP_MS) {
    stepFlow(flow).forEach(onEvent)
    smash()
    syncPose()
    if (flow.scene === 'RUNNING' && !flow.paused) runView.step(flow.run!, STEP_MS)
    if (flow.scene === 'CLIMBING' && !flow.paused) climbView.step(flow.climb!, STEP_MS)
    if (!flow.paused) director.tick(STEP_MS)
    flow.hold = director.busy
    syncVoice()
  }
  syncWheels()
  syncAir()
  syncPage()
}

const g = canvas.getContext('2d')!
let last = performance.now()
let owed = 0
function frame(now: number): void {
  // A long gap is a stutter or a sleeping tab, not time the player had.
  owed += Math.min(now - last, 250)
  last = now
  const steps = Math.floor(owed / STEP_MS)
  owed -= steps * STEP_MS
  if (testMode === null || testMode === 'live') advance(steps * STEP_MS)
  render(g, { flow, shake: director.shake, fx: director.fx, reducedMotion: isCalm(), runView, climbView })
  requestAnimationFrame(frame)
}
syncPage()
// The phone is there at once and the button works; the picture follows as soon as it is unpacked.
await Promise.all([loadArt(), loadParts(), loadForest(), loadTree(), loadPuppet(), testMode === null ? null : recorded])
last = performance.now()
requestAnimationFrame(frame)

if (testMode !== null) Object.assign(window, { __game: { flow, advance } })
