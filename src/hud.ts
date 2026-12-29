import type { Flow } from './flow'
import { hintKey } from './render/hint'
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
  title.textContent = UI.title
  fork.textContent = UI.fork
  hint.setAttribute('aria-hidden', 'true')

  const show = (el: HTMLElement, text: string | null) => {
    if (el.hidden !== (text === null)) el.hidden = text === null
    if (text !== null && el.textContent !== text) el.textContent = text
  }

  return {
    sync(flow, words) {
      const { scene, ride, save } = flow
      const riding = scene === 'RIDING'
      show(title, scene === 'IDLE' ? UI.title : null)
      show(score, riding ? String(ride!.score) : null)
      show(lag, riding ? `${UI.lag} ${ride!.opts.delayMs}` : null)
      show(fork, riding && ride!.switchDir ? UI.fork : null)
      show(hint, hintKey(flow))
      show(bubble, words)
      if (bubble.dataset.scene !== scene) bubble.dataset.scene = scene
      const best = save.best[save.delay]
      const summary = `${UI.score}: ${ride?.score ?? 0}\n${flow.newBest ? UI.newBest : `${UI.best}: ${best}`}`
      show(result, scene === 'RESULT' ? summary : null)
    },
  }
}
