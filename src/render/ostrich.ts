import { chance, easeOut, span } from './ease'
import { band, part, type G, type PartId } from './parts'

/** Follows a target late and swings past it: everything loose on the two of them hangs on one of these. */
class Spring {
  v = 0
  constructor(public x: number, private stiff: number, private damp: number) {}
  step(target: number, dt: number): void {
    this.v += ((target - this.x) * this.stiff - this.v * this.damp) * dt
    this.x += this.v * dt
  }
}

/** Small scenes between the two of them, played while everything else goes on. */
export type Act = 'glare' | 'snatch' | 'giveBack' | 'peck'
const ACT_MS: Record<Act, number> = { glare: 1150, snatch: 1100, giveBack: 1000, peck: 1250 }

export type Mood = 'run' | 'brake' | 'stare' | 'windup'
interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; feather: boolean }

/** In the drawings: the row where legs meet body, the middle, and how high that row stands above the feet. */
const SEAM = 114
const MIDDLE = 81
const HIP = 61
const LANE = 50
/** One step cycle: which drawing, and until when. */
const CYCLE: [number, PartId][] = [[0.15, 'legs1'], [0.32, 'legs7'], [0.5, 'legs8'], [0.65, 'legs6'], [0.82, 'legs3'], [1, 'legs4']]
const STANCE = 0.32
export const GROUND = 222
export const BRAKE_MS = 700
const STARE_MS = 1700
const WINDUP_MS = 620

export interface Ostrich {
  readonly speed: number
  readonly mood: Mood
  lane: -1 | 1
  /** After braking he stands and stares until this is false. */
  waiting: boolean
  /** 1 is his usual pace. */
  rush: number
  readonly hatless: boolean
  act(name: Act): void
  /** Stands there from the start, without having braked. */
  stand(): void
  steer(to: -1 | 1): void
  brake(): void
  /** Ends the staring now. */
  hurry(): void
  step(ms: number): void
  draw(g: G): void
  /** Called when a foot lands (loudness 0..1). */
  onStep: (loud: number) => void
}

export function createOstrich(): Ostrich {
  let clock = 0
  let phase = 0
  let speed = 1
  let mood: Mood = 'run'
  let since = 0
  let x = LANE
  let from = LANE
  let turn = Infinity
  let puffs: Puff[] = []
  let made = 0
  let acting: { name: Act; ms: number } | null = null
  let hatAt: 'head' | 'beak' | 'air' = 'head'
  let hatAir = 0
  let cross = false
  let wasDown = [false, false]
  let y = 0
  let lean = 0
  const bodyLean = new Spring(0, 260, 17)
  const riderY = new Spring(0, 420, 14)
  const riderLean = new Spring(0, 150, 9)
  const hat = new Spring(0, 520, 13)
  const headX = new Spring(0, 95, 7.5)
  const headY = new Spring(0, 260, 11)
  const bend = new Spring(0, 120, 7)

  const puff = (px: number, py: number, n: number, force: number, feather = false) => {
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [chance(made, 1), chance(made, 2), chance(made++, 3)]
      puffs.push({ x: px + (a - 0.5) * 16, y: py, vx: (a - 0.5) * 70 * force, vy: -(10 + b * 45) * force, age: 0, life: 260 + c * 380, size: 3 + b * 5 * force, feather })
    }
  }

  const self: Ostrich = {
    get speed() { return speed },
    get mood() { return mood },
    lane: 1,
    waiting: false,
    rush: 1,
    get hatless() { return hatAt !== 'head' },
    act(name) {
      if (name === 'snatch' && hatAt !== 'head') return
      if (name === 'giveBack' && hatAt !== 'beak') return
      acting = { name, ms: 0 }
    },
    stand() {
      mood = 'stare'
      since = 0
      speed = 0
      cross = false
      self.waiting = true
    },
    onStep: () => {},
    steer(to) {
      if (to === self.lane || mood === 'brake' || mood === 'stare') return
      self.lane = to
      from = x
      turn = 0
    },
    brake() {
      if (mood !== 'run') return
      mood = 'brake'
      cross = true
      since = 0
      puff(x, GROUND, 14, 1.3)
      riderY.v += 330
      hat.v += 330
    },
    hurry() {
      self.waiting = false
      if (mood === 'brake' || mood === 'stare') [mood, since] = ['windup', 0]
    },
    step(ms) {
      const dt = ms / 1000
      clock += ms
      since += ms
      if (acting) {
        const before = acting.ms
        acting.ms += ms
        const at = (t: number) => before < t && acting!.ms >= t
        if (acting.name === 'snatch' && at(430)) {
          hatAt = 'beak'
          riderY.v += 120
        }
        if (acting.name === 'giveBack' && at(320)) [hatAt, hatAir] = ['air', 0]
        if (acting.name === 'peck' && (at(260) || at(560) || at(860))) {
          riderLean.v -= 3.2
          hat.v += 90
        }
        if (acting.ms >= ACT_MS[acting.name]) acting = null
      }
      if (hatAt === 'air') {
        hatAir += ms
        if (hatAir >= 420) {
          hatAt = 'head'
          hat.v -= 170
          riderY.v -= 90
        }
      }
      if (mood === 'brake' && since > BRAKE_MS) [mood, since] = ['stare', 0]
      else if (mood === 'stare' && !self.waiting && since > STARE_MS) [mood, since] = ['windup', 0]
      else if (mood === 'windup' && since > WINDUP_MS) {
        ;[mood, since] = ['run', 0]
        puff(x, GROUND, 12, 1.5)
        riderY.v -= 160
        riderLean.v += 3
      }
      const want = mood === 'run' ? 1 : 0
      speed += (want - speed) * Math.min(1, dt * (mood === 'brake' ? 7 : 5))

      // A change of lane: first the other way and down, then across in one long stride.
      if (turn < Infinity) {
        turn += ms
        const to = self.lane * LANE
        const dir = Math.sign(to - from)
        const ready = span(turn, 0, 90)
        const go = span(turn, 90, 330)
        x = from - dir * 5 * Math.sin(ready * Math.PI * 0.5) * (1 - go) + (to - from) * (go * go * (3 - 2 * go))
        lean = go < 0.75 ? dir * (go > 0 ? 0.3 * Math.sin((go / 0.75) * Math.PI) : -0.1 * ready) : -dir * 0.12 * Math.sin(((go - 0.75) / 0.25) * Math.PI)
        if (go >= 1) {
          turn = Infinity
          lean = 0
          puff(x + dir * 14, GROUND, 6, 1)
        }
      } else x += (self.lane * LANE - x) * Math.min(1, dt * 10)

      // In the wind-up the legs already race while the road stands still.
      const pace = mood === 'windup' ? 3.6 : mood === 'run' ? (0.6 + 1.55 * speed) * self.rush : 0
      phase = (phase + pace * dt) % 1
      for (const side of [0, 1]) {
        const p = (phase + side * 0.5) % 1
        const down = p < STANCE && pace > 0
        if (down && !wasDown[side]) {
          puff(x + (side ? 11 : -11), GROUND - 4, mood === 'windup' ? 4 : 3, mood === 'windup' ? 1.3 : 0.75)
          self.onStep(mood === 'windup' ? 0.5 : 1)
        }
        wasDown[side] = down
      }
      if (mood === 'brake' && since < 420 && Math.floor(since / 30) !== Math.floor((since - ms) / 30)) puff(x, GROUND, 3, 1.2)

      // Lowest just after a foot lands, highest while both are in the air.
      const bob = Math.cos((phase - STANCE * 0.55) * 4 * Math.PI)
      const breath = Math.sin(clock / 260) * 1.2
      y = mood === 'run' ? -bob * 6 * (0.4 + 0.6 * speed) + (turn < 90 ? -4 * span(turn, 0, 90) : turn < 420 ? 9 * Math.sin(span(turn, 90, 330) * Math.PI) : 0)
        : mood === 'brake' ? -11 * easeOut(span(since, 0, 120)) + 11 * easeOut(span(since, 480, 220))
        : mood === 'windup' ? -7 + Math.sin(since / 22) * 1.4 : breath
      const sway = mood === 'run' || mood === 'windup' ? Math.sin((phase - STANCE / 2) * 2 * Math.PI) : 0
      bodyLean.step(lean + sway * 0.075, dt)
      riderY.step(y * 1.25 + (mood === 'brake' ? 5 : 0), dt)
      riderLean.step(-bodyLean.x * 0.5 - sway * 0.05, dt)
      hat.step(riderY.x, dt)
      headX.step(x - lean * 26 + (mood === 'windup' ? Math.sin(since / 40) * 3 : 0), dt)
      headY.step(y * 0.55 + (mood === 'brake' ? (since < 160 ? 14 : -4) : mood === 'windup' ? -12 : 0), dt)
      bend.step(-lean * 30 - sway * 2.5, dt)

      for (const p of puffs) {
        p.age += ms
        p.x += p.vx * dt
        p.y += p.vy * dt + speed * 34 * dt
        p.vx *= 1 - 2 * dt
        p.vy += (p.feather ? 30 : 60) * dt
      }
      puffs = puffs.filter((p) => p.age < p.life)
    },
    draw(g) {
      g.fillStyle = 'rgb(6 14 14 / 0.5)'
      g.beginPath()
      g.ellipse(Math.round(x), GROUND - 1, 31 - y * 0.35, 6, 0, 0, 7)
      g.fill()

      const hipY = GROUND - HIP - y
      const planted = mood === 'brake' || mood === 'stare'
      const legs = planted ? 'legsStand' : CYCLE.find(([until]) => phase < until)![1]
      const onGround = planted || phase % 0.5 < STANCE
      // A foot on the ground stays there: the leg gives instead.
      const reach = onGround ? (GROUND + 3 - hipY) / HIP : 1
      g.imageSmoothingEnabled = false
      part(g, legs, x, hipY, MIDDLE / 162, 4 / 72, bodyLean.x * 0.45, 1, reach)

      g.save()
      g.translate(x, hipY)
      g.rotate(bodyLean.x * 0.6)
      // The higher up, the later it follows: sideways as a curve, and upwards from the seat on.
      const lag = Math.max(-5, Math.min(13, riderY.x - y * 1.25))
      const side = (d: number) => bend.x * (d / 100) ** 2
      const lift = (d: number) => d + lag * Math.min(1, Math.max(0, (d - 22) / 26))
      const neckUp = headY.x - y * 0.4
      const staring = mood === 'stare'
      const angry = staring && cross
      const nod = angry ? Math.sin(since / 210) * 0.07 : 0
      const tilt = Math.max(-0.35, Math.min(0.35, headX.v * 0.0022)) + (headX.x - x) * 0.006 + nod
      // How far the head has turned round to him, and what it does there.
      const t = acting?.ms ?? 0
      const turned = acting ? Math.min(span(t, 0, 170), 1 - span(t, ACT_MS[acting.name] - 190, 170)) : 0
      const dips = acting?.name === 'peck' ? [200, 500, 800] : acting?.name === 'snatch' ? [330] : []
      const dip = dips.reduce((d, at) => d + Math.sin(span(t, at, 190) * Math.PI), 0)
      const glare = acting?.name === 'glare' ? 0.18 * Math.min(1, turned * 1.5) : 0
      const grow = (angry ? 1 + 0.16 * easeOut(span(since, 80, 160)) : 1) + glare
      const face = turned > 0.5 ? -1 : 1
      const thin = 0.35 + 0.65 * Math.abs(1 - 2 * turned)
      const [neck, hold] = [91, 58]
      g.save()
      g.translate(neck - MIDDLE + side(60) - dip * 7, -lift(56) - Math.max(-5, Math.min(9, neckUp)) + dip * 11)
      g.rotate(tilt - dip * 0.35 + (acting?.name === 'glare' ? Math.sin(t / 90) * 0.05 : 0))
      g.scale(face * thin * grow, grow)
      band(g, 'birdHead', 0, 66, -neck, -hold, 66)
      if (hatAt === 'beak') {
        g.translate(112 - neck, 30 - hold)
        g.rotate(0.5 + Math.sin(clock / 90) * 0.12)
        band(g, 'minerHead', 22, 20, -66, -8, 20)
      }
      g.restore()
      const bald = hatAt !== 'head'
      for (let row = bald ? 44 : 40; row < SEAM; row += 2) {
        const d = SEAM - row
        const top = -lift(d)
        band(g, 'torso', row, 2, Math.round(-MIDDLE + side(d)), top, -lift(d - 2) - top + 0.8)
      }
      const hatUp = Math.max(-3, Math.min(9, (hat.x - riderY.x) * 0.5))
      if (!bald) part(g, 'minerHead', 64 - MIDDLE + side(62), -lift(60) - hatUp, 64 / 162, 54 / 115, riderLean.x * 0.9)
      else {
        g.save()
        g.translate(64 - MIDDLE + side(62), -lift(60))
        g.rotate(riderLean.x * 0.9)
        // Now everybody knows why he never takes it off.
        for (const [r, colour] of [[14, '#4a2416'], [12.5, '#d98d5c']] as const) {
          g.fillStyle = colour
          g.beginPath()
          g.ellipse(2, -13, r, r * 0.86, 0, Math.PI, Math.PI * 2)
          g.rect(2 - r, -13.5, r * 2, 5)
          g.fill()
        }
        g.fillStyle = '#f3bd92'
        g.fillRect(-4, -22, 5, 2)
        g.fillStyle = '#cfcac0'
        for (const [hx, high] of [[0, 5], [3, 7], [6, 4]]) g.fillRect(hx, -24 - high + Math.round(Math.sin(clock / 70 + hx)), 1, high)
        band(g, 'minerHead', 41, 24, -64, -13, 24)
        g.restore()
        if (hatAt === 'air') {
          const u = Math.min(1, hatAir / 420)
          g.save()
          g.translate(72 - MIDDLE - 8 * u, -SEAM + 28 + 6 * u - Math.sin(u * Math.PI) * 34)
          g.rotate(u * Math.PI * 2)
          band(g, 'minerHead', 22, 20, -66, -10, 20)
          g.restore()
        }
      }
      g.restore()

      for (const p of puffs) {
        const t = p.age / p.life
        const r = Math.max(1, Math.round(p.size * (0.5 + t) * (t > 0.7 ? (1 - t) / 0.3 : 1)))
        g.fillStyle = t < 0.4 ? '#8d8a62' : '#5f6a4c'
        g.beginPath()
        g.arc(Math.round(p.x), Math.round(p.y), r, 0, 7)
        g.fill()
      }
    },
  }
  return self
}
