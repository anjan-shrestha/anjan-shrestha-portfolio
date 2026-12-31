/**
 * The island for Last One Standing, copied from the original's map. The original measures from the top-left
 * corner (x right, y down, 0 to 2400). Here the middle of the island is 0,0: x runs east and z runs south,
 * so a point (x, y) on the original map is (x - 1200, y - 1200) here. A person is 72 tall.
 */
export const WORLD = 2400
export const HALF = WORLD / 2
/** The sea around the island, and how round its corners are. */
export const SHORE = 110
export const CORNER = 420
/** Half the width of the land. */
export const LAND = HALF - SHORE
export const PERSON = 72
export const BODY = 16
export const HOUSE_HEIGHT = 92
export const WALL_HEIGHT = 82

export type Place = { name: string; x: number; z: number; r: number }
export type Box = { x: number; z: number; hw: number; hd: number; h: number; kind: 'house' | 'wall' | 'pagoda'; roof: number }
export type Disc = { x: number; z: number; r: number; kind: 'tree' | 'pine' | 'rock' | 'lake' | 'bush' | 'flower' | 'patch' }
/** `discs` is everything round that stops people: trees, rocks and lakes. Bushes stop nothing, they only hide. */
export type World = { boxes: Box[]; discs: Disc[]; bushes: Disc[]; lakes: Disc[]; flowers: Disc[]; patches: Disc[]; paths: [number, number][][] }

// ---------- The original map, in its own numbers

type R = { x: number; y: number; w: number; h: number }
type C = { x: number; y: number; r: number }

/** A repeatable random number generator: the same seed gives the same numbers. */
export function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const places = [
  { name: 'Old Bazaar', x: 500, y: 520, r: 300 },
  { name: 'Tea Garden', x: 1880, y: 500, r: 300 },
  { name: 'Temple', x: 1200, y: 1180, r: 290 },
  { name: 'Lake', x: 540, y: 1860, r: 320 },
  { name: 'Fort', x: 1860, y: 1870, r: 310 },
  { name: 'Pine Wood', x: 380, y: 1190, r: 240 },
  { name: 'Riverside', x: 2030, y: 1190, r: 240 },
  { name: 'Farm', x: 1200, y: 430, r: 250 },
  { name: 'Marigold Field', x: 1210, y: 1990, r: 260 },
]

/** The pagoda in the middle. It is solid, like the houses. */
const temple: R = { x: 1110, y: 1090, w: 180, h: 180 }

const houses: (R & { roof: number })[] = [
  // Old Bazaar: two rows with a lane between them.
  { x: 290, y: 350, w: 130, h: 110, roof: 0 },
  { x: 455, y: 330, w: 110, h: 130, roof: 1 },
  { x: 605, y: 360, w: 140, h: 100, roof: 2 },
  { x: 280, y: 570, w: 120, h: 130, roof: 2 },
  { x: 450, y: 580, w: 150, h: 105, roof: 0 },
  { x: 650, y: 565, w: 105, h: 125, roof: 1 },
  // Tea Garden, Farm, Riverside.
  { x: 2030, y: 300, w: 130, h: 105, roof: 0 },
  { x: 1010, y: 330, w: 170, h: 110, roof: 0 },
  { x: 1290, y: 400, w: 115, h: 135, roof: 2 },
  { x: 1950, y: 1010, w: 120, h: 120, roof: 1 },
  { x: 2090, y: 1200, w: 110, h: 140, roof: 0 },
  { x: 1890, y: 1260, w: 140, h: 105, roof: 2 },
  // Lake and Fort.
  { x: 270, y: 1590, w: 130, h: 105, roof: 1 },
  { x: 800, y: 1960, w: 115, h: 130, roof: 0 },
  { x: 1790, y: 1800, w: 150, h: 130, roof: 2 },
  // On their own between the villages.
  { x: 830, y: 860, w: 125, h: 105, roof: 1 },
  { x: 1520, y: 1500, w: 130, h: 115, roof: 0 },
  { x: 1500, y: 800, w: 110, h: 120, roof: 2 },
]

const walls: R[] = [
  // The fort has a gap in every side.
  { x: 1650, y: 1670, w: 150, h: 20 },
  { x: 1920, y: 1670, w: 150, h: 20 },
  { x: 1650, y: 2050, w: 150, h: 20 },
  { x: 1920, y: 2050, w: 150, h: 20 },
  { x: 1650, y: 1690, w: 20, h: 110 },
  { x: 1650, y: 1920, w: 20, h: 130 },
  { x: 2050, y: 1690, w: 20, h: 110 },
  { x: 2050, y: 1920, w: 20, h: 130 },
  // Low walls around the temple square.
  { x: 970, y: 950, w: 150, h: 18 },
  { x: 1280, y: 950, w: 150, h: 18 },
  { x: 970, y: 1400, w: 150, h: 18 },
  { x: 1280, y: 1400, w: 150, h: 18 },
  // Farm fence.
  { x: 1000, y: 580, w: 200, h: 14 },
]

/** Nobody can walk through the lake, but shots fly over it. */
const lakes: C[] = [
  { x: 520, y: 1850, r: 150 },
  { x: 620, y: 1910, r: 110 },
]

const paths = [
  [{ x: 180, y: 515 }, { x: 860, y: 515 }, { x: 1200, y: 720 }, { x: 1200, y: 1500 }, { x: 1210, y: 2200 }],
  [{ x: 860, y: 515 }, { x: 1240, y: 300 }, { x: 1880, y: 500 }, { x: 2050, y: 880 }, { x: 1860, y: 1190 }, { x: 1200, y: 1180 }],
  [{ x: 1200, y: 1180 }, { x: 560, y: 1190 }, { x: 330, y: 1500 }, { x: 330, y: 1760 }],
  [{ x: 1860, y: 1190 }, { x: 1860, y: 2190 }],
]

const rects: R[] = [...houses, ...walls, temple]
const nearRound = (p: { x: number; y: number }, round: C, gap: number) => Math.hypot(p.x - round.x, p.y - round.y) < round.r + gap
function insideRect(p: { x: number; y: number }, rect: R, gap: number) {
  const x = Math.max(rect.x, Math.min(rect.x + rect.w, p.x)), y = Math.max(rect.y, Math.min(rect.y + rect.h, p.y))
  return Math.hypot(p.x - x, p.y - y) < gap
}

/** The nearest spot on dry land, this far from the shore. */
function toLand(x: number, y: number, gap: number) {
  const low = SHORE + gap, high = WORLD - low
  const spot = { x: Math.max(low, Math.min(high, x)), y: Math.max(low, Math.min(high, y)) }
  const round = CORNER - gap
  const cx = Math.max(SHORE + CORNER, Math.min(WORLD - SHORE - CORNER, spot.x)), cy = Math.max(SHORE + CORNER, Math.min(WORLD - SHORE - CORNER, spot.y))
  const away = Math.hypot(spot.x - cx, spot.y - cy)
  if (away <= round) return spot
  return { x: cx + ((spot.x - cx) / away) * round, y: cy + ((spot.y - cy) / away) * round }
}

function scatter() {
  const random = seededRandom(47)
  const trees: C[] = [], rocks: C[] = [], bushes: C[] = []
  // Room enough between any two things for someone to walk through.
  const open = (p: { x: number; y: number }, gap: number) => {
    const land = toLand(p.x, p.y, gap + 40)
    return Math.hypot(land.x - p.x, land.y - p.y) < 1 && !rects.some((rect) => insideRect(p, rect, gap + 40)) && ![...lakes, ...trees, ...rocks, ...bushes].some((round) => nearRound(p, round, gap + 40))
  }
  const put = (list: C[], p: { x: number; y: number }, r: number) => { if (open(p, r)) list.push({ ...p, r }) }
  // Rows of tea to hide in.
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) put(bushes, { x: 1680 + i * 106, y: 440 + row * 108 }, 32)
  // Pines, close together.
  for (let i = 0; i < 70; i++) {
    const angle = random() * Math.PI * 2, far = Math.sqrt(random()) * 225
    put(trees, { x: 390 + Math.cos(angle) * far, y: 1190 + Math.sin(angle) * far }, 15 + random() * 4)
  }
  const pines = trees.length
  for (const list of [trees, rocks, bushes]) {
    const count = list === trees ? 62 : 34
    for (let i = 0; i < count; i++) {
      const p = { x: SHORE + random() * (WORLD - SHORE * 2), y: SHORE + random() * (WORLD - SHORE * 2) }
      const r = list === trees ? 14 + random() * 6 : list === rocks ? 18 + random() * 18 : 34 + random() * 12
      put(list, p, r)
    }
  }
  const flowers = Array.from({ length: 190 }, () => {
    const angle = random() * Math.PI * 2, far = Math.sqrt(random()) * 250
    return { x: 1210 + Math.cos(angle) * far * 1.2, y: 1990 + Math.sin(angle) * far * 0.75, r: 4 + random() * 4 }
  }).filter((p) => !nearRound(p, { x: 1210, y: p.y, r: 0 }, 34))
  // Darker grass, so that you can see how fast you move.
  const patches = Array.from({ length: 150 }, () => ({
    x: SHORE + 60 + random() * (WORLD - SHORE * 2 - 120),
    y: SHORE + 60 + random() * (WORLD - SHORE * 2 - 120),
    r: 18 + random() * 44,
  })).filter(({ x, y, r }) => Math.hypot(toLand(x, y, r + 20).x - x, toLand(x, y, r + 20).y - y) < 1)
  return { trees, pines, rocks, bushes, flowers, patches }
}

// ---------- The same map, with the middle at 0,0

const disc = (c: C, kind: Disc['kind']): Disc => ({ x: c.x - HALF, z: c.y - HALF, r: c.r, kind })
const box = (r: R, h: number, kind: Box['kind'], roof = 0): Box => ({ x: r.x + r.w / 2 - HALF, z: r.y + r.h / 2 - HALF, hw: r.w / 2, hd: r.h / 2, h, kind, roof })

export const PLACES: Place[] = places.map((p) => ({ name: p.name, x: p.x - HALF, z: p.y - HALF, r: p.r }))

export function buildWorld(): World {
  const s = scatter()
  const lakeDiscs = lakes.map((l) => disc(l, 'lake'))
  const trees = s.trees.map((t, i) => disc(t, i < s.pines ? 'pine' : 'tree'))
  return {
    boxes: [...houses.map((h) => box(h, HOUSE_HEIGHT, 'house', h.roof)), ...walls.map((w) => box(w, WALL_HEIGHT, 'wall')), box(temple, 330, 'pagoda')],
    discs: [...trees, ...s.rocks.map((r) => disc(r, 'rock')), ...lakeDiscs],
    bushes: s.bushes.map((b) => disc(b, 'bush')),
    lakes: lakeDiscs,
    flowers: s.flowers.map((f) => disc(f, 'flower')),
    patches: s.patches.map((p) => disc(p, 'patch')),
    paths: paths.map((line) => line.map((p): [number, number] => [p.x - HALF, p.y - HALF])),
  }
}

/** Whether a point is on the land. `margin` keeps a body that wide away from the beach. */
export function insideIsland(x: number, z: number, margin = 0) {
  if (Math.abs(x) > LAND - margin || Math.abs(z) > LAND - margin) return false
  const ax = Math.max(Math.abs(x) - (LAND - CORNER), 0), az = Math.max(Math.abs(z) - (LAND - CORNER), 0)
  return ax * ax + az * az <= (CORNER - margin) ** 2
}

/** Pushes a round body out of everything solid, and back onto the land. Leaving one thing can push into the next, so it goes round twice. */
export function collide(x: number, z: number, r: number, w: World): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of w.boxes) {
      const cx = Math.max(b.x - b.hw, Math.min(b.x + b.hw, x)), cz = Math.max(b.z - b.hd, Math.min(b.z + b.hd, z))
      const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-6) { const d = Math.sqrt(d2); x = cx + (dx / d) * r; z = cz + (dz / d) * r }
      else { // right inside: leave by the nearest side
        const ox = b.hw - Math.abs(x - b.x), oz = b.hd - Math.abs(z - b.z)
        if (ox < oz) x = b.x + Math.sign(x - b.x || 1) * (b.hw + r); else z = b.z + Math.sign(z - b.z || 1) * (b.hd + r)
      }
    }
    for (const c of w.discs) {
      const dx = x - c.x, dz = z - c.z, min = c.r + r, d2 = dx * dx + dz * dz
      if (d2 >= min * min) continue
      const d = Math.sqrt(d2)
      if (d < 1e-3) { x = c.x + min; continue }
      x = c.x + (dx / d) * min; z = c.z + (dz / d) * min
    }
    x = Math.max(-(LAND - r), Math.min(LAND - r, x)); z = Math.max(-(LAND - r), Math.min(LAND - r, z))
    const ax = Math.abs(x) - (LAND - CORNER), az = Math.abs(z) - (LAND - CORNER)
    if (ax > 0 && az > 0 && ax * ax + az * az > (CORNER - r) ** 2) {
      const s = (CORNER - r) / Math.hypot(ax, az)
      x = Math.sign(x) * (LAND - CORNER + ax * s); z = Math.sign(z) * (LAND - CORNER + az * s)
    }
  }
  return [x, z]
}

/** How far along a line from (x0,z0) to (x1,z1) the first house, wall, tree or rock is. Infinity when the way is clear. Shots fly over the lakes. */
export function firstHit(x0: number, z0: number, x1: number, z1: number, w: World): number {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz)
  if (len < 1e-6) return Infinity
  let best = Infinity
  for (const b of w.boxes) {
    let t0 = 0, t1 = 1
    for (const [o, d, lo, hi] of [[x0, dx, b.x - b.hw, b.x + b.hw], [z0, dz, b.z - b.hd, b.z + b.hd]] as const) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break } continue }
      let a = (lo - o) / d, c = (hi - o) / d
      if (a > c) [a, c] = [c, a]
      t0 = Math.max(t0, a); t1 = Math.min(t1, c)
      if (t0 > t1) { t0 = 2; break }
    }
    if (t0 <= 1 && t0 < best / len) best = t0 * len
  }
  for (const c of w.discs) {
    if (c.kind === 'lake') continue
    const fx = x0 - c.x, fz = z0 - c.z
    const A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - c.r * c.r
    if (C <= 0) return 0
    const disc = B * B - 4 * A * C
    if (disc < 0) continue
    const t = (-B - Math.sqrt(disc)) / (2 * A)
    if (t >= 0 && t <= 1 && t * len < best) best = t * len
  }
  return best
}

export const clearShot = (x0: number, z0: number, x1: number, z1: number, w: World) => firstHit(x0, z0, x1, z1, w) >= Math.hypot(x1 - x0, z1 - z0) - 1

/** Whether someone this wide could stand here: on the land, and clear of houses, walls, trees, rocks and lakes. */
export function isFree(x: number, z: number, gap: number, w: World) {
  return insideIsland(x, z, gap) && !w.boxes.some((b) => Math.hypot(Math.max(Math.abs(x - b.x) - b.hw, 0), Math.max(Math.abs(z - b.z) - b.hd, 0)) < gap) && !w.discs.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + gap)
}

/** The closest place to (x, z) where someone can stand, searching in growing rings. */
export function freeSpot(x: number, z: number, w: World, gap = 24): [number, number] {
  const [sx, sz] = collide(x, z, gap, { ...w, boxes: [], discs: [] })
  for (let far = 0; far < 600; far += 14) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, px = sx + Math.cos(a) * far, pz = sz + Math.sin(a) * far
      if (isFree(px, pz, gap, w)) return [px, pz]
    }
  }
  return [sx, sz]
}

export const inBush = (w: World, x: number, z: number) => w.bushes.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 4)
/** The named place someone is in, if any. */
export const placeAt = (x: number, z: number) => PLACES.find((p) => Math.hypot(p.x - x, p.z - z) < p.r * 0.75) ?? null
