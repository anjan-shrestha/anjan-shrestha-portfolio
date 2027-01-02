import { describe, expect, it } from 'vitest'
import {
  BREATH, BUSH_SEEN, DROP_TIME, GUNS, HANDLING, LIFE_GRACE, LIVES, MAX_HUNTERS, MEDKIT_HEAL, PISTOL, PLAYER, RIVALS, SAFE_AFTER_LAND, SPEED, SPRINT, STANCES, STORM_RADII, STORM_START, STORM_WAITS,
  bearing, dropHeight, newRoyale, pickCircle, place, points, startDrop, step, type Ev, type Input, type Royale,
} from './game'
import { BODY, CORNER, HOUSE_HEIGHT, LAND, PLACES, WALL_HEIGHT, buildWorld, clearShot, collide, firstHit, freeSpot, inBush, insideIsland, isFree, type World } from './world'

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const idle: Input = { mx: 0, mz: 0, turn: 0, fire: false, assist: false, auto: false }
const world = buildWorld()
/** Open ground, for tests about walking and shooting. */
const empty: World = { boxes: [], discs: [], bushes: [], lakes: [], flowers: [], patches: [], paths: [] }

/** A game already on the ground, with the player at the origin facing north and rivals placed by hand. */
function ground(rivals: [number, number][] = []): Royale {
  const s = newRoyale(rivals.length)
  s.phase = 'play'; s.landed = SAFE_AFTER_LAND + 1
  s.x = 0; s.z = 0; s.yaw = 0
  rivals.forEach(([x, z], i) => { s.rivals[i].x = x; s.rivals[i].z = z })
  return s
}
/** Runs the game for a while and gathers what happened. */
function run(s: Royale, w: World, seconds: number, input: Input = idle, seed = 1, until?: (e: Ev[]) => boolean) {
  const r = seeded(seed), all: Ev[] = []
  for (let i = 0; i < seconds * 60; i++) { const ev = step(s, w, 1 / 60, input, r); all.push(...ev); if (until?.(ev)) break }
  return all
}
const calm = (s: Royale) => { for (const r of s.rivals) { r.cool = 999; r.think = 999 } return s }

describe('the island', () => {
  it('is the original map: land 2180 wide with round corners, and the sea around it', () => {
    expect(LAND).toBe(1090); expect(CORNER).toBe(420)
    expect(insideIsland(0, 0)).toBe(true)
    expect(insideIsland(LAND - 5, 0)).toBe(true)
    expect(insideIsland(LAND - 5, LAND - 5)).toBe(false)
    expect(insideIsland(LAND + 10, 0)).toBe(false)
  })
  it('has the nine places, 18 houses, 13 walls, the pagoda in the middle and two lakes', () => {
    expect(PLACES.map((p) => p.name)).toEqual(['Old Bazaar', 'Tea Garden', 'Temple', 'Lake', 'Fort', 'Pine Wood', 'Riverside', 'Farm', 'Marigold Field'])
    expect(world.boxes.filter((b) => b.kind === 'house').length).toBe(18)
    expect(world.boxes.filter((b) => b.kind === 'wall').length).toBe(13)
    const pagoda = world.boxes.find((b) => b.kind === 'pagoda')!
    expect([pagoda.x, pagoda.z]).toEqual([0, -20])
    expect(world.lakes.length).toBe(2)
    expect(world.boxes.filter((b) => b.kind === 'house').every((b) => b.home && b.h === HOUSE_HEIGHT * b.home.floors)).toBe(true)
    expect(world.boxes.filter((b) => b.kind === 'wall').every((b) => b.h === WALL_HEIGHT)).toBe(true)
  })
  it('is built the same way every time, with pines in the Pine Wood and rows of tea bushes', () => {
    const again = buildWorld()
    expect(again.discs.length).toBe(world.discs.length)
    expect(again.bushes).toEqual(world.bushes)
    expect(world.discs.filter((d) => d.kind === 'pine').every((d) => Math.hypot(d.x - PLACES[5].x, d.z - PLACES[5].z) < 260)).toBe(true)
    expect(world.bushes.filter((b) => Math.abs(b.x - (PLACES[1].x + 12)) < 300 && Math.abs(b.z - PLACES[1].z) < 250).length).toBeGreaterThan(10)
  })
  it('leaves somewhere to stand near every named place', () => {
    for (const p of PLACES) {
      const [x, z] = freeSpot(p.x, p.z, world)
      expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(260)
      expect(isFree(x, z, BODY, world)).toBe(true)
    }
  })
  it('stops people at houses, walls, trees, rocks, the lakes and the water', () => {
    for (const b of world.boxes.filter((v) => !v.home)) {
      const [x, z] = collide(b.x, b.z, BODY, world)
      expect(Math.abs(x - b.x) >= b.hw || Math.abs(z - b.z) >= b.hd).toBe(true)
    }
    for (const c of world.discs) {
      const [x, z] = collide(c.x + 1, c.z, BODY, world)
      expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThanOrEqual(c.r + BODY - 1)
    }
    const [ex, ez] = collide(LAND + 500, LAND + 500, BODY, world)
    expect(insideIsland(ex, ez, BODY - 1)).toBe(true)
  })
  it('lets shots fly over the lakes but not through houses or trees, and bushes stop nothing', () => {
    const lone: World = { ...empty, boxes: [{ x: 0, z: 0, hw: 50, hd: 50, h: 92, kind: 'house', roof: 0 }] }
    expect(firstHit(-250, 0, 250, 0, lone)).toBeCloseTo(200, 0)
    expect(firstHit(-250, 200, 250, 200, lone)).toBe(Infinity)
    const pond: World = { ...empty, discs: [{ x: 0, z: 0, r: 200, kind: 'lake' }, { x: 0, z: 400, r: 20, kind: 'tree' }], bushes: [{ x: 0, z: -400, r: 40, kind: 'bush' }] }
    expect(clearShot(-300, 0, 300, 0, pond)).toBe(true)
    expect(clearShot(-300, 400, 300, 400, pond)).toBe(false)
    expect(clearShot(-300, -400, 300, -400, pond)).toBe(true)
    expect(inBush(pond, 0, -400)).toBe(true)
  })
})

describe('landing', () => {
  it('shows a map, then drops you from 760 for 2.8 seconds, then you can move', () => {
    const s = newRoyale(3)
    expect(s.phase).toBe('map')
    startDrop(s, world, PLACES[4].x, PLACES[4].z, seeded(2))
    expect(s.phase).toBe('drop')
    expect(dropHeight(0)).toBe(760); expect(dropHeight(DROP_TIME)).toBe(0)
    expect(step(s, world, 1, { ...idle, mz: 1 }, seeded(1))).toEqual([])
    const here = [s.x, s.z]
    const ev = step(s, world, DROP_TIME, idle, seeded(1))
    expect(s.phase).toBe('play')
    expect(ev.some((e) => e.kind === 'landed')).toBe(true)
    expect([s.x, s.z]).toEqual(here)
  })
  it('lands you on free ground in any place, and puts the rivals well away on free ground', () => {
    for (const p of [PLACES[0], PLACES[2], PLACES[3], PLACES[8]]) {
      const s = newRoyale()
      startDrop(s, world, p.x, p.z, seeded(4))
      expect(isFree(s.x, s.z, BODY, world)).toBe(true)
      for (const r of s.rivals) {
        expect(Math.hypot(r.x - s.x, r.z - s.z)).toBeGreaterThan(300)
        expect(isFree(r.x, r.z, BODY, world)).toBe(true)
      }
    }
  })
})

describe('walking', () => {
  it('walks at 208 a second, sideways at the same pace, and backwards at 0.72 of it', () => {
    const s = ground(); step(s, empty, 1, { ...idle, mz: 1 }, seeded(1))
    expect(Math.hypot(s.x, s.z)).toBeCloseTo(208, 0)
    const t = ground(); step(t, empty, 0.5, { ...idle, mx: 1, mz: 1 }, seeded(1))
    expect(Math.hypot(t.x, t.z)).toBeCloseTo(104, 0)
    const b = ground(); step(b, empty, 1, { ...idle, mz: -1 }, seeded(1))
    expect(Math.hypot(b.x, b.z)).toBeCloseTo(208 * 0.72, 0)
  })
})

describe('running, jumping and staying low', () => {
  const pace = (s: Royale) => Math.hypot(s.vx, s.vz)
  it('runs 1.5 times as fast until out of breath, then walks until some of it is back', () => {
    const s = calm(ground([[1000, 1000]])), go = { ...idle, mz: 1, sprint: true }
    run(s, empty, 1, go); expect(pace(s)).toBeCloseTo(SPEED * SPRINT, 0)
    s.x = s.z = 0
    expect(run(s, empty, BREATH, go, 1, (e) => e.some((x) => x.kind === 'winded')).some((e) => e.kind === 'winded')).toBe(true)
    run(s, empty, 0.5, go); expect(s.winded).toBe(true); expect(pace(s)).toBeCloseTo(SPEED, 0)
    run(s, empty, 3, idle); expect(s.winded).toBe(false)
  })
  it('does not run backwards, while aiming or while crouching', () => {
    for (const input of [{ ...idle, mz: -1, sprint: true }, { ...idle, mz: 1, sprint: true, aim: true }]) { const s = calm(ground([[1000, 1000]])); run(s, empty, 1, input); expect(s.sprinting).toBe(false); expect(pace(s)).toBeLessThan(SPEED) }
    const s = calm(ground([[1000, 1000]])); s.stance = 'crouch'
    run(s, empty, 1, { ...idle, mz: 1, sprint: true }); expect(pace(s)).toBeCloseTo(SPEED * STANCES.crouch.speed, 0)
  })
  it('jumps once, comes back to the ground, and cannot jump in the air', () => {
    const s = calm(ground([[1000, 1000]])), r = seeded(1), ev: Ev[] = []
    let top = 0
    for (let i = 0; i < 50; i++) { ev.push(...step(s, empty, 1 / 60, { ...idle, jump: i < 10 }, r)); top = Math.max(top, s.y) }
    expect(top).toBeGreaterThan(40); expect(top).toBeLessThan(50)
    expect(s.y).toBe(0)
    expect(ev.filter((e) => e.kind === 'jump').length).toBe(1); expect(ev.filter((e) => e.kind === 'thud').length).toBe(1)
  })
  it('crouches, lies down and stands up again, and the jump key stands you up first', () => {
    const s = calm(ground([[1000, 1000]])), tap = (i: Partial<Input>) => step(s, empty, 1 / 60, { ...idle, ...i }, seeded(1))
    tap({ stance: 'crouch' }); expect(s.stance).toBe('crouch')
    tap({ stance: 'prone' }); expect(s.stance).toBe('prone')
    tap({ stance: 'prone' }); expect(s.stance).toBe('stand')
    tap({ stance: 'crouch' }); tap({ jump: true }); expect(s.stance).toBe('stand'); expect(s.y).toBe(0)
  })
  it('hides you from rivals farther away when you lie down', () => {
    const seen = (stance: Royale['stance']) => { const s = ground([[0, -400]]); s.stance = stance; step(s, empty, 1 / 60, idle, seeded(1)); return s.rivals[0].target === PLAYER }
    expect(seen('stand')).toBe(true); expect(seen('prone')).toBe(false)
  })
})

describe('reloading and changing guns', () => {
  const armed = () => { const s = calm(ground([[1000, 1000]])); s.pickups.push({ id: 9, kind: 'gun', gun: 'rifle', ammo: 50, x: 0, z: 0, hold: 0 }); step(s, empty, 1 / 60, idle, seeded(1)); return s }
  it('loads a magazine from the rounds you carry, and no shot leaves during a reload', () => {
    const s = armed(); expect([s.gun, s.clip, s.ammo]).toEqual(['rifle', 30, 50])
    run(s, empty, 20, { ...idle, fire: true }, 1, () => s.reload > 0)
    expect([s.clip, s.ammo]).toEqual([0, 20])
    expect(run(s, empty, HANDLING.rifle.reload - 0.1, { ...idle, fire: true }).some((e) => e.kind === 'shot')).toBe(false)
    run(s, empty, 0.3); expect([s.clip, s.ammo]).toEqual([20, 20])
  })
  it('reloads with the key, but not when the magazine is full', () => {
    const s = armed(), key = { ...idle, reload: true }
    step(s, empty, 1 / 60, key, seeded(1)); expect(s.reload).toBe(0)
    step(s, empty, 1 / 60, { ...idle, fire: true }, seeded(1)); step(s, empty, 1 / 60, key, seeded(1)); expect(s.reload).toBeGreaterThan(0)
    run(s, empty, HANDLING.rifle.reload + 0.1); expect([s.clip, s.ammo]).toEqual([30, 49])
  })
  it('keeps both magazines as they were when you change guns', () => {
    const s = armed(), r = seeded(1)
    step(s, empty, 1 / 60, { ...idle, fire: true }, r); expect(s.clip).toBe(29)
    step(s, empty, 1 / 60, { ...idle, slot: 2 }, r); expect([s.gun, s.clip]).toEqual(['pistol', HANDLING.pistol.clip])
    run(s, empty, 0.5); step(s, empty, 1 / 60, { ...idle, fire: true }, r); expect(s.clip).toBe(HANDLING.pistol.clip - 1)
    step(s, empty, 1 / 60, { ...idle, slot: 1 }, r); expect([s.gun, s.clip, s.ammo]).toEqual(['rifle', 29, 49])
    step(s, empty, 1 / 60, { ...idle, slot: 2 }, r); expect(s.clip).toBe(HANDLING.pistol.clip - 1)
  })
  it('never loses the gun on your back when you find another one', () => {
    const s = armed(), r = seeded(1)
    step(s, empty, 1 / 60, { ...idle, slot: 2 }, r)
    s.pickups.push({ id: 10, kind: 'gun', gun: 'rifle', ammo: 5, x: 0, z: 0, hold: 0 }, { id: 11, kind: 'gun', gun: 'sniper', ammo: 5, x: 0, z: 0, hold: 0 })
    step(s, empty, 1 / 60, idle, r); expect(s.stowed).toMatchObject({ gun: 'rifle', ammo: 55 }); expect(s.hint).toBe('sniper')
    step(s, empty, 1 / 60, { ...idle, pick: true }, r); expect([s.gun, s.stowed]).toEqual(['sniper', null])
    expect(s.pickups).toContainEqual(expect.objectContaining({ gun: 'rifle', ammo: 55 }))
  })
})

describe('shooting', () => {
  it('knocks a rival out with four pistol shots in a line, and the bullets fly', () => {
    const s = calm(ground([[0, -300]]))
    const first = step(s, empty, 1 / 60, { ...idle, fire: true }, seeded(1))
    expect(first.some((e) => e.kind === 'shot')).toBe(true)
    expect(first.some((e) => e.kind === 'hit')).toBe(false) // still on its way
    expect(s.bullets.length).toBe(1)
    run(s, empty, 3, { ...idle, fire: true }, 1, () => !s.rivals[0].alive)
    expect(s.kills).toBe(1)
    expect(Math.ceil(100 / PISTOL.damage)).toBe(4)
  })
  it('counts a rival within 38 of the crosshair as aimed at, but not one far off', () => {
    const close = calm(ground([[30, -300]]))
    expect(run(close, empty, 0.5, { ...idle, fire: true }).some((e) => e.kind === 'hit')).toBe(true)
    const wide = calm(ground([[200, -300]]))
    expect(run(wide, empty, 0.5, { ...idle, fire: true }).some((e) => e.kind === 'hit')).toBe(false)
  })
  it('aims where a walking rival will be', () => {
    const s = calm(ground([[0, -600]]))
    s.rivals[0].vx = 146
    step(s, empty, 1 / 60, { ...idle, fire: true }, seeded(1))
    expect(s.bullets[0].vx).toBeGreaterThan(0)
  })
  it('Space turns you toward the best rival and shoots, or shoots straight ahead with nobody about', () => {
    const s = calm(ground([[250, -250]]))
    expect(run(s, empty, 1, { ...idle, assist: true }, 1, (e) => e.some((x) => x.kind === 'hit')).some((e) => e.kind === 'hit')).toBe(true)
    expect(Math.abs(s.yaw - bearing(250, -250))).toBeLessThan(0.15)
    const alone = calm(ground([[1000, 1000]]))
    expect(step(alone, empty, 1 / 60, { ...idle, assist: true }, seeded(1)).some((e) => e.kind === 'shot')).toBe(true)
  })
  it('does not shoot through a house', () => {
    const h = world.boxes.find((b) => b.kind === 'house')!
    const s = calm(ground([[h.x, h.z - h.hd - 120]]))
    s.x = h.x; s.z = h.z + h.hd + 60; s.yaw = 0
    expect(run(s, world, 1, { ...idle, fire: true }).some((e) => e.kind === 'hit')).toBe(false)
  })
  it('gives the shotgun six pellets of 14 and the rifle 16 a shot, as in the original', () => {
    expect([GUNS.shotgun.damage, GUNS.shotgun.pellets, GUNS.shotgun.every, GUNS.shotgun.reach, GUNS.shotgun.mag]).toEqual([14, 6, 0.78, 330, 14])
    expect([GUNS.rifle.damage, GUNS.rifle.every, GUNS.rifle.reach, GUNS.rifle.mag]).toEqual([16, 0.12, 900, 50])
    const s = calm(ground([[0, -100]])); s.gun = 'shotgun'; s.ammo = 14
    step(s, empty, 1 / 60, { ...idle, fire: true }, seeded(1))
    expect(s.bullets.length).toBe(6)
  })
})

describe('lives', () => {
  const cornered = () => { const s = ground([[0, -200]]); s.rivals[0].yaw = Math.PI; return s }
  it('cannot be hurt for five seconds after landing', () => {
    const s = cornered(); s.landed = 0
    run(s, empty, 4.5, idle, 9)
    expect(s.hp).toBe(100)
  })
  it('loses a life at zero, comes back at 100% and is safe for 2.6 seconds', () => {
    const s = cornered(); s.hp = 1
    run(s, empty, 40, idle, 5, (e) => e.some((x) => x.kind === 'life'))
    expect(s.lives).toBe(LIVES - 1)
    expect(s.hp).toBe(100)
    expect(s.grace).toBeGreaterThan(LIFE_GRACE - 0.1)
  })
  it('ends the game when the last life goes', () => {
    const s = cornered(); s.hp = 1; s.lives = 1
    run(s, empty, 40, idle, 5, () => s.phase !== 'play')
    expect(s.phase).toBe('over')
    expect(s.won).toBe(false)
  })
})

describe('winning and points', () => {
  it('wins when every rival is out, and scores 100 each, 500 for the win and 100 per life', () => {
    const s = calm(ground([[0, -200], [60, -210], [-60, -220]]))
    s.rivals.forEach((r) => { r.hp = 1 })
    run(s, empty, 20, { ...idle, assist: true }, 2, () => s.phase !== 'play')
    expect(s.won).toBe(true)
    expect(s.kills).toBe(3)
    expect(points(s)).toBe(300 + 500 + s.lives * 100)
    expect(place(s)).toBe(1)
  })
  it('gives only the knock-out points for a loss', () => {
    const s = newRoyale(3); s.kills = 2; s.won = false
    expect(points(s)).toBe(200)
  })
})

describe('rivals', () => {
  it('start 20 strong, each with a name', () => {
    const s = newRoyale()
    expect(s.rivals.length).toBe(RIVALS)
    expect(new Set(s.rivals.map((r) => r.name)).size).toBe(RIVALS)
  })
  it('never have more than two after the player at once', () => {
    const s = ground([[0, -300], [40, -320], [-40, -340], [80, -300], [-80, -310]])
    s.landed = 0
    const r = seeded(6)
    let most = 0
    for (let i = 0; i < 60 * 8; i++) { step(s, empty, 1 / 60, idle, r); most = Math.max(most, s.rivals.filter((v) => v.alive && v.target === PLAYER).length) }
    expect(most).toBeGreaterThan(0)
    expect(most).toBeLessThanOrEqual(MAX_HUNTERS)
  })
  it('do not see a player hiding in a bush until they come within 95', () => {
    const bushy: World = { ...empty, bushes: [{ x: 0, z: 0, r: 40, kind: 'bush' }] }
    const s = ground([[0, -300]])
    for (let i = 0; i < 60 * 3; i++) { s.rivals[0].x = 0; s.rivals[0].z = -300; step(s, bushy, 1 / 60, idle, seeded(i + 1)) }
    expect(s.hidden).toBe(true)
    expect(s.rivals[0].target).not.toBe(PLAYER)
    for (let i = 0; i < 60; i++) { s.rivals[0].x = 0; s.rivals[0].z = -(BUSH_SEEN - 20); step(s, bushy, 1 / 60, idle, seeded(i + 1)) }
    expect(s.rivals[0].target).toBe(PLAYER)
  })
  it('walk around houses and trees, stay on the island, and a game with an idle player always ends', () => {
    for (const seed of [1, 2, 3]) {
      const s = newRoyale(6)
      startDrop(s, world, PLACES[8].x, PLACES[8].z, seeded(seed))
      const r = seeded(seed + 10)
      step(s, world, DROP_TIME, idle, r)
      for (let i = 0; i < 60 * 300 && s.phase === 'play'; i++) step(s, world, 1 / 60, idle, r)
      expect(s.rivals.reduce((sum, v) => sum + v.walk, 0)).toBeGreaterThan(300)
      expect(s.phase).toBe('over')
      // Nobody ends up inside anything solid.
      for (const v of s.rivals) { expect(insideIsland(v.x, v.z, BODY - 1)).toBe(true); const [cx, cz] = collide(v.x, v.z, BODY, world); expect(Math.hypot(cx - v.x, cz - v.z)).toBeLessThan(1) }
    }
  }, 60000)
})

describe('loot', () => {
  it('lies by every house and in every place, taking turns', () => {
    const s = newRoyale(3)
    startDrop(s, world, 0, 0, seeded(5))
    const inside = world.boxes.reduce((n, b) => n + (b.home?.loot.length ?? 0), 0)
    expect(s.pickups.length).toBe(18 + 9 + inside)
    expect(s.pickups[0].kind === 'gun' && s.pickups[0].gun).toBe('shotgun')
    expect(s.pickups[1].kind).toBe('med')
    expect(s.pickups[2].gun).toBe('rifle')
    for (const p of s.pickups.slice(0, 27)) expect(isFree(p.x, p.z, BODY, world)).toBe(true)
  })
  it('leaves a medkit and their gun with the rounds left when a rival is knocked out', () => {
    const s = calm(ground([[0, -300]])); s.rivals[0].gun = 'rifle'; s.rivals[0].ammo = 23
    run(s, empty, 3, { ...idle, fire: true }, 1, () => !s.rivals[0].alive)
    expect(s.pickups.some((p) => p.kind === 'med')).toBe(true)
    expect(s.pickups.find((p) => p.kind === 'gun')).toMatchObject({ gun: 'rifle', ammo: 23 })
  })
  it('heals 50 with a medkit, but leaves it while life is above 95', () => {
    const s = calm(ground([[1000, 1000]])); s.hp = 96
    s.pickups.push({ id: 1, kind: 'med', gun: 'pistol', ammo: 0, x: 10, z: 0, hold: 0 })
    step(s, empty, 1 / 60, idle, seeded(1))
    expect(s.pickups.length).toBe(1)
    s.hp = 30
    step(s, empty, 1 / 60, idle, seeded(1))
    expect(s.hp).toBe(30 + MEDKIT_HEAL)
  })
  it('takes a gun with the pistol, adds rounds for the same gun, and swaps a different one with the pick-up key', () => {
    const s = calm(ground([[1000, 1000]]))
    s.pickups.push({ id: 2, kind: 'gun', gun: 'shotgun', ammo: 8, x: 0, z: 10, hold: 0 })
    step(s, empty, 1 / 60, idle, seeded(1))
    expect([s.gun, s.ammo]).toEqual(['shotgun', 8])
    s.pickups.push({ id: 3, kind: 'gun', gun: 'shotgun', ammo: 5, x: 0, z: 0, hold: 0 })
    step(s, empty, 1 / 60, idle, seeded(1))
    expect(s.ammo).toBe(13)
    s.pickups.push({ id: 4, kind: 'gun', gun: 'rifle', ammo: 50, x: 0, z: 0, hold: 0 })
    step(s, empty, 1 / 60, idle, seeded(1))
    expect(s.gun).toBe('shotgun'); expect(s.hint).toBe('rifle')
    step(s, empty, 1 / 60, { ...idle, pick: true }, seeded(1))
    expect(s.gun).toBe('rifle')
    expect(s.pickups.some((p) => p.gun === 'shotgun' && p.ammo === 13)).toBe(true)
  })
  it('shows a label for the nearest thing within 180', () => {
    const s = calm(ground([[1000, 1000]]))
    s.pickups.push({ id: 5, kind: 'gun', gun: 'rifle', ammo: 50, x: 150, z: 0, hold: 0 })
    step(s, empty, 1 / 60, idle, seeded(1))
    expect(s.label?.gun).toBe('rifle')
  })
  it('falls back to the pistol when the rounds run out', () => {
    const s = calm(ground([[0, -250]])); s.gun = 'shotgun'; s.ammo = 1
    const ev = step(s, empty, 1 / 60, { ...idle, fire: true }, seeded(1))
    expect(ev.some((e) => e.kind === 'empty')).toBe(true)
    expect(s.gun).toBe('pistol')
  })
})

describe('the storm', () => {
  it('starts at 1720 and shrinks five times to 860, 560, 330, 170 and 60, waiting 24 seconds first', () => {
    const s = calm(ground([[1000, 1000]]))
    expect(s.zone.r).toBe(STORM_START)
    run(s, empty, STORM_WAITS[0] - 0.1)
    expect(s.zone.mode).toBe('wait')
    const sizes: number[] = [], r = seeded(3)
    for (let i = 0; i < 60 * 400 && s.zone.mode !== 'done'; i++) {
      s.hp = 100; s.rivals[0].hp = 100; s.x = s.zone.x; s.z = s.zone.z; s.rivals[0].x = s.zone.x; s.rivals[0].z = s.zone.z + 10
      if (step(s, world, 1 / 60, idle, r).some((e) => e.kind === 'storm' && e.mode !== 'move')) sizes.push(Math.round(s.zone.r))
    }
    expect(sizes).toEqual(STORM_RADII)
  })
  it('hurts you outside the circle, 3% a second at first', () => {
    const s = calm(ground([[1000, 1000]])); s.zone.r = 100; s.x = 400
    run(s, empty, 1)
    expect(s.inStorm).toBe(true)
    expect(s.hp).toBeCloseTo(97, 0)
  })
  it('knocks out rivals caught in it', () => {
    const s = calm(ground([[1000, 0]])); s.rivals[0].hp = 0.01; s.zone.r = 100
    expect(step(s, empty, 1 / 60, idle, seeded(1)).some((e) => e.kind === 'ko' && e.by === 'storm')).toBe(true)
  })
  it('puts the next circle on free ground, and never closes the last circles around a house or a lake', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const [x, z] = pickCircle(world, 0, 0, 170, 700, seeded(seed))
      expect(isFree(x, z, 30, world)).toBe(true)
      for (const b of world.boxes) expect(Math.hypot(Math.max(Math.abs(x - b.x) - b.hw, 0), Math.max(Math.abs(z - b.z) - b.hd, 0))).toBeGreaterThanOrEqual(170)
      for (const l of world.lakes) expect(Math.hypot(x - l.x, z - l.z)).toBeGreaterThan(l.r + 170)
    }
  })
})
