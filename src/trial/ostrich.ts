import { chance, easeOut, span } from '../render/ease'
import { bone, hose, part, type G } from './parts'

/** Follows a target late and swings past it: everything loose on the two of them hangs on one of these. */
class Spring {
  v = 0
  constructor(public x: number, private stiff: number, private damp: number) {}
  step(target: number, dt: number): void {
    this.v += ((target - this.x) * this.stiff - this.v * this.damp) * dt
    this.x += this.v * dt
  }
}

export type Mood = 'run' | 'brake' | 'stare' | 'windup'
interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; feather: boolean }

const HIP = 57
const THIGH = 29
const SHANK = 37
const LANE = 50
const STANCE = 0.36
export const GROUND = 222
export const BRAKE_MS = 700
const STARE_MS = 1700
const WINDUP_MS = 620

export interface Ostrich {
  readonly speed: number
  readonly mood: Mood
  lane: -1 | 1
  steer(to: -1 | 1): void
  brake(): void
  step(ms: number): void
  draw(g: G): void
  /** Called when a foot lands (loudness 0..1). */
  onStep: (loud: number) => void
}

/** Seen from behind: x to the right, y up, z away from us. */
const project = (cx: number, x: number, y: number, z: number): [number, number, number] => {
  const s = 230 / (230 + z)
  return [cx + x * s, GROUND - y * s - z * 0.34, s]
}

/** Where a foot is within its step: on the ground it goes back with the road, then kicks up behind and reaches forward. */
function foot(p: number, reach: number): { z: number; y: number; toe: number } {
  if (p < STANCE) return { z: reach * (1 - (2 * p) / STANCE), y: 0, toe: 0 }
  const t = (p - STANCE) / (1 - STANCE)
  const e = t * t * (3 - 2 * t)
  return { z: -reach + 2 * reach * e, y: 42 * Math.sin(Math.PI * t ** 0.72) * (1 - 0.25 * t), toe: Math.sin(Math.PI * Math.min(1, t * 1.5)) }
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
  let wasDown = [false, false]
  let y = 0
  let lean = 0
  const bodyLean = new Spring(0, 260, 17)
  const riderY = new Spring(0, 420, 14)
  const riderLean = new Spring(0, 150, 9)
  const hat = new Spring(0, 520, 13)
  const headX = new Spring(0, 95, 7.5)
  const headY = new Spring(0, 260, 11)
  const tail = new Spring(0, 170, 7)
  const tailUp = new Spring(1, 200, 8)
  const limbs = new Spring(0, 230, 8)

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
      since = 0
      puff(x, GROUND, 14, 1.3)
      riderY.v += 560
      hat.v += 700
      limbs.v += 24
    },
    step(ms) {
      const dt = ms / 1000
      clock += ms
      since += ms
      if (mood === 'brake' && since > BRAKE_MS) [mood, since] = ['stare', 0]
      else if (mood === 'stare' && since > STARE_MS) [mood, since] = ['windup', 0]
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
      const pace = mood === 'windup' ? 3.6 : mood === 'run' ? 0.6 + 1.55 * speed : 0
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
      const oldY = y
      y = mood === 'run' ? -bob * 5.5 * (0.4 + 0.6 * speed) + (turn < 90 ? -4 * span(turn, 0, 90) : turn < 420 ? 9 * Math.sin(span(turn, 90, 330) * Math.PI) : 0)
        : mood === 'brake' ? -11 * easeOut(span(since, 0, 120)) + 11 * easeOut(span(since, 480, 220))
        : mood === 'windup' ? -7 + Math.sin(since / 22) * 1.4 : breath
      const vy = (y - oldY) / Math.max(dt, 1e-3)
      const sway = mood === 'run' || mood === 'windup' ? Math.sin((phase - STANCE / 2) * 2 * Math.PI) : 0
      bodyLean.step(lean + sway * 0.075, dt)
      riderY.step(y * 1.25 + (mood === 'brake' ? 5 : 0), dt)
      riderLean.step(-bodyLean.x * 0.5 - sway * 0.05, dt)
      hat.step(riderY.x, dt)
      headX.step(x - lean * 26 + (mood === 'windup' ? Math.sin(since / 40) * 3 : 0), dt)
      headY.step(y * 0.55 + (mood === 'brake' ? (since < 160 ? 14 : -4) : mood === 'windup' ? -12 : 0), dt)
      tail.step(-bodyLean.x * 1.6 - sway * 0.16, dt)
      tailUp.step(1 - vy * 0.0016 + (mood === 'brake' ? 0.25 : 0), dt)
      limbs.step(-(riderY.v / 260) + (mood === 'brake' && since < 500 ? 0.9 : 0), dt)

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
      const roll = bodyLean.x
      g.fillStyle = 'rgb(40 20 16 / 0.38)'
      g.beginPath()
      g.ellipse(Math.round(x), GROUND - 1, 31 - y * 0.35, 6, 0, 0, 7)
      g.fill()

      const legs = [-1, 1].map((side, i) => {
        const p = (phase + i * 0.5) % 1
        let f = foot(p, mood === 'windup' ? 20 : 12 + 17 * speed)
        if (mood === 'brake') f = { z: 27 - 14 * span(since, 430, 220), y: 0, toe: -0.6 }
        if (mood === 'stare') f = { z: side * 3, y: Math.max(0, Math.sin(since / 85)) * (i && since > 700 ? 5 : 0), toe: 0 }
        const hipY = HIP + y
        // The joint in the middle points towards us, as a bird's does.
        const d = Math.min(THIGH + SHANK - 0.5, Math.hypot(f.z, hipY - f.y - 8))
        const a = Math.acos((THIGH ** 2 + d * d - SHANK ** 2) / (2 * THIGH * d))
        const down = Math.atan2(f.z, hipY - f.y - 8) - a
        const [kz, ky] = [Math.sin(down) * THIGH, hipY - Math.cos(down) * THIGH]
        const spread = 13 + lean * side * -4
        const cx = x - roll * 10
        return {
          hip: project(cx, side * 13, hipY, 0),
          knee: project(cx, side * (spread + 2), ky, kz),
          ankle: project(x, side * spread, f.y + 8, f.z),
          f, side,
        }
      }).sort((a, b) => b.f.z - a.f.z)

      const shin = ({ knee, ankle, f, side }: (typeof legs)[number]) => {
        bone(g, 'shank', knee[0], knee[1], ankle[0], ankle[1], ankle[2])
        // On the ground we look down on the foot, in the air we see its sole.
        const flat = 0.62 + 0.5 * Math.max(0, f.toe)
        part(g, 'foot', ankle[0], ankle[1] - 1, 0.5, 0.2, -side * 0.1 + roll * 0.5, ankle[2] * 0.95, f.toe < 0 ? 0.5 : flat)
      }
      for (const l of legs) {
        if (l.f.z > 0) shin(l)
        bone(g, 'thigh', l.hip[0], l.hip[1], l.knee[0], l.knee[1], l.knee[2])
      }

      const by = GROUND - HIP - y - 12
      const bx = x - roll * 12
      const nape = [bx + roll * 20, by - 20]
      const staring = mood === 'stare' && since > 240
      const hx = headX.x + (staring ? -self.lane * 34 : roll * 30) + (mood === 'run' ? -self.lane * 15 : -self.lane * 8)
      const hy = 58 - headY.x + (staring ? 13 : 0)
      const bend = [nape[0] + (hx - nape[0]) * 0.25 - (headX.v * 0.05), hy + 34]
      hose(g, 'neck', nape, bend, [hx, hy + 12])
      const tilt = Math.max(-0.5, Math.min(0.5, headX.v * 0.0035)) + roll * 0.4
      if (staring) {
        const turnIn = easeOut(span(since, 240, 160))
        part(g, 'headFront', hx, hy + 14, 0.5, 0.92, Math.sin(since / 300) * 0.05, 0.35 + 0.75 * turnIn, 1.1)
      } else part(g, 'headBack', hx, hy + 14, 0.5, 0.92, tilt, mood === 'stare' ? 1 - span(since, 100, 140) * 0.6 : 1, 1)

      const squash = 1 + Math.max(-0.09, Math.min(0.09, -y * 0.009))
      part(g, 'body', bx, by, 0.5, 0.5, roll, squash, 2 - squash)
      // The plumes hide where the legs begin.
      for (const l of legs) if (l.f.z <= 0) shin(l)
      part(g, 'tail', bx - roll * 20, by + 25, 0.5, 0.94, roll + tail.x, 0.94, tailUp.x * 0.86)

      // He sits on top, a moment behind everything the bird does.
      const ry = GROUND - HIP - riderY.x - 24
      const rx = bx + roll * 16
      const ra = roll * 0.6 + riderLean.x
      const flap = Math.max(-0.9, Math.min(1.5, limbs.x))
      g.save()
      g.translate(rx, ry)
      g.rotate(ra)
      const [w, h] = [72, 73]
      const limb = (id: 'armL' | 'armR' | 'bootL' | 'bootR', jx: number, jy: number, a: number) => part(g, id, (jx - 0.5) * w, (jy - 0.9) * h, jx, (jy - 0) * 1, a)
      limb('bootL', 0.27, 0.8, flap * 0.7)
      limb('bootR', 0.73, 0.8, -flap * 0.7)
      limb('armL', 0.27, 0.48, flap)
      limb('armR', 0.73, 0.48, -flap)
      part(g, 'riderBody', 0, 0, 0.5, 0.9)
      part(g, 'riderHead', 0, (0.33 - 0.9) * h - (hat.x - riderY.x) * 0.55, 0.5, 0.33, riderLean.x * 1.4)
      g.restore()

      for (const p of puffs) {
        const t = p.age / p.life
        const r = Math.max(1, Math.round(p.size * (0.5 + t) * (t > 0.7 ? (1 - t) / 0.3 : 1)))
        g.fillStyle = t < 0.4 ? '#e2b98a' : '#c4936a'
        g.beginPath()
        g.arc(Math.round(p.x), Math.round(p.y), r, 0, 7)
        g.fill()
      }
    },
  }
  return self
}
