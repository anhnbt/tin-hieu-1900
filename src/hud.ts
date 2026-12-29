import type { Flow } from './flow'
import type { Track } from './sim/track'
import { rankOf } from './rank'
import { bump, counter, isCalm, play, pop } from './motion'
import { hintKey } from './render/hint'
import { MAP_DRAW_MS, MAP_START, mapNodes } from './render/way'
import { UI } from './text'

export interface Hud {
  sync(flow: Flow, bubble: string | null): void
}

/** The words over the picture. */
export function createHud(screen: HTMLElement): Hud {
  const make = (id: string, tag = 'p') => {
    const el = document.createElement(tag)
    el.id = id
    el.hidden = true
    screen.append(el)
    return el
  }
  const title = make('title', 'h1')
  const score = make('score')
  const lag = make('lag')
  const fork = make('fork')
  const hint = make('hint')
  const result = make('result')
  const bubble = make('bubble')
  const way = make('way', 'div')
  title.replaceChildren(
    ...UI.title.split(' ').map((word, i) => {
      const el = document.createElement('span')
      el.textContent = word
      el.style.setProperty('--i', String(i))
      return el
    }).flatMap((el, i) => (i ? [' ', el] : [el])),
  )
  fork.textContent = UI.fork
  hint.setAttribute('aria-hidden', 'true')

  /** Numbers on the map match the numbers on the signs in the tunnel. */
  const label = (className: string, text: string, x: number, y: number) => {
    const el = document.createElement('span')
    el.className = className
    el.textContent = text
    el.style.left = `${x / 3.2}%`
    el.style.top = `${y / 2.4}%`
    return el
  }
  score.textContent = '0'
  const countScore = counter((n) => { score.textContent = String(n) }, 350)
  const total = document.createElement('span')
  const record = document.createElement('span')
  record.className = 'record'
  const rank = document.createElement('span')
  rank.className = 'rank'
  result.append(total, record, rank)
  const writeTotal = (n: number) => { total.textContent = `${UI.score}: ${n}` }
  writeTotal(0)
  const countTotal = counter(writeTotal, 900)

  /** What was just earned floats up beside the score. */
  let points = 0
  const earn = (now: number) => {
    const more = now - points
    points = now
    countScore(now)
    if (more <= 0) return
    bump(score)
    if (isCalm()) return
    const el = document.createElement('span')
    el.className = 'gain'
    el.textContent = `+${more}`
    el.setAttribute('aria-hidden', 'true')
    el.addEventListener('animationend', () => el.remove())
    screen.append(el)
  }

  let drawn: unknown = null
  const drawWay = (track: Track) => {
    if (drawn === track) return
    drawn = track
    way.replaceChildren(
      label('start', UI.start, MAP_START.x + 14, MAP_START.y + 12),
      ...mapNodes(track.forks).map(({ x, y }, i, all) => {
        const el = label('number', String(i + 1), x, y)
        // Each number jumps as the red line gets to it. It is readable before that.
        el.style.animationDelay = `${(i / all.length) * MAP_DRAW_MS}ms`
        return el
      }),
    )
  }

  const show = (el: HTMLElement, text: string | null) => {
    if (el.hidden !== (text === null)) el.hidden = text === null
    if (text !== null && el.textContent !== text) el.textContent = text
  }

  return {
    sync(flow, words) {
      const { scene, ride, save } = flow
      const riding = scene === 'RIDING'
      title.hidden = scene !== 'IDLE'
      score.hidden = !riding
      if (riding) earn(ride!.score)
      show(lag, riding ? `${UI.lag} ${ride!.opts.delayMs}` : null)
      show(fork, riding && ride!.switchDir ? `${UI.fork} ${ride!.nextFork + 1}/${ride!.track.forks.length}` : null)
      way.hidden = scene !== 'MAP'
      if (scene === 'MAP') drawWay(ride!.track)
      show(hint, hintKey(flow))
      const spoken = words !== null && (bubble.hidden || bubble.textContent !== words)
      show(bubble, words)
      // Words on their way out stay where they were said.
      if (words !== null && bubble.dataset.scene !== scene) bubble.dataset.scene = scene
      if (spoken) pop(bubble)
      const best = save.best[save.delay]
      const over = scene === 'RESULT'
      if (over) {
        const line = flow.newBest ? UI.newBest : `${UI.best}: ${best}`
        if (record.textContent !== line) {
          record.textContent = line
          if (!result.hidden) play(record, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260)
        }
        record.classList.toggle('new', flow.newBest)
        rank.textContent = `“${rankOf(ride!)}”`
      }
      result.hidden = !over
      countTotal(over ? ride!.score : 0)
    },
  }
}
