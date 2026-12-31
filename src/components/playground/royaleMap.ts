import { HALF, SHORE, CORNER, WORLD, seededRandom, type World } from '../../lib/royale/world'

/** The colours of the island at dusk. */
export const PAL = {
  sky: ['#534070', '#93709c', '#f2c7a5'],
  ridges: ['#93709c', '#6f5392', '#534070'],
  haze: '#d1a9a2',
  sea: '#515d81',
  sand: '#d4ba9e',
  grass: '#939e7a',
  patch: '#8a9572',
  path: '#caae90',
  lake: '#7798b2',
  stone: '#c2b3b6',
  tree: '#5e7860',
  leaf: '#738e6d',
  bush: '#6a865f',
  trunk: '#8f4b35',
  roofs: ['#c4603f', '#b5684b', '#dc8a66'],
  wall: '#f0dcc4',
  storm: '#120c20',
  stormWall: '#634c8a',
  you: '#d98c98',
  jackets: ['#4b3560', '#8f4b35', '#3f5f7d', '#7d3f55', '#4b4a63'],
  gold: '#f2c15f',
  flags: ['#4f86b8', '#f4efe6', '#d9605a', '#5f9e6b', '#f2c15f'],
}

/**
 * The outline of a mountain range from left to right, as heights from 0 to 1. Both ends are at the same
 * height, so it can go all the way round without a step.
 */
export function ridgeHeights(seed: number, rough = 0.54, mirror = false) {
  const random = seededRandom(seed)
  let line = [0.4, 0.4], range = 1
  while (line.length < 97) {
    const next: number[] = []
    line.forEach((value, i) => { if (i > 0) next.push((line[i - 1] + value) / 2 + (random() - 0.5) * range); next.push(value) })
    line = next; range *= rough
  }
  if (mirror) line.reverse()
  const low = Math.min(...line), high = Math.max(...line)
  // Raising to a power flattens the valleys and keeps the peaks sharp.
  return line.map((v) => ((v - low) / (high - low)) ** 1.35)
}

function disc(g: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
function box(g: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, radius = 0) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, radius); g.fill() }

/**
 * The island without anything that stands on it, drawn in the game's numbers (middle at 0,0).
 * With `land`, only the land is drawn, for the 3D ground: the water is real there.
 */
export function drawGround(g: CanvasRenderingContext2D, w: World, land = false) {
  g.save(); g.translate(HALF, HALF)
  const p = PAL, edge = -HALF + SHORE, wide = WORLD - SHORE * 2
  g.fillStyle = land ? p.sand : p.sea; g.fillRect(-HALF, -HALF, WORLD, WORLD)
  if (!land) { g.globalAlpha = 0.18; box(g, '#ffffff', edge - 46, edge - 46, wide + 92, wide + 92, CORNER + 40); g.globalAlpha = 1 }
  box(g, p.sand, edge - 24, edge - 24, wide + 48, wide + 48, CORNER + 22)
  box(g, p.grass, edge + 14, edge + 14, wide - 28, wide - 28, CORNER - 12)
  g.fillStyle = p.patch
  for (const { x, z, r } of w.patches) { g.beginPath(); g.ellipse(x, z, r * 1.6, r, 0, 0, Math.PI * 2); g.fill() }
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = p.path; g.lineWidth = 42
  for (const line of w.paths) { g.beginPath(); for (const [x, z] of line) g.lineTo(x, z); g.stroke() }
  // The temple square and the fort are paved.
  box(g, p.stone, -240, -260, 480, 490, 14)
  box(g, p.stone, 450, 470, 420, 400, 6)
  g.globalAlpha = 0.12; g.fillStyle = '#000000'
  for (let i = 1; i < 8; i++) {
    g.fillRect(-240, -260 + i * 60, 480, 2); g.fillRect(-240 + i * 60, -260, 2, 490)
    if (i < 7) { g.fillRect(450, 470 + i * 60, 420, 2); g.fillRect(450 + i * 60, 470, 2, 400) }
  }
  g.globalAlpha = 1
  for (const { x, z, r } of w.lakes) disc(g, p.sand, x, z, r + 14)
  if (!land) {
    for (const { x, z, r } of w.lakes) disc(g, p.lake, x, z, r)
    g.globalAlpha = 0.25
    for (const [x, z, len] of [[450, 1800, 70], [560, 1880, 90], [480, 1920, 50], [640, 1950, 60]]) box(g, '#ffffff', x - HALF, z - HALF, len, 3, 2)
    g.globalAlpha = 1
  }
  // Lamplight falls out of the doors.
  for (const b of w.boxes) {
    if (b.kind !== 'house') continue
    const x = b.x - b.hw, y = b.z - b.hd, bw = b.hw * 2, bh = b.hd * 2
    const light = g.createRadialGradient(b.x, b.z + b.hd, 6, b.x, b.z + b.hd, 74)
    light.addColorStop(0, 'rgba(255,214,138,.6)'); light.addColorStop(1, 'rgba(255,214,138,0)')
    g.fillStyle = light; g.fillRect(x - 40, y - 40, bw + 80, bh + 120)
  }
  g.restore()
}

// The island never changes, so its map is drawn once for each size.
const pictures = new WeakMap<World, Map<number, HTMLCanvasElement>>()

/** The island from above, with everything that stands on it. */
export function getPicture(w: World, size: number) {
  const sizes = pictures.get(w) ?? new Map<number, HTMLCanvasElement>()
  pictures.set(w, sizes)
  const pixels = size > 200 ? 1200 : 280
  const old = sizes.get(pixels)
  if (old) return old
  const c = document.createElement('canvas'); c.width = c.height = pixels
  sizes.set(pixels, c)
  const g = c.getContext('2d')
  if (!g) return c
  g.scale(pixels / WORLD, pixels / WORLD)
  drawGround(g, w)
  g.translate(HALF, HALF)
  for (const { x, z, r } of w.flowers) disc(g, '#e59a3a', x, z, r)
  for (const d of w.discs) if (d.kind === 'tree' || d.kind === 'pine') disc(g, PAL.tree, d.x, d.z, d.r * 1.9)
  for (const { x, z, r } of w.bushes) disc(g, PAL.bush, x, z, r)
  for (const d of w.discs) if (d.kind === 'rock') disc(g, PAL.stone, d.x, d.z, d.r)
  for (const b of w.boxes) {
    if (b.kind === 'wall') box(g, PAL.wall, b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2)
    else if (b.kind === 'house') box(g, PAL.roofs[b.roof], b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2, 6)
    else { box(g, PAL.gold, b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2, 6); box(g, PAL.roofs[0], b.x - b.hw + 30, b.z - b.hd + 30, b.hw * 2 - 60, b.hd * 2 - 60, 6) }
  }
  return c
}
