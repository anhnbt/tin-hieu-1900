import { bestOf, played, type Flow, type Game } from './flow'
import type { Track } from './sim/track'
import { dialled } from './dial'
import { actionOf, type PhoneKey } from './input'
import { climbRankOf, rankOf, runRankOf } from './rank'
import { bump, counter, isCalm, play, pop } from './motion'
import { litKeys } from './render/hint'
import { MAP_DRAW_MS, MAP_START, mapNodes } from './render/way'
import type { Action } from './sim/ride'
import { HOW, UI } from './text'

export type Sent = Action | 'up'

const ARROW: Record<Sent, string> = { left: 'M15 4 7 12l8 8z', right: 'M9 4l8 8-8 8z', duck: 'M4 9h16l-8 8z', up: 'M4 15h16l-8-8z' }
const arrow = (way: Sent) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW[way]}"/></svg>`

export interface Hud {
  /** `sent` is the press that is still on its way down the line. */
  sync(flow: Flow, bubble: string | null, sent: Sent | null): void
  /** The signs at a junction and the menu can be touched as well. */
  onKey: (key: PhoneKey) => void
  onChoose: (game: Game) => void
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
  const dial = make('dial')
  const how = HOW[matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys']
  const hints = (['left', 'right', 'duck'] as const).map((action) => {
    const el = make(`hint-${action}`)
    el.className = 'hint'
    el.innerHTML = arrow(action)
    el.append(how[action])
    return { el, action }
  })
  const sentMark = make('sent')
  sentMark.setAttribute('aria-hidden', 'true')
  const result = make('result')
  const bubble = make('bubble')
  const way = make('way', 'div')
  const exits = make('exits', 'div')
  const menu = make('menu', 'div')
  const button = (parent: HTMLElement, key: string, text: string, label: string, act: () => void) => {
    const el = document.createElement('button')
    el.type = 'button'
    el.dataset.sign = key
    el.setAttribute('aria-label', label)
    const digit = document.createElement('b')
    digit.textContent = key
    el.append(digit, text)
    el.addEventListener('click', act)
    parent.append(el)
    return el
  }
  const signs = {
    left: button(exits, '4', '◀', UI.goLeft, () => self.onKey('4')),
    up: button(exits, '2', '▲', UI.goUp, () => self.onKey('2')),
    right: button(exits, '6', '▶', UI.goRight, () => self.onKey('6')),
  }
  button(exits, '0', UI.openMap, UI.goMap, () => self.onKey('0'))
  button(menu, '1', UI.menuCart, UI.menuCart, () => self.onChoose('cart'))
  button(menu, '2', UI.menuOstrich, UI.menuOstrich, () => self.onChoose('ostrich'))
  button(menu, '3', UI.menuRope, UI.menuRope, () => self.onChoose('rope'))
  title.replaceChildren(
    ...UI.title.split(' ').map((word, i) => {
      const el = document.createElement('span')
      el.textContent = word
      el.style.setProperty('--i', String(i))
      return el
    }).flatMap((el, i) => (i ? [' ', el] : [el])),
  )
  fork.textContent = UI.fork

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

  const self: Hud = {
    onKey: () => {},
    onChoose: () => {},
    sync(flow, words, sent) {
      const { scene, ride, run, save } = flow
      const inMine = scene === 'RIDING'
      const riding = inMine || scene === 'RUNNING' || scene === 'CLIMBING'
      title.hidden = scene !== 'IDLE'
      const reading = scene === 'RUNNING' && run!.status === 'map'
      score.hidden = !riding || reading
      if (riding) earn(played(flow).score)
      show(lag, riding && !reading ? `${UI.lag} ${played(flow).opts.delayMs}` : null)
      show(fork, inMine && ride!.switchDir ? `${UI.fork} ${ride!.nextFork + 1}/${ride!.track.forks.length}` : null)
      const choosing = scene === 'RUNNING' && run!.status === 'junction'
      if (choosing) for (const d of ['left', 'up', 'right'] as const) signs[d].hidden = !run!.maze.junctions[run!.leg].exits.includes(d)
      exits.hidden = !choosing
      menu.hidden = scene !== 'MENU'
      way.hidden = scene !== 'MAP'
      if (scene === 'MAP') drawWay(ride!.track)
      show(dial, scene === 'DIALING' ? dialled(flow.sceneMs) : null)
      const lit = litKeys(flow).map(actionOf)
      for (const { el, action } of hints) el.hidden = !lit.includes(action)
      sentMark.hidden = sent === null
      if (sent && sentMark.dataset.way !== sent) {
        sentMark.dataset.way = sent
        sentMark.innerHTML = arrow(sent)
      }
      if (sent) sentMark.style.setProperty('--lag', `${played(flow).opts.delayMs}ms`)
      const spoken = words !== null && (bubble.hidden || bubble.textContent !== words)
      show(bubble, words)
      // Words on their way out stay where they were said.
      // In the fall his face is where the words would be, so they stand below.
      const place = reading ? 'MAP' : inMine && ride!.status === 'falling' ? 'FALLING' : scene
      if (words !== null && bubble.dataset.scene !== place) bubble.dataset.scene = place
      if (spoken) pop(bubble)
      const best = bestOf(flow)[save.delay]
      const over = scene === 'RESULT'
      if (over) {
        const line = flow.newBest ? UI.newBest : `${UI.best}: ${best}`
        if (record.textContent !== line) {
          record.textContent = line
          if (!result.hidden) play(record, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260)
        }
        record.classList.toggle('new', flow.newBest)
        rank.textContent = `“${flow.game === 'cart' ? rankOf(ride!) : flow.game === 'ostrich' ? runRankOf(run!) : climbRankOf(flow.climb!)}”`
      }
      result.hidden = !over
      countTotal(over ? played(flow).score : 0)
    },
  }
  return self
}
