/**
 * The island for Last One Standing, copied from the original's map. The original measures from the top-left
 * corner (x right, y down, 0 to 2400). Here the middle of the island is 0,0: x runs east and z runs south,
 * so a point (x, y) on the original map is (x - 1200, y - 1200) here. A person is 72 tall.
 * The houses are larger than on the original map and moved a little, so there is room for people inside them.
 */
import { COTTAGE, DOOR_TALL, DOOR_WIDE, HOUSE, STEP_UP, STOREY, blocks, cottage, house, stairsAt, type Door, type Home, type Spot, type Window } from './houses'

export const WORLD = 2400
export const HALF = WORLD / 2
/** The sea around the island, and how round its corners are. */
export const SHORE = 110
export const CORNER = 420
/** Half the width of the land. */
export const LAND = HALF - SHORE
export const PERSON = 72
export const BODY = 16
/** The height of one floor. Houses have one or two. */
export const HOUSE_HEIGHT = STOREY
export const WALL_HEIGHT = 82

export type Place = { name: string; x: number; z: number; r: number }
export type Box = { x: number; z: number; hw: number; hd: number; h: number; kind: 'house' | 'wall' | 'pagoda'; roof: number
  /** What is inside. A house without it is solid. */
  home?: Home }
export type Disc = { x: number; z: number; r: number; kind: 'tree' | 'pine' | 'rock' | 'lake' | 'bush' | 'flower' | 'patch' }
/** `discs` is everything round that stops people: trees, rocks and lakes. Bushes stop nothing, they only hide. */
export type World = { doors?: (Door & { home: number })[]; chests?: Spot[]; boxes: Box[]; discs: Disc[]; bushes: Disc[]; lakes: Disc[]; flowers: Disc[]; patches: Disc[]; paths: [number, number][][] }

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

/** `floors` is 1 for a cottage and 2 for a house. `flip` mirrors the rooms. */
const small = (x: number, y: number, roof: number, flip = false) => ({ x, y, w: COTTAGE.w, h: COTTAGE.h, roof, floors: 1, flip })
const large = (x: number, y: number, roof: number, flip = false) => ({ x, y, w: HOUSE.w, h: HOUSE.h, roof, floors: 2, flip })
const houses = [
  // Old Bazaar: two rows with a lane between them.
  small(250, 300, 0), small(490, 290, 1, true), small(730, 280, 2), small(220, 580, 2, true), large(460, 575, 0), small(770, 640, 1),
  // Tea Garden, Farm, Riverside.
  small(1930, 230, 0), large(985, 150, 0, true), small(1290, 490, 2, true), small(2060, 960, 1), large(1990, 1220, 0), small(1620, 1230, 2, true),
  // Lake and Fort.
  small(220, 1520, 1), large(790, 1900, 0, true), large(1730, 1760, 2),
  // On their own between the villages.
  small(690, 880, 1, true), large(1340, 1470, 0), large(1500, 840, 2, true),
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
  [{ x: 860, y: 515 }, { x: 1240, y: 420 }, { x: 1880, y: 500 }, { x: 2050, y: 880 }, { x: 1860, y: 1190 }, { x: 1200, y: 1180 }],
  [{ x: 1200, y: 1180 }, { x: 560, y: 1190 }, { x: 470, y: 1480 }, { x: 460, y: 1660 }],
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
  }).filter((p) => !nearRound(p, { x: 1210, y: p.y, r: 0 }, 34) && !rects.some((rect) => insideRect(p, rect, 12)))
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
  const homes = houses.map((h): Box => { const b = box(h, HOUSE_HEIGHT * h.floors, 'house', h.roof); return { ...b, home: (h.floors === 2 ? house : cottage)(b.x, b.z, h.flip) } })
  return {
    doors: homes.flatMap((b, home) => b.home!.doors.map((d) => ({ ...d, home }))),
    chests: homes.flatMap((b) => b.home!.chest ?? []),
    boxes: [...homes, ...walls.map((w) => box(w, WALL_HEIGHT, 'wall')), box(temple, 330, 'pagoda')],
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

/** Pushes a round body out of one block. */
function leave(b: { x: number; z: number; hw: number; hd: number }, x: number, z: number, r: number): [number, number] {
  const cx = Math.max(b.x - b.hw, Math.min(b.x + b.hw, x)), cz = Math.max(b.z - b.hd, Math.min(b.z + b.hd, z))
  const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz
  if (d2 >= r * r) return [x, z]
  if (d2 > 1e-6) { const d = Math.sqrt(d2); return [cx + (dx / d) * r, cz + (dz / d) * r] }
  // Right inside: leave by the nearest side.
  const ox = b.hw - Math.abs(x - b.x), oz = b.hd - Math.abs(z - b.z)
  return ox < oz ? [b.x + Math.sign(x - b.x || 1) * (b.hw + r), z] : [x, b.z + Math.sign(z - b.z || 1) * (b.hd + r)]
}

/**
 * Pushes a round body out of everything solid, and back onto the land. Leaving one thing can push into the next, so it goes round twice.
 * `y` is the height of the feet and `tall` the height of the body, for walls and furniture inside houses.
 */
export function collide(x: number, z: number, r: number, w: World, y = 0, tall = PERSON): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of w.boxes) {
      if (Math.abs(x - b.x) >= b.hw + r || Math.abs(z - b.z) >= b.hd + r) continue
      if (!b.home) { [x, z] = leave(b, x, z, r); continue }
      for (const p of b.home.parts) if (blocks(p, y, tall)) [x, z] = leave(p, x, z, r)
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

/** How far along a line, from 0 to 1, it enters a block. Infinity when it misses. */
function enter(x0: number, y0: number, z0: number, dx: number, dy: number, dz: number, b: { x: number; z: number; hw: number; hd: number }, low: number, high: number) {
  let t0 = 0, t1 = 1
  for (let k = 0; k < 3; k++) {
    const o = k === 0 ? x0 : k === 1 ? z0 : y0, d = k === 0 ? dx : k === 1 ? dz : dy, lo = k === 0 ? b.x - b.hw : k === 1 ? b.z - b.hd : low, hi = k === 0 ? b.x + b.hw : k === 1 ? b.z + b.hd : high
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue }
    const a = (lo - o) / d, c = (hi - o) / d
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c))
    if (t0 > t1) return Infinity
  }
  return t0
}

/** Chest height: shots and looks go from here unless told otherwise. */
export const CHEST = 45
/** How far open each door in `World.doors` is, from 0 to 1. Shots and looks stop at a door that is mostly shut. */
export type DoorsOpen = { open: number }[]
/** How high rocks are. Trees stop shots at any height. */
const ROCK_HIGH = 62

/**
 * How far along a line from (x0,z0) to (x1,z1) the first house, wall, tree or rock is, measured on the ground. Infinity when the way is clear.
 * `y0` and `y1` are the heights at its two ends. Shots fly over the lakes, through open windows and doorways, and over anything lower.
 */
export function firstHit(x0: number, z0: number, x1: number, z1: number, w: World, y0 = CHEST, y1 = CHEST, doors?: DoorsOpen): number {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dz)
  if (len < 1e-6) return Infinity
  let best = Infinity
  w.boxes.forEach((b, i) => {
    const t = enter(x0, y0, z0, dx, dy, dz, b, -1, b.h + 1)
    if (t >= best) return
    if (!b.home) { best = t; return }
    for (const p of b.home.parts) best = Math.min(best, enter(x0, y0, z0, dx, dy, dz, p, p.y0, p.y1))
    if (doors) w.doors?.forEach((d, k) => {
      if (d.home !== i || (doors[k]?.open ?? 1) > 0.6) return
      const across = d.along === 'x'
      best = Math.min(best, enter(x0, y0, z0, dx, dy, dz, { x: d.x, z: d.z, hw: across ? DOOR_WIDE / 2 : 1.5, hd: across ? 1.5 : DOOR_WIDE / 2 }, d.y, d.y + DOOR_TALL))
    })
  })
  for (const c of w.discs) {
    if (c.kind === 'lake') continue
    const fx = x0 - c.x, fz = z0 - c.z
    const A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - c.r * c.r
    if (C <= 0) { if (c.kind !== 'rock' || y0 < ROCK_HIGH) return 0; continue }
    const disc = B * B - 4 * A * C
    if (disc < 0) continue
    const t = (-B - Math.sqrt(disc)) / (2 * A)
    if (t >= 0 && t <= 1 && t < best && (c.kind !== 'rock' || y0 + dy * t < ROCK_HIGH)) best = t
  }
  return best * len
}

export const clearShot = (x0: number, z0: number, x1: number, z1: number, w: World, y0 = CHEST, y1 = CHEST, doors?: DoorsOpen) => firstHit(x0, z0, x1, z1, w, y0, y1, doors) >= Math.hypot(x1 - x0, z1 - z0) - 1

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

// ---------- Inside the houses

/** The house whose walls surround a point, as an index in `World.boxes`, or -1. */
export const houseAt = (w: World, x: number, z: number) => w.boxes.findIndex((b) => !!b.home && Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd)

/** The highest thing to stand on at a point, for someone whose feet are at `y`: the ground, a floor or the stairs. */
export function floorAt(w: World, x: number, z: number, y: number): number {
  const b = w.boxes[houseAt(w, x, z)]
  if (!b?.home) return 0
  let best = 0
  const s = stairsAt(b.home, x, z)
  if (s !== null && s <= y + STEP_UP) best = s
  for (const p of b.home.parts) if (p.kind === 'floor' && p.y1 > best && p.y1 <= y + STEP_UP && Math.abs(x - p.x) <= p.hw && Math.abs(z - p.z) <= p.hd) best = p.y1
  return best
}

/** The underside of the next floor above someone, or Infinity outdoors. */
export function ceilingAt(w: World, x: number, z: number, y: number): number {
  const b = w.boxes[houseAt(w, x, z)]
  let low = Infinity
  for (const p of b?.home?.parts ?? []) if (p.kind === 'floor' && p.y0 > y + STEP_UP && p.y0 < low && Math.abs(x - p.x) <= p.hw && Math.abs(z - p.z) <= p.hd) low = p.y0
  return low
}

/** The window someone could climb through: right in front of them, on their floor, with room to land on the other side. */
export function windowAhead(w: World, x: number, z: number, y: number, yaw: number): { window: Window; toX: number; toZ: number } | null {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw)
  for (const b of w.boxes) {
    if (!b.home || Math.abs(x - b.x) > b.hw + 60 || Math.abs(z - b.z) > b.hd + 60) continue
    for (const v of b.home.windows) {
      if (Math.abs(v.y - y) > 6) continue
      const out = (x - v.x) * v.nx + (z - v.z) * v.nz, side = Math.abs((x - v.x) * v.nz - (z - v.z) * v.nx), way = out > 0 ? -1 : 1
      if (Math.abs(out) > 48 || side > 26 || (fx * v.nx + fz * v.nz) * way < 0.6) continue
      const toX = v.x + v.nx * way * 26, toZ = v.z + v.nz * way * 26, [cx, cz] = collide(toX, toZ, BODY, w, y)
      if (Math.hypot(cx - toX, cz - toZ) < 4) return { window: v, toX, toZ }
    }
  }
  return null
}

/** Whether someone could walk straight from one point to another on the same floor. */
export function canWalk(w: World, x0: number, z0: number, x1: number, z1: number, y: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 8)
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, [cx, cz] = collide(x, z, BODY - 2, w, y)
    if (Math.hypot(cx - x, cz - z) > 0.5 || Math.abs(floorAt(w, x, z, y) - y) > STEP_UP) return false
  }
  return true
}

/** The shortest way between two nodes of a house, as a list of nodes. */
function route(h: Home, from: number, to: number): number[] {
  const back = new Map<number, number>([[from, -1]]), queue = [from]
  for (let at = queue.shift(); at !== undefined && at !== to; at = queue.shift()) {
    for (const [a, b] of h.links) { const next = a === at ? b : b === at ? a : -1; if (next >= 0 && !back.has(next)) { back.set(next, at); queue.push(next) } }
  }
  const list: number[] = []
  for (let at = back.has(to) ? to : -1; at >= 0; at = back.get(at)!) list.unshift(at)
  return list
}
/** The nearest node someone could walk straight to, or just the nearest when there is none. */
function nearest(w: World, h: Home, x: number, z: number, y: number) {
  const list = h.nodes.map((n, i) => ({ i, n, d: Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 3 })).sort((a, b) => a.d - b.d)
  return (list.find(({ n }) => Math.abs(n.y - y) < STEP_UP && canWalk(w, x, z, n.x, n.z, y)) ?? list[0]).i
}

/** The next point to walk to on the way somewhere: through doors, up and down stairs, and around houses. */
export function wayTo(w: World, x: number, z: number, y: number, gx: number, gz: number, gy: number): [number, number] {
  const here = houseAt(w, x, z), there = houseAt(w, gx, gz)
  if (here >= 0) {
    const h = w.boxes[here].home!
    if (here === there && Math.abs(gy - y) < STEP_UP && canWalk(w, x, z, gx, gz, y)) return [gx, gz]
    const goal = here === there ? nearest(w, h, gx, gz, gy) : 0, step = stairsAt(h, x, z)
    if (step !== null && Math.abs(step - y) < STEP_UP) {
      // On the stairs: to the end that is on the way, up or down.
      const [foot, top] = h.links.find(([a, b]) => h.nodes[a].y !== h.nodes[b].y)!, end = h.nodes[route(h, foot, goal).includes(top) ? top : foot]
      return [end.x, end.z]
    }
    const list = route(h, nearest(w, h, x, z, y), goal), a = h.nodes[list[0]], b = h.nodes[list[1]]
    // The farthest point along the way that can be walked to in a straight line.
    for (let i = list.length - 1; i >= 0; i--) { const n = h.nodes[list[i]]; if (Math.abs(n.y - y) < STEP_UP && canWalk(w, x, z, n.x, n.z, y)) { if (i > 0 || Math.hypot(n.x - x, n.z - z) > 10) return [n.x, n.z]; break } }
    // About to take the stairs: go to the far end.
    if (a && b && a.y !== b.y) return [b.x, b.z]
    if (a && Math.hypot(a.x - x, a.z - z) > 10) return [a.x, a.z]
    return b ? [b.x, b.z] : [gx, gz]
  }
  if (there >= 0) {
    const [door, inside] = w.boxes[there].home!.nodes
    if (Math.abs(x - door.x) < 12 && Math.abs(z - door.z) < 40) return [inside.x, inside.z]
    gx = door.x; gz = door.z
  }
  // Around the first house in the way, by the corner that makes the shorter trip.
  let way: [number, number] = [gx, gz], first = Infinity
  for (const b of w.boxes) {
    if (!b.home) continue
    const wide = { x: b.x, z: b.z, hw: b.hw + BODY + 1, hd: b.hd + BODY + 1 }, t = enter(x, 0, z, gx - x, 0, gz - z, wide, -1, 1)
    if (t >= first) continue
    let best = Infinity
    // How close to the walls a way may pass: 12, or less for someone who already stands closer.
    const gap = Math.max(0, Math.min(12, Math.max(Math.abs(x - b.x) - b.hw, Math.abs(z - b.z) - b.hd) - 1))
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = b.x + sx * (b.hw + 24), cz = b.z + sz * (b.hd + 24), d = Math.hypot(cx - x, cz - z)
      if (d < 8 || enter(x, 0, z, cx - x, 0, cz - z, { ...wide, hw: b.hw + gap, hd: b.hd + gap }, -1, 1) <= 1) continue
      const on = Math.hypot(gx - cx, gz - cz) + (enter(cx, 0, cz, gx - cx, 0, gz - cz, { ...wide, hw: b.hw + 12, hd: b.hd + 12 }, -1, 1) <= 1 ? b.hw + b.hd : 0)
      if (d + on < best) { best = d + on; way = [cx, cz]; first = t }
    }
  }
  return way
}
