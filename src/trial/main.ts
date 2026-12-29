import { createSound, loadRecordings, type Sound, type SoundName } from '../audio'
import { loadArt } from '../render/art'
import { BEATS, drawCamel } from '../render/camel'
import { drawForest, loadForest } from '../render/forest'
import { createOstrich } from '../render/ostrich'
import { loadParts } from '../render/parts'

/** A trial of how things move, not the game. */
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const g = document.querySelector('canvas')!.getContext('2d')!
const bird = createOstrich()
let sound: Sound | undefined
const play = (n: SoundName) => sound?.play(n)
let way = 0
let view = 0
let film: number | null = null
let slow = false
let last = 0

const CUES: [number, SoundName][] = [[0, 'hit'], [BEATS.wake, 'lean'], [BEATS.hit, 'bonk'], [BEATS.wipe + 150, 'lean'], [BEATS.wipe + 1050, 'lean']]

function step(ms: number): void {
  if (film !== null) {
    const before = film
    film += ms
    for (const [at, name] of CUES) if (before <= at && film > at) play(name)
    if (film >= BEATS.end) film = null
    return
  }
  bird.step(ms)
  way += bird.speed * ms * 0.045
  view += (bird.lane * 16 - view) * Math.min(1, ms / 260)
}
function draw(): void {
  g.setTransform(1, 0, 0, 1, 0, 0)
  if (film !== null) return drawCamel(g, film, way)
  drawForest(g, way, view)
  g.save()
  g.translate(160 - Math.round(view * 0.5), 0)
  bird.draw(g)
  g.restore()
}
const act = {
  left: () => (bird.steer(-1), play('lean')),
  right: () => (bird.steer(1), play('lean')),
  brake: () => { if (bird.mood === 'run') { bird.brake(); play('hit') } },
  film: () => { film ??= 0 },
  slow: () => { slow = !slow; $('slow').setAttribute('aria-pressed', String(slow)) },
}

const [recordings] = await Promise.all([loadRecordings(), loadArt(), loadParts(), loadForest()])
sound = createSound(recordings)
addEventListener('pointerdown', () => sound?.unlock(), true)
addEventListener('pointerup', () => sound?.unlock(), true)
addEventListener('keydown', () => sound?.unlock(), true)
for (const id of Object.keys(act) as (keyof typeof act)[]) $(id).addEventListener('pointerdown', () => act[id]())
const KEYS: Record<string, keyof typeof act> = { ArrowLeft: 'left', '4': 'left', ArrowRight: 'right', '6': 'right', ArrowDown: 'brake', '8': 'brake', '5': 'film', '0': 'slow' }
addEventListener('keydown', (e) => { if (!e.repeat && KEYS[e.key]) act[KEYS[e.key]]() })
Object.assign(window, { __trial: { step, draw, act, stop: () => { last = Infinity } } })
requestAnimationFrame(function frame(now) {
  if (last !== Infinity) {
    const ms = Math.min(50, last ? now - last : 16) * (slow ? 0.25 : 1)
    last = now
    for (let left = ms; left > 0; left -= 8) step(Math.min(8, left))
    draw()
  }
  requestAnimationFrame(frame)
})
