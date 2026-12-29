/**
 * Stand-in shapes with the sizes agreed for the real pictures (design, section 9).
 * Real pictures replace the painters here; nothing else has to change.
 */
export interface SpriteSize {
  w: number
  h: number
  frames: number
}

export const SPRITES = {
  tulo_sit: { w: 96, h: 96, frames: 2 },
  tulo_lean: { w: 96, h: 96, frames: 2 },
  tulo_duck: { w: 96, h: 96, frames: 2 },
  tulo_hit: { w: 96, h: 96, frames: 2 },
  tulo_wave: { w: 128, h: 128, frames: 2 },
  tulo_knock: { w: 160, h: 160, frames: 4 },
  tulo_win: { w: 128, h: 128, frames: 2 },
  cart: { w: 96, h: 64, frames: 2 },
  cart_fall: { w: 96, h: 96, frames: 2 },
  obs_side_beam: { w: 128, h: 128, frames: 1 },
  obs_side_rock: { w: 128, h: 128, frames: 1 },
  obs_top_beam: { w: 192, h: 96, frames: 1 },
  obs_top_rock: { w: 192, h: 96, frames: 1 },
  gold: { w: 32, h: 32, frames: 4 },
  frame_timber: { w: 256, h: 192, frames: 1 },
  sign_fork: { w: 64, h: 64, frames: 1 },
  lamp_life: { w: 16, h: 16, frames: 2 },
  bg_abyss: { w: 320, h: 240, frames: 1 },
  bg_treasure: { w: 320, h: 240, frames: 1 },
  bg_map: { w: 320, h: 240, frames: 1 },
} satisfies Record<string, SpriteSize>

export type SpriteId = keyof typeof SPRITES
type G = CanvasRenderingContext2D

export const COLORS = {
  outline: '#17120f',
  /** Only for the edges of things that hurt. */
  danger: '#f2542d',
  /** Only for gold and the gem. */
  gold: '#ffd400',
  lamp: '#f4e3a8',
  wood: '#7a4f2e',
  woodDark: '#543520',
  rock: '#6d6a72',
  rockDark: '#4a4850',
  metal: '#5b6470',
  metalDark: '#39414b',
  helmet: '#b97c35',
  skin: '#c98652',
  beard: '#c9c7c4',
  shirt: '#35507f',
  scarf: '#ece6da',
  boots: '#6b4327',
}
const C = COLORS

function box(g: G, x: number, y: number, w: number, h: number, fill: string): void {
  g.fillStyle = C.outline
  g.fillRect(x - 2, y - 2, w + 4, h + 4)
  g.fillStyle = fill
  g.fillRect(x, y, w, h)
}
function blob(g: G, x: number, y: number, rx: number, ry: number, fill: string): void {
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = C.outline
  g.stroke()
}
function shape(g: G, points: number[][], fill: string, edge = C.outline, width = 2): void {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fillStyle = fill
  g.fill()
  g.lineWidth = width
  g.strokeStyle = edge
  g.stroke()
}

/** From behind: shirt, scarf, helmet. `y` is the middle of the helmet. */
function back(g: G, y: number): void {
  blob(g, 0, y + 42, 30, 26, C.shirt)
  box(g, -17, y + 14, 34, 9, C.scarf)
  blob(g, 0, y, 22, 18, C.helmet)
  box(g, -25, y + 6, 50, 5, C.helmet)
}

/** From the front, drawn around the middle of the face, `s` times larger. */
function face(g: G, y: number, s: number, mouth: boolean): void {
  g.save()
  g.translate(0, y)
  g.scale(s, s)
  blob(g, 0, 4, 20, 20, C.skin)
  blob(g, 0, 16, 19, 13, C.beard)
  if (mouth) blob(g, 0, 14, 6, 4, '#5a2a22')
  g.fillStyle = C.outline
  g.fillRect(-11, 1, 5, 4)
  g.fillRect(6, 1, 5, 4)
  g.fillStyle = C.beard
  g.fillRect(-14, -4, 10, 3)
  g.fillRect(4, -4, 10, 3)
  blob(g, 0, -13, 21, 12, C.helmet)
  box(g, -24, -8, 48, 4, C.helmet)
  blob(g, 0, -15, 6, 6, C.lamp)
  g.restore()
}
function front(g: G, arms: (g: G) => void): void {
  box(g, -16, 44, 13, 14, C.boots)
  box(g, 3, 44, 13, 14, C.boots)
  arms(g)
  blob(g, 0, 24, 28, 25, C.shirt)
  box(g, -17, -2, 34, 9, C.scarf)
  face(g, -24, 1, false)
}

const PAINT: Record<SpriteId, (g: G, frame: number) => void> = {
  tulo_sit: (g, f) => back(g, -22 + f),
  tulo_lean: (g, f) => {
    g.rotate(-0.42)
    back(g, -22 + f)
  },
  tulo_duck: (g, f) => {
    blob(g, 0, 40, 34, 16, C.shirt)
    blob(g, 0, 24 + f, 23, 17, C.helmet)
    box(g, -26, 30 + f, 52, 5, C.helmet)
  },
  tulo_hit: (g, f) => {
    g.rotate(f ? 0.16 : -0.16)
    back(g, -16)
    g.fillStyle = C.lamp
    for (const x of [-34, 0, 34]) g.fillRect(x - 2, -46 + Math.abs(x) / 4, 5, 5)
  },
  tulo_wave: (g, f) =>
    front(g, () => {
      box(g, -40, 12, 14, 22, C.shirt)
      box(g, 27, f ? -34 : -28, 12, 46, C.shirt)
      blob(g, f ? 38 : 31, f ? -38 : -34, 8, 8, C.skin)
    }),
  tulo_knock: (g, f) => {
    blob(g, 0, 78, 74, 40, C.shirt)
    face(g, 0, 2.7, f === 3)
    const near = f === 1
    blob(g, 56, near ? 6 : 24, near ? 21 : 16, near ? 21 : 16, C.skin)
  },
  tulo_win: (g, f) =>
    front(g, () => {
      box(g, -30, -44, 10, 52, C.shirt)
      box(g, 20, -44, 10, 52, C.shirt)
      const y = -52 - f * 2
      shape(g, [[0, y - 12], [14, y], [0, y + 12], [-14, y]], C.gold)
    }),
  cart: (g, f) => {
    blob(g, -30, 24, 9, 8 - f, C.metalDark)
    blob(g, 30, 24, 9, 8 - f, C.metalDark)
    shape(g, [[-44, -26], [44, -26], [34, 20], [-34, 20]], C.metal)
    box(g, -46, -30, 92, 7, C.metalDark)
    g.fillStyle = C.metalDark
    for (const x of [-26, 0, 26]) g.fillRect(x - 2, -12, 4, 4)
  },
  cart_fall: (g, f) => {
    g.rotate(f ? 0.5 : 0.35)
    face(g, -18, 0.9, true)
    shape(g, [[-38, -2], [38, -2], [28, 32], [-28, 32]], C.metal)
    blob(g, -18, 38, 8, 8, C.metalDark)
    blob(g, 18, 38, 8, 8, C.metalDark)
  },
  obs_side_beam: (g) => {
    shape(g, [[-62, -30], [44, -14], [44, 14], [-62, 6]], C.wood, C.danger, 5)
    shape(g, [[-62, 60], [-20, 6], [-4, 10], [-46, 62]], C.woodDark)
  },
  obs_side_rock: (g) => {
    shape(g, [[-62, -56], [-14, -40], [30, -16], [46, 14], [10, 38], [-20, 60], [-62, 62]], C.rock, C.danger, 5)
    shape(g, [[-40, -20], [-10, -14], [-24, 8]], C.rockDark)
  },
  obs_top_beam: (g) => {
    box(g, -70, -46, 12, 50, C.woodDark)
    box(g, 58, -46, 12, 50, C.woodDark)
    shape(g, [[-92, 2], [92, 2], [92, 36], [-92, 36]], C.wood, C.danger, 5)
  },
  obs_top_rock: (g) => {
    const teeth = [[-92, -46], [92, -46], [76, 0], [62, 26], [44, 0], [22, 42], [0, 4], [-22, 36], [-44, 2], [-66, 30], [-80, -4]]
    shape(g, teeth, C.rock, C.danger, 5)
  },
  gold: (g, f) => {
    const w = [13, 10, 13, 15][f]
    shape(g, [[0, -14], [w, 0], [0, 14], [-w, 0]], C.gold)
    g.fillStyle = '#fff'
    g.fillRect(-4 + f * 2, -6, 3, 5)
  },
  frame_timber: (g) => {
    box(g, -126, -78, 18, 172, C.wood)
    box(g, 108, -78, 18, 172, C.wood)
    box(g, -126, -94, 252, 18, C.wood)
  },
  sign_fork: (g) => {
    box(g, -3, -30, 6, 60, C.woodDark)
    shape(g, [[-30, -16], [-20, -28], [20, -28], [30, -16], [20, -4], [-20, -4]], C.wood)
  },
  lamp_life: (g, f) => {
    blob(g, 0, 0, 6, 6, f ? C.metalDark : C.lamp)
  },
  bg_abyss: (g) => {
    g.fillStyle = '#0b0f1c'
    g.fillRect(-160, -120, 320, 240)
    shape(g, [[-160, -120], [-70, -120], [-96, -40], [-80, 30], [-118, 120], [-160, 120]], '#2b2430')
    shape(g, [[160, -120], [84, -120], [100, -30], [78, 50], [110, 120], [160, 120]], '#2b2430')
    shape(g, [[-160, -26], [-62, -26], [-52, -18], [-160, -10]], C.metal)
  },
  bg_treasure: (g) => {
    g.fillStyle = '#2a2130'
    g.fillRect(-160, -120, 320, 240)
    for (const [r, c] of [[150, '#3b2f38'], [110, '#57453f'], [70, '#7d6548']] as const) {
      g.fillStyle = c
      g.beginPath()
      g.arc(0, -40, r, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#3a2a22'
    g.fillRect(-160, 70, 320, 50)
  },
  bg_map: (g) => {
    g.fillStyle = '#241c18'
    g.fillRect(-160, -120, 320, 240)
    shape(g, [[-138, -112], [136, -116], [140, 110], [-134, 114]], '#d8c59a')
    g.fillStyle = '#c7b183'
    for (const [x, y, w] of [[-120, -80, 40], [70, -60, 50], [-110, 60, 34], [84, 74, 30]]) g.fillRect(x, y, w, 3)
  },
}

/** Draws a sprite around its middle. */
export function drawSprite(g: G, id: SpriteId, frame: number, cx: number, cy: number, scale = 1, flip = false): void {
  g.save()
  g.translate(cx, cy)
  g.scale(flip ? -scale : scale, scale)
  PAINT[id](g, Math.floor(frame) % SPRITES[id].frames)
  g.restore()
}
