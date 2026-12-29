import { drawArt } from './art'
import { back, chance, easeOut, span } from './ease'
import { drawForest } from './forest'
import { part, type G, type PartId } from './parts'

const [W, H] = [320, 240]
/** The beats, in ms: asleep, one eye, cheeks, spit, wiper, asleep again. */
export const BEATS = { slam: 0, wake: 450, puff: 1150, spit: 1850, hit: 2000, wipe: 2650, end: 4300 }

const goo = document.createElement('canvas')
goo.width = W
goo.height = H
const gg = goo.getContext('2d')!
const PIVOT = [160, 262]
const angleAt = (ms: number) => {
  // Over, a squeaking stop, and back.
  const over = span(ms, BEATS.wipe + 150, 620)
  const home = span(ms, BEATS.wipe + 1050, 520)
  const e = (t: number) => t * t * (3 - 2 * t)
  return -1.42 + 2.84 * (e(over) - e(home))
}

function blob(x: number, y: number, r: number, colour: string): void {
  gg.fillStyle = colour
  gg.beginPath()
  gg.arc(Math.round(x), Math.round(y), r, 0, 7)
  gg.fill()
}

function splash(ms: number): void {
  const grow = easeOut(span(ms, BEATS.hit, 130))
  const slide = span(ms, BEATS.hit + 250, 2600)
  gg.globalCompositeOperation = 'source-over'
  gg.clearRect(0, 0, W, H)
  for (const [colour, more, dx, dy] of [['#4d5a2c', 2.5, 0, 0], ['#9fb05a', 0, 0, 0], ['#c9d68c', -5, -3, -4]] as const) {
    for (let i = 0; i < 34; i++) {
      const a = chance(i, 1) * 7
      const far = chance(i, 2) ** 0.7 * (i < 9 ? 66 : 150) * grow
      const r = (i < 9 ? 20 + chance(i, 3) * 22 : 3 + chance(i, 3) ** 2 * 16) * grow + more
      const x = 158 + Math.cos(a) * far * 1.15
      const y = 112 + Math.sin(a) * far * 0.8 + slide * slide * 26 * chance(i, 5)
      if (r > 1) blob(x + dx, y + dy, r, colour)
      // Runs down the glass.
      if (i % 3 === 0 && more >= 0) {
        const long = slide * (30 + 70 * chance(i, 6))
        gg.fillRect(Math.round(x - 3 - more), Math.round(y), 6 + more * 2, long)
        blob(x, y + long, 4 + more, colour)
      }
    }
  }
}

/** A kiss on the glass. */
function lips(ms: number): void {
  const s = back(span(ms, BEATS.hit, 160))
  gg.globalCompositeOperation = 'source-over'
  gg.clearRect(0, 0, W, H)
  gg.save()
  gg.translate(160, 116)
  gg.rotate(-0.16)
  gg.scale(s * 1.5, s * 1.5)
  for (const [colour, more] of [['#7a2440', 3], ['#d4577c', 0]] as const) {
    gg.fillStyle = colour
    for (const [x, y, rx, ry, turn] of [[-20, -10, 27, 12, -0.35], [20, -10, 27, 12, 0.35], [0, 15, 34, 13, 0]]) {
      gg.beginPath()
      gg.ellipse(x, y, rx + more, ry + more, turn, 0, 7)
      gg.fill()
    }
  }
  gg.globalCompositeOperation = 'destination-out'
  gg.fillRect(-40, 0, 80, 4)
  for (let i = -5; i < 6; i++) gg.fillRect(i * 8 + (i % 2), i % 2 ? -18 : 8, 1.5, 12)
  gg.restore()
}

function wipe(ms: number): void {
  // Everything the rubber has passed stays clean.
  let [lo, hi] = [0, -9]
  for (let t = BEATS.wipe; t <= ms; t += 20) [lo, hi] = [Math.min(lo, angleAt(t)), Math.max(hi, angleAt(t))]
  if (hi < lo) return
  gg.globalCompositeOperation = 'destination-out'
  gg.beginPath()
  gg.moveTo(PIVOT[0], PIVOT[1])
  gg.arc(PIVOT[0], PIVOT[1], 300, lo - Math.PI / 2, hi - Math.PI / 2)
  gg.fill()
}

export function drawCamel(g: G, ms: number, way: number, kiss = false): void {
  const shake = ms < 260 ? 7 * (1 - ms / 260) : ms > BEATS.hit && ms < BEATS.hit + 260 ? 9 * (1 - (ms - BEATS.hit) / 260) : 0
  g.save()
  g.translate(Math.round(Math.sin(ms / 13) * shake), Math.round(Math.cos(ms / 17) * shake))
  drawForest(g, way, 0)

  let id: PartId = 'camelSleep'
  let [x, y, sx, sy, tilt] = [160, 250, 1, 1, 0]
  const breath = Math.sin(ms / 420)
  const again = ms > BEATS.wipe + 900
  if (ms < BEATS.wake || again) {
    sy = 1 + breath * 0.022
    sx = 1 - breath * 0.012
    // It does not even wake up when somebody runs into it.
    const hit = ms < 700 ? Math.exp(-ms / 170) * Math.sin(ms / 42) : 0
    sx += hit * 0.16
    sy -= hit * 0.16
  } else if (ms < BEATS.puff) {
    id = 'camelChew'
    const t = ms - BEATS.wake
    const chew = Math.sin(t / 105)
    tilt = -0.05 * back(span(t, 0, 220))
    y += chew * 2
    x += Math.cos(t / 105) * 3
    sy = 1 + chew * 0.025
  } else if (ms < BEATS.spit) {
    id = 'camelPuff'
    const t = span(ms, BEATS.puff, BEATS.spit - BEATS.puff)
    const pop = back(span(ms, BEATS.puff, 260))
    // Leans away from us, trembling more and more.
    sx = 0.9 + 0.1 * pop + 0.09 * t
    sy = 0.96 + 0.04 * pop - 0.07 * t
    x += Math.sin(ms / 16) * 3 * t
    y += 12 * t
  } else {
    id = kiss ? 'camelPuff' : 'camelSpit'
    const kick = easeOut(span(ms, BEATS.spit, 90)) * (1 - 0.8 * span(ms, BEATS.spit + 200, 500))
    const near = kiss ? 2.4 : 1
    sx = 1 + 0.2 * kick * near
    sy = 1 + 0.24 * kick * near
    y += 16 * kick * near
  }
  part(g, id, x, y, 0.5, 1, tilt, sx, sy)

  if (ms < BEATS.wake || again) {
    g.fillStyle = '#fff3d8'
    for (let i = 0; i < 3; i++) {
      const t = (ms / 1500 + i / 3) % 1
      const s = 3 + Math.round(t * 7)
      const [zx, zy] = [Math.round(232 + t * 34 + Math.sin(t * 9) * 5), Math.round(96 - t * 62)]
      if (t > 0.92 || (ms < 500 && !again)) continue
      g.fillRect(zx, zy, s, 2)
      g.fillRect(zx, zy + s, s, 2)
      for (let k = 0; k < s; k++) g.fillRect(zx + s - 1 - k, zy + k, 2, 2)
    }
  }
  // He comes up from below to see what he ran into, and is gone just in time to be too late.
  const up = back(span(ms, 520, 330)) * (1 - span(ms, BEATS.spit + 60, 90))
  if (ms < BEATS.hit) drawArt(g, ms > BEATS.puff + 250 ? 'oopsSmall' : 'laughSmall', 48, 250 - 104 * up + Math.sin(ms / 260) * 1.5)

  const fly = span(ms, BEATS.spit + 30, BEATS.hit - BEATS.spit - 30)
  if (!kiss && fly > 0 && fly < 1) {
    for (const [c, r] of [['#4d5a2c', 9], ['#9fb05a', 6]] as const) {
      g.fillStyle = c
      g.beginPath()
      g.arc(158, 178 - fly * 66, r + fly * fly * 60, 0, 7)
      g.fill()
    }
  }
  g.restore()

  if (ms >= BEATS.hit && ms < BEATS.wipe + 1700) {
    if (kiss) lips(ms)
    else splash(ms)
    if (ms > BEATS.wipe) wipe(ms)
    g.drawImage(goo, 0, 0)
  }
  const inOut = easeOut(span(ms, BEATS.wipe - 120, 200)) * (1 - span(ms, BEATS.wipe + 1480, 140))
  if (inOut > 0) {
    g.save()
    g.translate(PIVOT[0], PIVOT[1] + 60 * (1 - inOut))
    g.rotate(angleAt(ms))
    g.fillStyle = '#17120f'
    g.fillRect(-4, -262, 8, 262)
    g.fillStyle = '#5b5148'
    g.fillRect(-2, -258, 2, 254)
    g.fillStyle = '#17120f'
    g.fillRect(4, -266, 7, 206)
    g.fillStyle = '#2f3a46'
    g.fillRect(6, -264, 3, 202)
    g.restore()
  }
  if (ms < 90) {
    g.fillStyle = '#fff3d8'
    g.fillRect(0, 0, W, H)
  }
}
