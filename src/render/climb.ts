import type { SoundName } from '../audio'
import treeUrl from '../art/bg_tree.webp?inline'
import { CLIMB, ropeToBe, type Climb, type ClimbEvent, type Foe } from '../sim/climb'
import { LIVES, TIMING } from '../sim/config'
import { drawArt, type ArtId } from './art'
import { turned } from './bones'
import { between, climbing, dangling, hatIn, leaping, poseOf, SIZE, smooth, type Hold } from './climb-moves'
import { back, chance, easeOut, span } from './ease'
import { oval } from './map'
import { part, type G, type PartId } from './parts'
import { drawMiner, type Pose } from './puppet'

const [W, H] = [320, 240]
/** Where each rope hangs, where his fist is, and how fast the tree comes down past him. */
const ROPES = [96, 172, 248]
const FIST = 118
const PACE = 0.075
const LEAP_MS = 300
const PULL_MS = 420
/** Where the fist is in the drawing, in shares of its width. */
const GRIP = { monkey: 0.398 }
const TREE_H = 597
/** When a film cuts to its close-up. */
const CLOSE_MS = 850

const tree = new Image()
export const loadTree = (): Promise<void> => {
  tree.src = treeUrl
  return tree.decode()
}
/** The tree from the ground (0) to the aerial (1). */
export function drawTree(g: G, share: number, dx = 0): void {
  g.imageSmoothingEnabled = false
  g.drawImage(tree, Math.round(dx) - 8, Math.round(-(TREE_H - H - 12) * (1 - share)) - 6)
}

export interface ClimbView {
  onEvent(e: ClimbEvent, c: Climb): void
  step(c: Climb, ms: number): void
  draw(g: G, c: Climb, still: boolean): void
  drawGoal(g: G, ms: number, still: boolean): void
}

export function createClimbView(play: (name: SoundName) => void): ClimbView {
  let shown: Climb | null = null
  let clock = 0
  let from = 1
  let last = 1
  let leapt = LEAP_MS
  let pulls = 0
  /** How far each rope is pushed aside, and how fast. */
  const swing = [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }]

  /** A rope hangs still at the top of the picture and swings at the bottom. */
  const ropeX = (i: number, y: number, still: boolean) =>
    ROPES[i] + (still ? 0 : swing[i].x * (0.35 + y / H) + Math.sin(clock / 900 + i * 2 + y / 90) * 1.6)

  function ropes(g: G, up: number, still: boolean): void {
    for (let i = 0; i < 3; i++) for (let y = -4; y < H + 4; y += 4) {
      const x = Math.round(ropeX(i, y, still))
      const twist = (((y - Math.round(up)) >> 2) % 3 + 3) % 3
      g.fillStyle = '#22160e'
      g.fillRect(x - 4, y, 8, 4)
      g.fillStyle = '#8a6a42'
      g.fillRect(x - 3, y, 6, 4)
      g.fillStyle = '#c9a56c'
      g.fillRect(x - 3 + twist * 2, y, 2, 4)
    }
  }

  function foe(g: G, kind: Foe, rope: number, left: number, still: boolean): void {
    let y = FIST - left * PACE
    // A jackfruit shakes at the top of the picture, so that nobody can say they did not see it, and then drops.
    if (kind === 'fruit') y = left > 800 ? Math.max(y, 6) : 6 + (FIST - 6) * (1 - Math.max(0, left) / 800) ** 1.6 + Math.max(0, -left) * 0.45
    const x = ropeX(rope, y, still)
    oval(g, x, y + (kind === 'fruit' ? 24 : 34), 38, 10, '#e2512b')
    oval(g, x, y + (kind === 'fruit' ? 24 : 34), 33, 8, 'rgb(58 29 22 / 0.85)')
    if (kind === 'monkey') part(g, 'monkey', x, y - 38, GRIP.monkey, 0.04, still ? 0 : Math.sin(clock / 230 + rope) * 0.22)
    else if (kind === 'snake') part(g, 'snake', x, y + 42, 0.5, 1, 0, 1, still ? 1 : 1 + Math.sin(clock / 260) * 0.03)
    else part(g, 'fruit', x, y - 34, 0.5, 0, still ? 0 : Math.sin(clock / (left > 800 ? 34 : 60)) * 0.12)
  }

  /** Leaves close to the eye, faster than the tree: they are what makes it feel high. */
  function leaves(g: G, up: number): void {
    for (let i = 0; i < 7; i++) {
      const loop = 640
      const y = ((i * 97 + up * 1.7) % loop) - 120
      const right = i % 2 === 0
      const id: PartId = i % 3 ? 'canopy2' : 'fern0'
      part(g, id, right ? W + 26 : -26, y, 0.5, 0.5, right ? -0.5 : 0.5, right ? -1 : 1, 1)
    }
  }

  /** How he hangs on the rope he is on, or between two. */
  function hold(c: Climb, still: boolean): Hold {
    const on = (i: number) => climbing(still ? 0 : pulls, FIST, PACE, (y) => ropeX(i, y, still))
    const h = leapt < LEAP_MS && !still ? leaping(on(from), on(c.rope), leapt / LEAP_MS) : on(c.rope)
    return still ? h : { ...h, turn: h.turn - swing[c.rope].v * 70 }
  }
  function drawHim(g: G, h: Hold, face: Pose['face'], hat: Pose['hat'], still: boolean, fists = { near: true, far: true }): void {
    g.save()
    g.translate(...h.hips)
    g.scale(SIZE, SIZE)
    drawMiner(g, poseOf(h, { face, hat, fists, scarf: 165 - h.turn * 2 + (still ? 0 : Math.sin(clock / 210) * 9) }))
    g.restore()
  }

  function miner(g: G, c: Climb, still: boolean): void {
    const h = hold(c, still)
    // Now and then he looks down, and wishes he had not.
    const t = pulls % 7600
    const looks = still ? 0 : smooth(span(t, 5200, 260)) * (1 - smooth(span(t, 6500, 260)))
    const leaps = leapt < LEAP_MS && !still
    drawHim(g, { ...h, head: h.head + looks * 16 }, leaps ? 2 : looks > 0.5 ? 1 : 0, [0, leaps ? -7 * Math.sin((leapt / LEAP_MS) * Math.PI) : 0, 0], still)
  }

  function film(g: G, c: Climb, still: boolean): void {
    const t = c.sinceMs
    const rest = c.lastsMs - t
    const x = ropeX(c.rope, FIST, still)
    // With no lamp left there is nothing to hold on to.
    const drop = c.lives ? 0 : 300 * span(t, 1700, 800) ** 2
    const slide = still ? 0 : 26 * easeOut(span(t, 60, 300))
    if (c.met === 'snake' && t < CLOSE_MS + 200) part(g, 'snake', x, FIST + 6, 0.5, 1)
    // Into the blow and out of it he passes through his usual hold.
    const grip = FIST - 4 + slide
    const free = still ? 1 : smooth(span(t, 0, 130)) * (c.lives ? smooth(span(rest, 0, CLIMB.catchMs)) : 1)
    const h = between(hold(c, still), dangling(still ? 1600 : t, [ropeX(c.rope, grip, still), grip], drop), free)
    const face = rest < CLIMB.catchMs * 0.6 && c.lives ? 0 : c.met === 'fruit' && t < 1500 && !drop ? 3 : t < 900 || drop ? 2 : 1
    drawHim(g, h, face, still ? [0, 0, 0] : hatIn(c.met, t, rest, CLIMB.catchMs), still, { near: free < 0.3, far: !drop })
    const [hx, hy] = turned([0, -88 * SIZE], h.turn)
    if (c.met === 'fruit') {
      // It bounces off his head, and stars come out.
      const u = span(t, 0, 900)
      if (u < 1) part(g, 'fruit', x + 24 + u * 90, FIST - 4 - 260 * u * (0.5 - u), 0.5, 0.5, u * 7)
      if (!still && !drop) for (let i = 0; i < 5; i++) {
        const a = t / 210 + (i * Math.PI * 2) / 5
        const [sx, sy] = [h.hips[0] + hx + Math.cos(a) * 30, h.hips[1] + hy + Math.sin(a) * 8]
        g.fillStyle = '#fff3c4'
        g.fillRect(Math.round(sx) - 3, Math.round(sy) - 1, 7, 3)
        g.fillRect(Math.round(sx) - 1, Math.round(sy) - 3, 3, 7)
      }
      return
    }
    // The other two come up to the glass to have their laugh.
    const near = still ? Number(t > CLOSE_MS && rest > CLIMB.catchMs) : back(span(t, CLOSE_MS, 260)) * (1 - span(CLIMB.catchMs - rest, 0, 200))
    if (near <= 0) return
    const hop = still ? 0 : Math.abs(Math.sin(t / 105)) * 9
    if (c.met === 'monkey') part(g, 'monkeyHat', c.rope === 2 ? 96 : 226, 246 + 190 * (1 - near) - hop, 0.5, 1, still ? 0 : Math.sin(t / 210) * 0.05, 1.55)
    else part(g, 'snake', c.rope === 2 ? 96 : 226, 262 + 230 * (1 - near), 0.5, 1, still ? 0 : Math.sin(t / 260) * 0.07, c.rope === 2 ? 2 : -2, 2)
  }

  return {
    onEvent(e, c) {
      if (e.type === 'hop') play('lean')
      if (e.type === 'thud') play(e.kind === 'fruit' ? 'bonk' : e.kind === 'monkey' ? 'squawk' : 'boing')
      if (e.type === 'thud' && !c.lives) play('fall')
    },
    step(c, ms) {
      if (shown !== c) {
        shown = c
        from = last = c.rope
        leapt = LEAP_MS
        pulls = 0
      }
      if (last !== c.rope) {
        from = last
        // The rope he leaves is kicked away, the one he lands on is carried along.
        swing[last].v += (last - c.rope) * 0.12
        last = c.rope
        leapt = 0
      }
      const before = leapt
      leapt = Math.min(LEAP_MS, leapt + ms)
      if (before < LEAP_MS && leapt === LEAP_MS) {
        swing[c.rope].v += (c.rope - from) * 0.2
        play('stepFast')
      }
      if (c.status === 'climbing') {
        const n = Math.floor(pulls / PULL_MS)
        pulls += ms
        if (Math.floor(pulls / PULL_MS) !== n) play('step')
      }
      clock += ms
      for (const s of swing) {
        s.v += (-s.x * 0.00006 - s.v * 0.0032) * ms
        s.x += s.v * ms
      }
    },
    draw(g, c, still) {
      const up = c.upMs * PACE
      drawTree(g, c.upMs / CLIMB.topMs, still ? 0 : (172 - ropeX(c.rope, FIST, still)) * 0.06)
      ropes(g, up, still)
      for (let i = c.rows.length - 1; i >= 0; i--) {
        const row = c.rows[i]
        const left = row.at - c.upMs
        if (left > row.lead || left < -1900) continue
        g.save()
        g.globalAlpha = Math.min(1, (row.lead - left) / 200)
        const hit = c.status === 'hit' && i === c.nextRow - 1
        for (const b of row.blocks) if (!(hit && b.rope === c.rope)) foe(g, b.kind, b.rope, left, still)
        if (row.gem !== null && (i >= c.nextRow || row.gem !== c.rope)) {
          const y = FIST - left * PACE
          drawArt(g, `gold${still ? 0 : Math.floor(clock / 110) % 4}` as ArtId, ropeX(row.gem, y, still), y - 10)
        }
        g.restore()
      }
      const later = ropeToBe(c)
      if (c.status === 'climbing' && later !== c.rope) {
        g.strokeStyle = '#f4e3a8'
        g.lineWidth = 2
        g.setLineDash([5, 4])
        g.beginPath()
        g.ellipse(ropeX(later, FIST, still), FIST + 4, 15, 12, 0, 0, 7)
        g.stroke()
        g.setLineDash([])
      }
      if (c.status === 'hit' || c.status === 'dead') film(g, c, still)
      else miner(g, c, still)
      if (!still && c.upMs < CLIMB.topMs * 0.8) leaves(g, up)
      const dark = c.upMs < 320 ? 1 - c.upMs / 320 : 0
      if (dark) {
        g.fillStyle = `rgb(8 18 18 / ${dark})`
        g.fillRect(-8, -8, W + 16, H + 16)
      }
      for (let i = 0; i < LIVES; i++) drawArt(g, i < c.lives ? 'life' : 'lifeLost', 18 + i * 22, 7)
      ladder(g, c.upMs / CLIMB.topMs)
    },
    drawGoal(g, ms, still) {
      if (ms < TIMING.sip) {
        drawTree(g, 1)
        ropes(g, 0, still)
        const jolt = still ? 0 : Math.sin(ms / 60) * 3 * (1 - span(ms, 900, 500))
const rope = ropeX(1, 100, still) + jolt
        const turning = still ? 0 : ms / 190
        drawHim(g, {
          hips: [rope - 15, 160 + Math.sin(turning) * 2], turn: Math.sin(turning) * 4, head: -10 + Math.sin(turning - 0.6) * 7,
          near: [rope, 116], far: [rope + 20 + Math.cos(turning) * 9, 88 + Math.sin(turning) * 7],
          nearLeg: [34 + 8 * Math.sin(turning), -52], farLeg: [-32 + 8 * Math.sin(turning), 50],
        }, ms % 700 < 460 ? 0 : 1, [0, 0, 0], still, { near: true, far: false })
        // Something is coming in.
        g.strokeStyle = '#fff3c4'
        g.lineWidth = 2
        for (let i = 0; i < 3; i++) {
          const u = still ? (i + 1) / 3 : (ms / 900 + i / 3) % 1
          g.globalAlpha = 1 - u * 0.9
          g.beginPath()
          g.arc(196, 26, 8 + u * 46, 0, 7)
          g.stroke()
        }
        g.globalAlpha = 1
        return
      }
      advert(g, ms - TIMING.sip, still)
    },
  }
}
/** How far it still is, up the side of the picture. */
function ladder(g: G, share: number): void {
  const [x, top, high] = [306, 44, 150]
  g.fillStyle = 'rgb(8 18 18 / 0.7)'
  g.fillRect(x - 3, top - 3, 8, high + 6)
  g.fillStyle = '#7fce8d'
  const h = Math.round(high * share)
  g.fillRect(x - 1, top + high - h, 4, h)
  g.fillStyle = '#fff3c4'
  g.fillRect(x - 5, top + high - h - 2, 12, 4)
}

/** What the aerial catches: the bird, selling juice. */
function advert(g: G, ms: number, still: boolean): void {
  g.fillStyle = '#f2b63c'
  g.fillRect(-8, -8, W + 16, H + 16)
  const turn = still ? 0 : ms / 2600
  for (let i = 0; i < 12; i++) {
    const a = turn + (i * Math.PI) / 6
    g.fillStyle = '#e8963a'
    g.beginPath()
    g.moveTo(160, 124)
    g.lineTo(160 + Math.cos(a) * 260, 124 + Math.sin(a) * 260)
    g.lineTo(160 + Math.cos(a + 0.26) * 260, 124 + Math.sin(a + 0.26) * 260)
    g.fill()
  }
  const pop = still ? 1 : back(span(ms, 80, 320))
  const beat = still ? 0 : Math.sin(ms / 130)
  part(g, 'juice', 92, 232, 0.5, 1, beat * 0.05, 1.5 * pop)
  const slide = still ? 0 : 200 * (1 - back(span(ms, 200, 380)))
  part(g, 'birdHead', 222 + slide, 252, 0.64, 0.62, beat * 0.07, -2.7, 2.7)
  for (let i = 0; i < 8; i++) {
    const [x, y] = [30 + chance(i, 2) * 260, 24 + chance(i, 3) * 70]
    const s = 2 + Math.round(3 * Math.abs(Math.sin((still ? 0 : ms / 240) + i)))
    g.fillStyle = '#fff'
    g.fillRect(x - s, y - 1, s * 2 + 1, 3)
    g.fillRect(x - 1, y - s, 3, s * 2 + 1)
  }
  // Snow first: the picture has only just been found.
  const noise = 1 - span(ms, 0, 350)
  if (noise > 0 && !still) for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgb(230 235 245 / ${noise * chance(i, Math.floor(ms / 40))})`
    g.fillRect(Math.floor(chance(i, 11 + Math.floor(ms / 40)) * W), Math.floor(chance(i, 12 + Math.floor(ms / 40)) * H), 4, 2)
  }
}
