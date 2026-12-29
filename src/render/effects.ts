import type { Fx } from './director'
import { drawArt } from './art'
import { chance, easeOut, span } from './ease'

type G = CanvasRenderingContext2D
const W = 320
const H = 240

const dot = (g: G, x: number, y: number, size: number) => g.fillRect(Math.round(x), Math.round(y), size, size)

/** Chips of rock from a blow, and glitter from a nugget. */
export function drawBursts(g: G, fx: Fx): void {
  if (fx.hit && fx.hit.age < 650) {
    const t = fx.hit.age / 1000
    const [x, y] = [160 + fx.hit.side * 62, fx.hit.side ? 140 : 96]
    for (let i = 0; i < 20; i++) {
      const a = chance(i, 1) * Math.PI * 2
      const v = 50 + chance(i, 2) * 130
      g.fillStyle = ['#8a6a4a', '#5d4634', '#b99a74'][i % 3]
      dot(g, x + Math.cos(a) * v * t, y + Math.sin(a) * v * t - 60 * t + 330 * t * t, 2 + (i % 3))
    }
  }
  if (fx.gold && fx.gold.age < 520) {
    const t = fx.gold.age / 520
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      const far = 10 + easeOut(t) * (24 + chance(i, 3) * 26)
      g.fillStyle = i % 2 ? '#ffd400' : '#fff6c2'
      dot(g, 160 + fx.gold.side * 74 + Math.cos(a) * far, 138 + Math.sin(a) * far, t < 0.6 ? 3 : 2)
    }
  }
}

/** What he sees after a blow. */
export function drawStars(g: G, fx: Fx): void {
  if (!fx.hit || fx.hit.age < 120 || fx.hit.age > 1700) return
  const t = fx.hit.age
  for (let i = 0; i < 4; i++) {
    const a = t / 190 + (i * Math.PI) / 2
    const [x, y] = [Math.round(160 + Math.cos(a) * 34), Math.round(112 + Math.sin(a) * 9)]
    g.fillStyle = Math.sin(a) > 0 ? '#fff6e0' : '#a9a294'
    g.fillRect(x - 3, y, 7, 1)
    g.fillRect(x, y - 3, 1, 7)
    g.fillRect(x - 1, y - 1, 3, 3)
  }
}

/** The lamp that was just lost drops out of the row. */
export function drawLostLamp(g: G, fx: Fx): void {
  if (!fx.lost || fx.lost.age > 700) return
  const t = fx.lost.age / 700
  g.save()
  g.globalAlpha = 1 - t
  drawArt(g, 'life', 18 + fx.lost.side * 22 + Math.sin(t * 9) * 3, 7 + 70 * t * t)
  g.restore()
}

/** Glitter that rises for as long as the scene lasts. */
export function drawGlitter(g: G, ms: number, colours: string[], count = 26): void {
  for (let i = 0; i < count; i++) {
    const t = (ms / (1800 + chance(i, 4) * 1600) + chance(i, 5)) % 1
    g.fillStyle = colours[i % colours.length]
    g.globalAlpha = Math.sin(t * Math.PI)
    dot(g, chance(i, 6) * W + Math.sin(t * 7 + i) * 6, H - t * (H + 10), i % 3 ? 2 : 3)
  }
  g.globalAlpha = 1
}

/** Paper for a new record, never in the colours that mean danger or gold. */
export function drawConfetti(g: G, ms: number): void {
  for (let i = 0; i < 46; i++) {
    const t = ms / 1000 - chance(i, 1) * 1.6
    if (t < 0) continue
    const y = ((t * (48 + chance(i, 2) * 50)) % (H + 20)) - 10
    g.fillStyle = ['#7fb9bb', '#f4e3a8', '#7ccf9f', '#c9a2c4'][i % 4]
    const flat = Math.abs(Math.sin(t * 5 + i))
    g.fillRect(Math.round(chance(i, 3) * W + Math.sin(t * 2 + i) * 9), Math.round(y), 5, Math.max(1, Math.round(flat * 5)))
  }
}

/** Beams that turn slowly behind something precious. */
export function drawRays(g: G, x: number, y: number, ms: number): void {
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.fillStyle = 'rgb(255 226 150 / 0.1)'
  g.translate(x, y)
  g.rotate(ms / 5200)
  const grown = easeOut(span(ms, 150, 700)) * 260
  for (let i = 0; i < 9; i++) {
    g.rotate((Math.PI * 2) / 9)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(grown, -grown * 0.13)
    g.lineTo(grown, grown * 0.13)
    g.fill()
  }
  g.restore()
}

/** Air and grit rushing up past whoever falls. */
export function drawRush(g: G, ms: number): void {
  for (let i = 0; i < 22; i++) {
    const y = H + 30 - ((ms * (0.35 + chance(i, 1) * 0.4) + chance(i, 2) * 300) % (H + 60))
    g.fillStyle = i % 3 ? 'rgb(214 226 255 / 0.22)' : 'rgb(138 106 74 / 0.9)'
    if (i % 3) g.fillRect(Math.round(chance(i, 3) * W), Math.round(y), 1, 26)
    else dot(g, chance(i, 3) * W, y, 3)
  }
}
