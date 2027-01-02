/**
 * The inside of the houses in Last One Standing: walls with real openings, floors, stairs, furniture, doors, windows,
 * where loot lies, and the points rivals walk between. A cottage has one floor and two rooms. A house has two floors:
 * living room, kitchen and stairs below, a landing and two bedrooms above. 40 units are about a metre.
 */
export const STOREY = 92
/** How thick a floor is, so the ceiling is at STOREY - SLAB. */
export const SLAB = 6
/** People walk up onto anything this low without jumping. */
export const STEP_UP = 14
export const DOOR_WIDE = 44
export const DOOR_TALL = 78
export const SILL = 34
const WALL = 8, THIN = 4, WINDOW_TOP = 76, WINDOW_WIDE = 40

export type PartKind = 'wall' | 'inner' | 'floor' | 'rail' | 'sofa' | 'table' | 'bed' | 'shelf' | 'counter' | 'wardrobe' | 'chest'
/** A solid block. Shots stop at its real size. `tall` ones also stop people at any height on that floor, so nobody climbs onto the furniture. */
export type Part = { x: number; z: number; hw: number; hd: number; y0: number; y1: number; kind: PartKind; tall: boolean }
/** Stairs climb from `low` to `high` along z. */
export type Stairs = { x: number; hw: number; low: number; high: number; y1: number }
/** `along` is the direction of the wall the door is in. */
export type Door = { x: number; z: number; y: number; along: 'x' | 'z'; front: boolean }
/** (nx, nz) points out of the house. */
export type Window = { x: number; z: number; y: number; nx: number; nz: number }
export type Spot = { x: number; z: number; y: number }
export type Home = { floors: number; parts: Part[]; stairs: Stairs | null; doors: Door[]; windows: Window[]; loot: Spot[]; chest: Spot | null; nodes: Spot[]; links: [number, number][] }

type Hole = { at: number; wide: number; y0: number; y1: number }
const doorway = (at: number): Hole => ({ at, wide: DOOR_WIDE, y0: 0, y1: DOOR_TALL })
const opening = (at: number): Hole => ({ at, wide: WINDOW_WIDE, y0: SILL, y1: WINDOW_TOP })

/** A builder in the house's own numbers: 0,0 is the middle and the front door faces south (+z). `flip` mirrors it left to right. */
function plan(cx: number, cz: number, flip: boolean) {
  const sx = flip ? -1 : 1
  const home: Home = { floors: 1, parts: [], stairs: null, doors: [], windows: [], loot: [], chest: null, nodes: [], links: [] }
  /** A block between two corners. */
  const block = (kind: PartKind, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => {
    const tall = !['wall', 'inner', 'floor', 'rail'].includes(kind)
    home.parts.push({ x: cx + sx * (x0 + x1) / 2, z: cz + (z0 + z1) / 2, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, y0, y1, kind, tall })
  }
  /** A wall with doorways and windows cut out of it. `at` is where the wall stands, from `a` to `b` is how far it runs. */
  const wall = (kind: 'wall' | 'inner', along: 'x' | 'z', at: number, thick: number, a: number, b: number, y: number, holes: Hole[], top = STOREY) => {
    const put = (from: number, to: number, y0: number, y1: number) => {
      if (to - from < 0.5 || y1 - y0 < 0.5) return
      if (along === 'x') block(kind, from, to, at - thick / 2, at + thick / 2, y + y0, y + y1); else block(kind, at - thick / 2, at + thick / 2, from, to, y + y0, y + y1)
    }
    let from = a
    for (const h of [...holes].sort((p, q) => p.at - q.at)) {
      put(from, h.at - h.wide / 2, 0, top); put(h.at - h.wide / 2, h.at + h.wide / 2, 0, h.y0); put(h.at - h.wide / 2, h.at + h.wide / 2, h.y1, top)
      from = h.at + h.wide / 2
    }
    put(from, b, 0, top)
  }
  const spot = (x: number, z: number, y = 0): Spot => ({ x: cx + sx * x, z: cz + z, y })
  return {
    home, block, wall, spot,
    door: (x: number, z: number, y: number, along: 'x' | 'z', front = false) => { home.doors.push({ ...spot(x, z, y), along, front }) },
    /** The four outer walls of one floor, with its windows. */
    shell: (hw: number, hd: number, y: number, south: Hole[], north: number[], west: number[], east: number[]) => {
      const win = (x: number, z: number, nx: number, nz: number) => home.windows.push({ ...spot(x, z, y), nx: sx * nx, nz })
      wall('wall', 'x', hd - WALL / 2, WALL, -hw, hw, y, south); wall('wall', 'x', -hd + WALL / 2, WALL, -hw, hw, y, north.map(opening))
      wall('wall', 'z', -hw + WALL / 2, WALL, -hd + WALL, hd - WALL, y, west.map(opening)); wall('wall', 'z', hw - WALL / 2, WALL, -hd + WALL, hd - WALL, y, east.map(opening))
      for (const h of south) if (h.y0 > 0) win(h.at, hd - WALL / 2, 0, 1)
      for (const x of north) win(x, -hd + WALL / 2, 0, -1)
      for (const z of west) win(-hw + WALL / 2, z, -1, 0)
      for (const z of east) win(hw - WALL / 2, z, 1, 0)
    },
  }
}

export const COTTAGE = { w: 190, h: 160 }
export const HOUSE = { w: 260, h: 220 }

/** One floor: a living room with the front door, and a bedroom behind a doorway. */
export function cottage(cx: number, cz: number, flip: boolean): Home {
  const p = plan(cx, cz, flip), { home, block, wall, spot } = p
  p.shell(95, 80, 0, [doorway(-38), opening(50)], [-20], [10], [40])
  p.door(-38, 76, 0, 'x', true)
  wall('inner', 'z', 12, THIN, -72, 72, 0, [doorway(12)], STOREY - SLAB)
  block('floor', -95, 95, -80, 80, STOREY - SLAB, STOREY)
  block('shelf', -87, -52, -72, -56, 0, 62)
  block('counter', -87, -69, 40, 72, 0, 32)
  block('bed', 47, 87, -72, -8, 0, 20)
  block('wardrobe', 16, 30, -72, -40, 0, 64)
  home.nodes = [spot(-38, 114), spot(-38, 44), spot(-30, 12), spot(12, 12), spot(46, 22)]
  home.links = [[0, 1], [1, 2], [2, 3], [3, 4]]
  home.loot = [spot(-18, -36), spot(62, 48), spot(-66, 6)]
  return home
}

/** Two floors. The stairs run along the east wall, boxed in below and railed off above. */
export function house(cx: number, cz: number, flip: boolean): Home {
  const p = plan(cx, cz, flip), { home, block, wall, spot } = p, up = STOREY
  home.floors = 2
  // Below: the living room in front, the kitchen behind it, the stairs on the right.
  p.shell(130, 110, 0, [doorway(0), opening(-75), opening(56)], [-50, 35], [50], [])
  p.door(0, 106, 0, 'x', true)
  wall('inner', 'x', -20, THIN, -122, 74, 0, [doorway(28)], STOREY - SLAB)
  wall('inner', 'z', 76, THIN, -64, 52, 0, [], STOREY - SLAB)
  wall('inner', 'x', -62, THIN, 78, 122, 0, [], STOREY - SLAB)
  home.stairs = { x: spot(100, 0).x, hw: 22, low: cz + 52, high: cz - 60, y1: STOREY }
  block('sofa', -112, -50, -18, 6, 0, 30)
  block('table', -92, -64, 16, 31, 0, 18)
  block('shelf', 53, 74, -18, -2, 0, 62)
  block('counter', -122, -100, -100, -26, 0, 36)
  block('table', -88, -52, -58, -36, 0, 28)
  block('shelf', 94, 122, -102, -84, 0, 62)
  // The upper floor, in pieces around the stairs, with a rail along the gap. The gap is long enough to keep heads clear of it on the way down.
  block('floor', -130, 78, -110, 110, STOREY - SLAB, STOREY)
  block('floor', 78, 130, -110, -60, STOREY - SLAB, STOREY)
  block('floor', 78, 130, 46, 110, STOREY - SLAB, STOREY)
  block('floor', 122, 130, -60, 46, STOREY - SLAB, STOREY)
  block('rail', 74, 78, -60, 50, up, up + 32)
  block('rail', 78, 122, 46, 50, up, up + 32)
  // Above: a landing, and two bedrooms with their own doors.
  p.shell(130, 110, up, [opening(-40), opening(54)], [-40, 54], [-78, 78], [])
  wall('inner', 'z', 32, THIN, -102, 102, up, [doorway(-53), doorway(53)], STOREY - SLAB)
  p.door(32, -53, up, 'z'); p.door(32, 53, up, 'z')
  wall('inner', 'x', 0, THIN, -122, 30, up, [], STOREY - SLAB)
  block('bed', -122, -62, -50, -10, up, up + 20); block('bed', -122, -62, 10, 50, up, up + 20)
  block('wardrobe', -24, 16, -20, -2, up, up + 64); block('wardrobe', -24, 16, 2, 20, up, up + 64)
  block('floor', -130, 130, -110, 110, up + STOREY - SLAB, up + STOREY)
  // The chest stands at the foot of the back bedroom's bed.
  block('chest', -58, -28, -20, -4, up, up + 16)
  home.chest = spot(-43, -12, up)
  home.nodes = [
    spot(0, 144), spot(0, 74), spot(-34, 46), spot(28, -2), spot(28, -42), spot(-10, -74), // door, living room, kitchen
    spot(100, 80), spot(100, -72, up), spot(54, -76, up), spot(54, -53, up), spot(54, 53, up), // stairs and landing
    spot(4, -53, up), spot(-38, -62, up), spot(4, 53, up), spot(-38, 62, up), // bedrooms
  ]
  home.links = [[0, 1], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [1, 6], [6, 7], [7, 8], [8, 9], [9, 10], [9, 11], [11, 12], [10, 13], [13, 14]]
  home.loot = [spot(-34, 78), spot(-22, -74), spot(52, -72), spot(-46, -80, up), spot(-46, 82, up), spot(54, 84, up)]
  return home
}

/** Where a block matters to someone whose feet are at `y`. Floors never push sideways: they are for standing on. */
export const blocks = (p: Part, y: number, tall: number) => p.kind !== 'floor' && p.y0 < y + tall && (p.tall ? p.y0 + STOREY - SLAB : p.y1) > y + STEP_UP

/** The height of the stairs at a point, or null when it is not on them. */
export function stairsAt(h: Home, x: number, z: number): number | null {
  const s = h.stairs
  if (!s || Math.abs(x - s.x) > s.hw || z > s.low || z < s.high) return null
  return ((s.low - z) / (s.low - s.high)) * s.y1
}
