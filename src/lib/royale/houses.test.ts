import { describe, expect, it } from 'vitest'
import { CLIMB, GUNS, PLAYER, SAFE_AFTER_LAND, bagRoom, bagUsed, newRoyale, startDrop, step, type Ev, type Input, type Pickup, type Royale } from './game'
import { STOREY, blocks } from './houses'
import { ITEMS, VEST, findLoot } from './items'
import { BODY, PLACES, buildWorld, canWalk, clearShot, collide, firstHit, floorAt, houseAt, insideIsland, isFree, windowAhead, type Box, type World } from './world'

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const idle: Input = { mx: 0, mz: 0, turn: 0, fire: false, assist: false, auto: false }
const world = buildWorld()
const homes = world.boxes.filter((b): b is Box & { home: NonNullable<Box['home']> } => !!b.home)
const big = homes.find((b) => b.home.floors === 2)!, small = homes.find((b) => b.home.floors === 1)!
/** One house alone in an open field. */
const only = (b: Box): World => ({ boxes: [b], discs: [], bushes: [], lakes: [], flowers: [], patches: [], paths: [], doors: b.home!.doors.map((d) => ({ ...d, home: 0 })), chests: b.home!.chest ? [b.home!.chest] : [] })
function at(x: number, z: number, y = 0, rivals: [number, number, number][] = [[-900, -600, 0]]): Royale {
  const s = newRoyale(rivals.length)
  s.phase = 'play'; s.landed = SAFE_AFTER_LAND + 1; s.x = x; s.z = z; s.y = s.floor = y
  rivals.forEach(([rx, rz, ry], i) => { Object.assign(s.rivals[i], { x: rx, z: rz, y: ry, cool: 999, think: 999 }) })
  return s
}
function run(s: Royale, w: World, seconds: number, input: Partial<Input> = {}, until?: () => boolean) {
  const r = seeded(3), all: Ev[] = []
  for (let i = 0; i < seconds * 60; i++) { all.push(...step(s, w, 1 / 60, { ...idle, ...input }, r)); if (until?.()) break }
  return all
}
const face = (s: Royale, x: number, z: number) => { s.yaw = Math.atan2(-(x - s.x), -(z - s.z)) }
/** Walks somewhere with the same keys a person uses. */
function walk(s: Royale, w: World, x: number, z: number, sprint = false) {
  const r = seeded(4)
  for (let i = 0; i < 60 * 8 && Math.hypot(x - s.x, z - s.z) > 6; i++) { face(s, x, z); step(s, w, 1 / 60, { ...idle, mz: 1, sprint }, r) }
  return Math.hypot(x - s.x, z - s.z) <= 6
}
const drop = (s: Royale, p: Partial<Pickup>) => s.pickups.push({ id: 900 + s.pickups.length, kind: 'item', gun: 'pistol', ammo: 0, x: s.x, z: s.z, hold: 0, y: s.y, ...p })

describe('the houses', () => {
  it('are 11 cottages and 7 houses with two floors, on land and apart from each other', () => {
    expect([homes.filter((b) => b.home.floors === 1).length, homes.filter((b) => b.home.floors === 2).length]).toEqual([11, 7])
    for (const b of homes) {
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) expect(insideIsland(b.x + sx * b.hw, b.z + sz * b.hd, 20)).toBe(true)
      for (const o of world.boxes) if (o !== b && o.home !== b.home) expect(Math.max(Math.abs(o.x - b.x) - o.hw - b.hw, Math.abs(o.z - b.z) - o.hd - b.hd)).toBeGreaterThan(BODY * 2 + 4)
    }
  })
  it('leave room to walk every way between rooms, in every house', () => {
    for (const b of homes) for (const [i, k] of b.home.links) {
      const a = b.home.nodes[i], c = b.home.nodes[k]
      if (a.y === c.y) expect([b.x, b.z, i, k, canWalk(world, a.x, a.z, c.x, c.z, a.y)]).toEqual([b.x, b.z, i, k, true])
    }
  })
  it('have a way in that is clear outside, and loot and chests that can be reached', () => {
    for (const b of homes) {
      expect(isFree(b.home.nodes[0].x, b.home.nodes[0].z, BODY, world)).toBe(true)
      for (const l of [...b.home.loot, ...(b.home.chest ? [b.home.chest] : [])]) {
        expect(houseAt(world, l.x, l.z)).toBe(world.boxes.indexOf(b)); expect(floorAt(world, l.x, l.z, l.y)).toBe(l.y)
        if (l !== b.home.chest) for (const p of b.home.parts) if (blocks(p, l.y, 20)) expect(Math.abs(l.x - p.x) > p.hw || Math.abs(l.z - p.z) > p.hd).toBe(true)
        expect(b.home.nodes.some((n) => { const d = Math.hypot(n.x - l.x, n.z - l.z), k = Math.max(0, 1 - 30 / Math.max(30, d)); return n.y === l.y && canWalk(world, n.x, n.z, n.x + (l.x - n.x) * k, n.z + (l.z - n.z) * k, l.y) })).toBe(true)
      }
    }
  })
  it('have windows with room to land inside and out, except where the next thing is too close', () => {
    for (const b of homes) for (const v of b.home.windows) for (const side of [1, -1]) {
      const x = v.x + v.nx * 34 * side, z = v.z + v.nz * 34 * side
      if (side < 0) expect([b.x, v.x - b.x, v.z - b.z, v.y, !!windowAhead(world, x, z, v.y, Math.atan2(-v.nx, -v.nz))]).toEqual([b.x, v.x - b.x, v.z - b.z, v.y, true])
      else if (v.y === 0) expect(!!windowAhead(only(b), x, z, 0, Math.atan2(v.nx, v.nz))).toBe(true)
    }
  })
})

describe('going into houses', () => {
  for (const b of [big, small, homes.filter((h) => h.home.floors === 2)[1]]) it(`walks in by the door, through every room${b.home.floors === 2 ? ', up the stairs and back out' : ' and back out'}, at a walk and at a run`, () => {
    for (const sprint of [false, true]) {
      const w = only(b), n = b.home.nodes, s = at(n[0].x, n[0].z)
      const way = b.home.floors === 2 ? [1, 2, 3, 4, 5, 4, 3, 1, 6, 7, 8, 9, 11, 12, 11, 9, 10, 13, 14, 13, 10, 9, 8, 7, 6, 1, 0] : [1, 2, 3, 4, 3, 2, 1, 0]
      for (const i of way) { expect([i, walk(s, w, n[i].x, n[i].z, sprint)]).toEqual([i, true]); expect(Math.abs(s.y - n[i].y)).toBeLessThan(8) }
      expect(s.hp).toBe(100)
    }
  })
  it('does not let anyone through a wall, however they push', () => {
    const r = seeded(8)
    for (const b of [big, small]) for (let k = 0; k < 60; k++) {
      const w = only(b), start = b.home.nodes[1 + Math.floor(r() * (b.home.nodes.length - 1))], s = at(start.x, start.z, start.y)
      const a = r() * Math.PI * 2; s.yaw = a
      for (let i = 0; i < 90; i++) {
        step(s, w, 1 / 30, { ...idle, mz: 1, mx: r() < 0.3 ? 1 : 0, sprint: true, turn: (r() - 0.5) * 0.1 }, r)
        if (b.home.parts.some((p) => blocks(p, s.y, 72) && Math.abs(s.x - p.x) < p.hw && Math.abs(s.z - p.z) < p.hd)) throw new Error(`inside a wall at ${s.x - b.x}, ${s.z - b.z}, ${s.y}`)
      }
    }
  })
  it('keeps your head under the ceiling when you jump', () => {
    const s = at(small.home.nodes[2].x, small.home.nodes[2].z), w = only(small)
    let top = 0
    run(s, w, 1, { jump: true }, () => { top = Math.max(top, s.y); return false })
    expect(top).toBeGreaterThan(3); expect(top + 72).toBeLessThanOrEqual(STOREY)
  })
})

describe('doors', () => {
  it('open for you, swing away from you, and shut behind you', () => {
    const w = only(small), n = small.home.nodes, s = at(n[0].x, n[0].z + 60)
    run(s, w, 0.1); expect(s.doors[0].open).toBe(0)
    walk(s, w, n[0].x, n[0].z - 8); run(s, w, 0.3)
    expect(s.doors[0].open).toBe(1); expect(s.doors[0].dir).toBe(-1)
    walk(s, w, n[4].x, n[4].z); run(s, w, 1.5); expect(s.doors[0].open).toBe(0)
    for (const i of [3, 2, 1]) walk(s, w, n[i].x, n[i].z)
    run(s, w, 0.3); expect(s.doors[0].open).toBe(1); expect(s.doors[0].dir).toBe(1)
  })
  it('stay open when propped, until you let go of them', () => {
    const w = only(small), n = small.home.nodes, s = at(n[1].x, n[1].z)
    step(s, w, 1 / 60, idle, seeded(1)); expect(s.prompt).toBe('prop')
    step(s, w, 1 / 60, { ...idle, use: true }, seeded(1)); walk(s, w, n[2].x, n[2].z); walk(s, w, n[4].x, n[4].z); run(s, w, 3)
    expect(s.doors[0].open).toBe(1)
    walk(s, w, n[2].x, n[2].z); walk(s, w, n[1].x, n[1].z); step(s, w, 1 / 60, { ...idle, use: true }, seeded(1)); walk(s, w, n[2].x, n[2].z); walk(s, w, n[4].x, n[4].z); run(s, w, 2)
    expect(s.doors[0].open).toBe(0)
  })
  it('stop shots and looks while shut, but not while open', () => {
    const w = only(small), d = small.home.doors[0]
    expect(clearShot(d.x, d.z + 60, d.x, d.z - 40, w, 45, 45, [{ open: 0 }])).toBe(false)
    expect(clearShot(d.x, d.z + 60, d.x, d.z - 40, w, 45, 45, [{ open: 1 }])).toBe(true)
  })
})

describe('windows and falling', () => {
  const south = (y: number) => big.home.windows.find((v) => v.nz === 1 && v.y === y)!
  it('let you climb out and in on the ground floor without a scratch', () => {
    const w = only(big), v = south(0), s = at(v.x, v.z - 34); s.yaw = Math.PI
    expect(run(s, w, CLIMB + 0.3, {}).length).toBe(0)
    step(s, w, 1 / 60, { ...idle, jump: true }, seeded(1)); expect(s.climb).not.toBeNull()
    run(s, w, CLIMB + 0.3); expect(houseAt(w, s.x, s.z)).toBe(-1); expect([s.y, s.hp]).toEqual([0, 100])
    s.yaw = 0; step(s, w, 1 / 60, { ...idle, jump: true }, seeded(1)); run(s, w, CLIMB + 0.3); expect(houseAt(w, s.x, s.z)).toBe(0)
  })
  it('drop you to the ground from upstairs, and that hurts a little', () => {
    const w = only(big), v = south(STOREY), s = at(v.x, v.z - 34, STOREY); s.yaw = Math.PI
    const ev = [...step(s, w, 1 / 60, { ...idle, jump: true }, seeded(1)), ...run(s, w, CLIMB + 1)]
    expect(s.y).toBe(0); expect(ev.some((e) => e.kind === 'fall')).toBe(true)
    expect(s.hp).toBeGreaterThan(80); expect(s.hp).toBeLessThan(95)
  })
  it('jump as usual when you do not face a window', () => {
    const v = south(0), s = at(v.x, v.z - 34); s.yaw = 0
    step(s, only(big), 1 / 60, { ...idle, jump: true }, seeded(1)); expect(s.climb).toBeNull(); expect(s.air).toBe(true)
  })
})

describe('shooting in three dimensions', () => {
  it('goes through an open window, but not through the wall beside it or the floor', () => {
    const v = big.home.windows.find((o) => o.nx !== 0 && o.y === 0)!, w = only(big)
    expect(firstHit(v.x + v.nx * 80, v.z, v.x - v.nx * 40, v.z, w, 55, 55)).toBe(Infinity)
    expect(firstHit(v.x + v.nx * 80, v.z, v.x - v.nx * 40, v.z, w, 20, 20)).toBeLessThan(90)
    const b = big.home.nodes[12]
    expect(clearShot(b.x - 10, b.z, b.x + 10, b.z, w, 40, STOREY + 40)).toBe(false)
  })
  it('hits someone upstairs only when you aim up at them, and never someone on another floor', () => {
    const open: World = { boxes: [], discs: [], bushes: [], lakes: [], flowers: [], patches: [], paths: [] }
    const shots = (pitch: number) => { const s = at(0, 0, 0, [[0, -300, 92]]); s.rivals[0].y = 92; s.pitch = pitch; const r = seeded(2), b = step(s, open, 1 / 60, { ...idle, fire: true }, r), up = s.bullets[0].vy; return [b.some((e) => e.kind === 'shot'), up] as const }
    expect(shots(0)[1]).toBeCloseTo(0, 5); expect(shots(Math.atan(80 / 300))[1]).toBeGreaterThan(0)
  })
  it('counts a shot aimed at the head for more', () => {
    const open: World = { boxes: [], discs: [], bushes: [], lakes: [], flowers: [], patches: [], paths: [] }
    const hurt = (pitch: number) => { const s = at(0, 0, 0, [[0, -300, 0]]); s.pitch = pitch; const ev = [...step(s, open, 1 / 60, { ...idle, fire: true }, seeded(2)), ...run(s, open, 0.25)]; return [100 - s.rivals[0].hp, ev.some((e) => e.kind === 'hit' && e.head)] }
    expect(hurt(0)).toEqual([GUNS.pistol.damage, false])
    expect(hurt(Math.atan(10 / 300))).toEqual([GUNS.pistol.damage * 1.7, true])
  })
})

describe('the bag', () => {
  const w = only(small), spot = small.home.nodes[2], ready = () => at(spot.x, spot.z)
  it('takes things until it is full, and a backpack makes room', () => {
    const s = ready()
    for (let i = 0; i < 4; i++) drop(s, { item: 'kit' })
    const ev = run(s, w, 0.2)
    expect(s.bag.items.kit).toBe(3); expect(bagUsed(s.bag)).toBe(bagRoom(s.bag)); expect(ev.filter((e) => e.kind === 'full').length).toBe(1)
    drop(s, { kind: 'gear', gear: 'pack', level: 1 }); run(s, w, 0.2); expect(s.bag.items.kit).toBe(4); expect(s.pickups.length).toBe(0)
  })
  it('heals by the item’s rules after its time, and not before', () => {
    const s = ready(); s.hp = 30; s.bag.items.aid = 1
    step(s, w, 1 / 60, { ...idle, heal: 'aid' }, seeded(1)); run(s, w, ITEMS.aid.time - 0.2); expect([s.hp, s.bag.items.aid]).toEqual([30, 1])
    run(s, w, 0.3); expect([s.hp, s.bag.items.aid, s.using]).toEqual([75, 0, null])
  })
  it('stops without using it up when you shoot, and says why when it cannot help', () => {
    const s = ready(); s.hp = 30; s.bag.items.bandage = 1
    step(s, w, 1 / 60, { ...idle, heal: 'bandage' }, seeded(1)); expect(run(s, w, 0.1, { fire: true }).some((e) => e.kind === 'stopped')).toBe(true)
    run(s, w, 3); expect([s.hp, s.bag.items.bandage]).toEqual([30, 1])
    s.hp = 90; expect(step(s, w, 1 / 60, { ...idle, heal: 'bandage' }, seeded(1)).some((e) => e.kind === 'cannot')).toBe(true)
    expect(step(s, w, 1 / 60, { ...idle, heal: 'pills' }, seeded(1)).some((e) => e.kind === 'cannot')).toBe(true); expect(s.using).toBeNull()
  })
  it('heals slowly after an energy drink', () => {
    const s = ready(); s.hp = 50; s.bag.items.drink = 1
    step(s, w, 1 / 60, { ...idle, heal: 'drink' }, seeded(1)); run(s, w, ITEMS.drink.time + 21); expect(s.hp).toBeCloseTo(70, 0); expect(s.boost).toBe(0)
  })
  it('puts things down where they can be picked up again', () => {
    const s = ready(); s.bag.items.drink = 2
    step(s, w, 1 / 60, { ...idle, drop: 'drink' }, seeded(1)); expect(s.bag.items.drink).toBe(1)
    run(s, w, 5); expect(s.bag.items.drink).toBe(1)
    const n = small.home.nodes; walk(s, w, n[4].x, n[4].z); walk(s, w, spot.x, spot.z); expect(s.bag.items.drink).toBe(2)
  })
  it('keeps rounds for a gun until you find it', () => {
    const s = ready()
    drop(s, { kind: 'ammo', gun: 'rifle', ammo: 24 }); run(s, w, 0.1); expect(s.bag.ammo.rifle).toBe(24)
    drop(s, { kind: 'gun', gun: 'rifle', ammo: 50 }); run(s, w, 0.1); expect([s.gun, s.ammo, s.bag.ammo.rifle]).toEqual(['rifle', 74, undefined])
  })
  it('wears the better vest, which takes part of each hit until it breaks', () => {
    const s = ready()
    drop(s, { kind: 'gear', gear: 'vest', level: 2 }); drop(s, { kind: 'gear', gear: 'vest', level: 1 }); run(s, w, 0.1)
    expect(s.vest).toEqual({ level: 2, hp: VEST[2].hp })
    const hit = () => { s.bullets.push({ x: s.x, z: s.z + 30, vx: 0, vz: -900, left: 300, dmg: 40, from: 0, y: 45, vy: 0, head: false }); return run(s, w, 0.1) }
    hit(); expect(s.hp).toBeCloseTo(100 - 40 * 0.55 * 0.65, 3)
    s.pickups = []; s.vest!.hp = 1; expect(hit().some((e) => e.kind === 'broke')).toBe(true); expect(s.vest).toBeNull()
  })
  it('gets three things out of a chest, once', () => {
    const c = big.home.chest!, n = big.home.nodes[12], b = only(big), s = at(n.x, n.z, n.y)
    expect(Math.hypot(c.x - n.x, c.z - n.z)).toBeLessThan(54)
    walk(s, b, n.x, n.z + 14); step(s, b, 1 / 60, idle, seeded(1)); expect(s.prompt).toBe('chest')
    step(s, b, 1 / 60, { ...idle, use: true }, seeded(1)); expect(s.pickups.length).toBe(3); expect(s.pickups.every((p) => p.y === STOREY)).toBe(true)
    step(s, b, 1 / 60, { ...idle, use: true }, seeded(1)); expect(s.pickups.length).toBe(3)
  })
  it('finds better gear in chests', () => {
    const r = seeded(5), all = Array.from({ length: 400 }, () => findLoot(r, true))
    expect(all.some((f) => f.kind === 'ammo')).toBe(false); expect(all.every((f) => f.kind !== 'gear' || f.level >= 2)).toBe(true)
  })
})

describe('rivals in houses', () => {
  const send = (b: Box, from: [number, number, number], to: { x: number; z: number; y: number }, seconds = 30) => {
    const s = at(from[0] + 700 * (from[0] > 0 ? -1 : 1), from[1], 0, [from]), r = s.rivals[0], w = only(b), rand = seeded(6)
    for (let i = 0; i < seconds * 60; i++) { Object.assign(r, { think: 999, goalX: to.x, goalZ: to.z, goalY: to.y, hasGoal: true }); step(s, w, 1 / 60, idle, rand); if (Math.hypot(r.x - to.x, r.z - to.z) < 30 && Math.abs(r.y - to.y) < 10) return true }
    return false
  }
  it('find their way from any side to every room, upstairs too, and out again', () => {
    for (const b of [big, small, homes.filter((h) => h.home.floors === 2)[1]]) {
      for (const [dx, dz] of [[0, 260], [0, -260], [260, 0], [-260, 0]]) for (const l of b.home.loot) expect([dx, dz, l, send(b, [b.x + dx, b.z + dz, 0], l)]).toEqual([dx, dz, l, true])
      // To a spot outside, toward the middle of the island.
      for (const n of b.home.nodes) for (const to of [{ x: b.x - Math.sign(b.x) * (b.hw + 70), z: b.z }, { x: b.x, z: b.z - Math.sign(b.z) * (b.hd + 70) }]) expect([b.x, b.z, n, to, send(b, [n.x, n.z, n.y], { ...to, y: 0 })]).toEqual([b.x, b.z, n, to, true])
    }
  })
  it('see and shoot you through a window, and never through a wall', () => {
    const v = big.home.windows.find((o) => o.nx !== 0 && o.y === 0)!, w = only(big)
    const hunt = (z: number) => { const s = at(v.x - v.nx * 40, v.z, 0, [[v.x + v.nx * 200, z, 0]]); s.rivals[0].think = 0; step(s, w, 1 / 60, idle, seeded(1)); return s.rivals[0].target === PLAYER }
    expect(hunt(v.z)).toBe(true); expect(hunt(v.z - 150)).toBe(false)
  })
  it('end up nowhere solid in whole games on the island', () => {
    const seen: number[][] = []
    for (const seed of [1, 2, 3, 4]) {
      const s = newRoyale(12), r = seeded(seed + 20)
      startDrop(s, world, PLACES[0].x, PLACES[0].z, seeded(seed))
      let indoors = 0, upstairs = 0
      for (let i = 0; i < 60 * 100 && s.phase !== 'over'; i++) {
        s.hp = 100; step(s, world, 1 / 60, idle, r)
        if (i % 20 === 0) for (const v of s.rivals) if (v.alive) {
          if (houseAt(world, v.x, v.z) >= 0) indoors++
          if (v.y > 80) upstairs++
          const [cx, cz] = collide(v.x, v.z, BODY, world, v.y); expect(Math.hypot(cx - v.x, cz - v.z)).toBeLessThan(2)
        }
      }
      seen.push([indoors, upstairs])
    }
    expect(seen.every(([indoors]) => indoors > 10)).toBe(true); expect(seen.some(([, upstairs]) => upstairs > 0)).toBe(true)
  }, 120000)
})
