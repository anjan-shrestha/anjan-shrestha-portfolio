import { BOOST_HEAL, BOOST_MAX, BOOST_SPEED, HELMET, ITEMS, ITEM_LIST, ROOM, ROUNDS_PER_PLACE, VEST, findLoot, gearName, type Found, type GearId, type ItemId, type Worn } from './items'
import { STEP_UP } from './houses'
import { BODY, CHEST, PERSON, PLACES, ceilingAt, clearShot, collide, firstHit, floorAt, freeSpot, houseAt, inBush, insideIsland, isFree, wayTo, windowAhead, type World } from './world'

export const SPEED = 208
/** Walking backwards is slower. */
export const BACK = 0.72
export const RIVAL_SPEED = 146

/** Sprinting, and how long a full breath lasts and takes to come back, in seconds. Out of breath, you walk until a quarter is back. */
export const SPRINT = 1.5
export const BREATH = 7
export const BREATH_BACK = 5
export const BREATH_AGAIN = 0.25
export const AIM_SPEED = 0.6
/** A jump goes up at JUMP and falls back with GRAVITY: about 45 high, and 0.7 seconds long. */
export const JUMP = 255
export const GRAVITY = 720
/** Landing faster than SAFE_FALL hurts, more the faster you land. An upstairs window costs about 11% of a life. */
export const SAFE_FALL = 340
export const FALL_HURT = 0.45
/** Climbing through a window, in seconds. */
export const CLIMB = 0.6
/** How far up and down you can look, in radians. */
export const LOOK_UP = 0.5
export const LOOK_DOWN = -0.62
/** A shot to the head counts this many times. It is a head shot when the crosshair is this high on someone. */
export const HEAD = 1.7
const HEAD_FROM = 63, HEAD_TO = 84
/** Doors open for anyone this close, and shut this many seconds after they are gone. */
export const DOOR_NEAR = 62
export const DOOR_SHUT = 0.7
export const REACH = 52
/** Lower is slower, but harder to see and to hit. `seen` scales how far rivals see you, `body` how wide a target you are, `cone` how far shots stray. */
export type Stance = 'stand' | 'crouch' | 'prone'
export const STANCES: Record<Stance, { speed: number; seen: number; body: number; cone: number; eyes: number; tall: number }> = {
  stand: { speed: 1, seen: 1, body: 1, cone: 1, eyes: 60, tall: PERSON },
  crouch: { speed: 0.55, seen: 0.8, body: 0.8, cone: 0.75, eyes: 42, tall: 54 },
  prone: { speed: 0.28, seen: 0.55, body: 0.55, cone: 0.55, eyes: 20, tall: 30 },
}

export type GunId = 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper'
/**
 * `damage` is per pellet. `cone` is how far a shot can stray, in radians. `speed` is how fast its bullets fly.
 * `mag` is the rounds a pickup gives. `keep` is the distance rivals keep with it. `use` is what its label says.
 */
export type Gun = { id: GunId; name: string; damage: number; pellets: number; every: number; reach: number; cone: number; speed: number; mag: number; keep: number; color: string; use: string }
export const GUNS: Record<GunId, Gun> = {
  pistol: { id: 'pistol', name: 'Pistol', damage: 26, pellets: 1, every: 0.32, reach: 620, cone: 0.02, speed: 900, mag: Infinity, keep: 220, color: '#c9c2cf', use: 'always with you' },
  shotgun: { id: 'shotgun', name: 'Shotgun', damage: 14, pellets: 6, every: 0.78, reach: 330, cone: 0.2, speed: 860, mag: 14, keep: 110, color: '#ff9f43', use: 'for up close' },
  rifle: { id: 'rifle', name: 'Rifle', damage: 16, pellets: 1, every: 0.12, reach: 900, cone: 0.03, speed: 1050, mag: 50, keep: 290, color: '#7bd36a', use: 'for far away' },
  smg: { id: 'smg', name: 'SMG', damage: 13, pellets: 1, every: 0.1, reach: 480, cone: 0.06, speed: 950, mag: 45, keep: 170, color: '#4cc9f0', use: 'fast, for short range' },
  sniper: { id: 'sniper', name: 'Sniper', damage: 85, pellets: 1, every: 1.3, reach: 1100, cone: 0.005, speed: 1600, mag: 5, keep: 420, color: '#c77dff', use: 'very far, slow, big hits' },
}
export const PISTOL = GUNS.pistol
/** How the player handles each gun. `clip` is rounds before a reload, `reload` is seconds, `kick` is recoil in radians a shot, `zoom` is how much aiming magnifies. */
export const HANDLING: Record<GunId, { clip: number; reload: number; kick: number; zoom: number }> = {
  pistol: { clip: 12, reload: 1.2, kick: 0.012, zoom: 1.25 },
  shotgun: { clip: 6, reload: 2.4, kick: 0.035, zoom: 1.2 },
  rifle: { clip: 30, reload: 2, kick: 0.009, zoom: 1.6 },
  smg: { clip: 25, reload: 1.7, kick: 0.007, zoom: 1.35 },
  sniper: { clip: 5, reload: 2.8, kick: 0.045, zoom: 3 },
}
/** The player's bullets fly this many times faster than the table, so you can aim straight at people. */
export const PLAYER_SHOT_SPEED = 3.2
export const RIVAL_ON_PLAYER = 0.55
export const RIVAL_ON_RIVAL = 0.3

/** Aim help: a rival this close to the crosshair line counts as aimed at. */
export const AIM_NEAR = 38
export const LOOK_SLOW = 0.65
export const FOLLOW = 0.75
export const ASSIST_TURN = 7.5
export const TOUCH_SNAP = 0.45

export const MEDKIT_HEAL = 50
/** A medkit stays on the ground while life is above this. */
export const MEDKIT_FULL = 95
export const PICKUP_RANGE = 34
export const LABEL_RANGE = 180
export const MAX_PICKUPS = 260
/** Loot by the houses and places takes turns in this order. */
const CYCLE: ('med' | GunId)[] = ['shotgun', 'med', 'rifle', 'smg', 'med', 'sniper']
const START_GUNS: [GunId, number][] = [['pistol', 0.4], ['smg', 0.2], ['rifle', 0.2], ['shotgun', 0.15], ['sniper', 0.05]]
export function randomGun(rand: () => number): GunId {
  let k = rand()
  for (const [g, w] of START_GUNS) { if (k < w) return g; k -= w }
  return 'pistol'
}

export const DROP_TIME = 2.8
export const DROP_HEIGHT = 760
/** How high the parachute is, from the time since the jump. */
export const dropHeight = (t: number) => DROP_HEIGHT * Math.max(0, 1 - t / DROP_TIME) ** 1.35
export const SAFE_AFTER_LAND = 5
export const LIFE_GRACE = 2.6
export const LIVES = 3
export const MAX_HUNTERS = 2
export const RIVALS = 20
export const SEE_PLAYER = 520
export const SEE_RIVAL = 230
/** In a bush and quiet this long, someone is only seen from BUSH_SEEN away. */
export const BUSH_QUIET = 1.2
export const BUSH_SEEN = 95
/** Rivals shoot after seeing someone this long, and miss by less the longer they look. */
export const REACT = 0.55
const MISS_START = 0.19, MISS_DROP = 0.03, MISS_MIN = 0.09, MISS_BEHIND = 1.8
export const NAMES = ['Kiran', 'Maya', 'Dev', 'Tara', 'Asha', 'Ravi', 'Nima', 'Sunil', 'Lila', 'Bina', 'Arjun', 'Pasang', 'Mina', 'Dorje', 'Sita', 'Tashi', 'Bishal', 'Lhakpa', 'Anita', 'Rohan', 'Pema', 'Suman']
/** `target` is a rival's id, or one of these. */
export const NOBODY = -1
export const PLAYER = -2

/** The storm: the safe circle shrinks five times. Waits and closing are in seconds, damage is % of a life per second outside. */
export const STORM_START = 1720
export const STORM_RADII = [860, 560, 330, 170, 60]
export const STORM_WAITS = [24, 14, 12, 10, 8]
export const STORM_SHRINK = [20, 16, 14, 12, 12]
export const STORM_DAMAGE = [3, 5, 8, 12, 16]
export type Zone = { stage: number; mode: 'wait' | 'move' | 'done'; t: number; x: number; z: number; r: number; fx: number; fz: number; fr: number; tx: number; tz: number; tr: number }

export type Rival = {
  /** Height of the feet, and the heights of where they last saw someone and of where they are going. */
  y: number; lastY: number; goalY: number
  /** The next point on the way there, and how long until they look at the way again. */
  wayX: number; wayZ: number; wayT: number
  id: number; name: string; x: number; z: number; yaw: number; vx: number; vz: number; hp: number; alive: boolean; gun: GunId; ammo: number
  cool: number; think: number; target: number; seen: number; lastX: number; lastZ: number; chase: boolean; goalX: number; goalZ: number; hasGoal: boolean
  strafe: number; strafeT: number; detour: number; walk: number; flash: number; quiet: number
}
/** `head` bullets count for more when they hit. */
export type Bullet = { x: number; z: number; vx: number; vz: number; left: number; dmg: number; from: number; y: number; vy: number; head: boolean }
/** `item`, `gear` and `level` say what it is for those two kinds. `y` is the floor it lies on. */
export type Pickup = { id: number; kind: 'med' | 'gun' | 'ammo' | 'item' | 'gear'; gun: GunId; ammo: number; x: number; z: number; hold: number; y?: number; item?: ItemId; gear?: GearId; level?: number }
export type DoorState = { open: number; /** Which way it swings: 1 or -1. */ dir: number; wait: number; /** Propped open by hand. */ held: boolean }
export type Bag = { items: Record<ItemId, number>; ammo: Partial<Record<GunId, number>>; pack: number }
/** `ammo` is every round for the gun, and `clip` is how many of those are loaded. */
export type Held = { gun: GunId; ammo: number; clip: number }
export type Royale = {
  /** Height of the feet above the ground, and how fast they rise. */
  y: number; vy: number
  /** In the air, from a jump or a fall. `floor` is the height of what is under you. */
  air: boolean; floor: number
  /** Up and down, from LOOK_DOWN to LOOK_UP. */
  pitch: number
  /** Climbing through a window: from where, to where, and how long it has gone on. */
  climb: { t: number; x0: number; z0: number; x1: number; z1: number; y: number } | null
  doors: DoorState[]; chests: boolean[]
  bag: Bag; vest: Worn | null; helmet: Worn | null
  /** What you are using right now, and the seconds left. */
  using: { item: ItemId; left: number } | null
  /** Seconds of slow healing left. */
  boost: number
  /** What the keys would do here, for the label on screen. */
  prompt: 'chest' | 'window' | 'prop' | 'unprop' | null
  /** The pickup that did not fit, so it is said only once. */
  noRoom: number
  /** The game is aiming for the player, so up and down do not matter. */
  loose: boolean
  stance: Stance; breath: number; winded: boolean; sprinting: boolean; aiming: boolean
  clip: number
  /** Seconds until the reload is done, or 0. */
  reload: number
  /** The gun on your back while you hold the pistol. */
  stowed: Held | null
  /** Rounds in the pistol while it is put away. */
  pistolClip: number
  phase: 'map' | 'drop' | 'play' | 'over'; t: number; dropT: number; x: number; z: number; yaw: number; vx: number; vz: number; hp: number; lives: number; grace: number; landed: number; cool: number; walk: number
  rivals: Rival[]; kills: number; won: boolean; total: number; gun: GunId; ammo: number; pickups: Pickup[]; nextPickup: number; bullets: Bullet[]
  /** A gun you are standing on and could swap to with the pick-up key. */
  hint: GunId | null
  /** The nearest thing to pick up within LABEL_RANGE, for its label. */
  label: Pickup | null
  /** The rival in the crosshair, or NOBODY. */
  aim: number
  track: { id: number; b: number } | null
  zone: Zone; inStorm: boolean; quiet: number; hidden: boolean
}
export type Input = { mx: number; mz: number; turn: number; fire: boolean; assist: boolean; auto: boolean; pick?: boolean
  /** Looking up, in radians. */
  pitch?: number
  /** Once: open a chest or prop a door, use something from the bag, or put one down. */
  use?: boolean; heal?: ItemId; drop?: ItemId
  /** Held down. */
  sprint?: boolean; aim?: boolean
  /** True for the one step in which the key went down. `stance` asks for that stance, or to stand up when already in it. */
  jump?: boolean; reload?: boolean; stance?: 'crouch' | 'prone'
  /** 1 is the gun you found, 2 is the pistol. */
  slot?: 1 | 2 }
export type Ev =
  | { kind: 'shot'; by: 'player' | 'rival'; gun: GunId; x: number; z: number }
  | { kind: 'hit'; id: number; head: boolean }
  | { kind: 'ko'; id: number; name: string; by: 'player' | 'rival' | 'storm'; killer: string; x: number; z: number }
  | { kind: 'hurt'; bearing: number }
  | { kind: 'life'; lives: number }
  | { kind: 'landed' }
  | { kind: 'heal'; hp: number }
  | { kind: 'gun'; name: string }
  | { kind: 'empty' }
  | { kind: 'impact'; x: number; y: number; z: number } | { kind: 'climb' } | { kind: 'door'; open: boolean; x: number; z: number } | { kind: 'chest' }
  | { kind: 'got'; name: string } | { kind: 'full' } | { kind: 'using'; item: ItemId } | { kind: 'used'; item: ItemId } | { kind: 'stopped' } | { kind: 'cannot'; why: string } | { kind: 'broke'; gear: GearId } | { kind: 'fall'; hurt: number }
  | { kind: 'reload' } | { kind: 'loaded' } | { kind: 'switch'; name: string } | { kind: 'jump' } | { kind: 'thud' } | { kind: 'winded' }
  | { kind: 'storm'; mode: Zone['mode']; stage: number }
  | { kind: 'over'; won: boolean }

const newZone = (): Zone => ({ stage: 0, mode: 'wait', t: STORM_WAITS[0], x: 0, z: 0, r: STORM_START, fx: 0, fz: 0, fr: STORM_START, tx: 0, tz: 0, tr: STORM_RADII[0] })

const newBag = (): Bag => ({ items: { bandage: 0, aid: 0, kit: 0, drink: 0, pills: 0 }, ammo: {}, pack: 0 })
/** How many places are taken in the bag, and how many there are. */
export const bagUsed = (b: Bag) => ITEM_LIST.reduce((n, i) => n + i.weight * b.items[i.id], 0) + Math.ceil(Object.values(b.ammo).reduce((n, a) => n + a, 0) / ROUNDS_PER_PLACE)
export const bagRoom = (b: Bag) => ROOM[b.pack]

export const newRoyale = (rivals = RIVALS): Royale => ({
  phase: 'map', t: 0, dropT: 0, x: 0, z: 0, yaw: 0, vx: 0, vz: 0, hp: 100, lives: LIVES, grace: 0, landed: 0, cool: 0, walk: 0, kills: 0, won: false, total: rivals + 1,
  y: 0, vy: 0, air: false, floor: 0, pitch: 0, climb: null, doors: [], chests: [], bag: newBag(), vest: null, helmet: null, using: null, boost: 0, prompt: null, noRoom: -1, loose: false, stance: 'stand', breath: 1, winded: false, sprinting: false, aiming: false, clip: HANDLING.pistol.clip, reload: 0, stowed: null, pistolClip: HANDLING.pistol.clip,
  gun: 'pistol', ammo: Infinity, pickups: [], nextPickup: 0, bullets: [], hint: null, label: null, aim: NOBODY, track: null, zone: newZone(), inStorm: false, quiet: 99, hidden: false,
  rivals: Array.from({ length: rivals }, (_, i) => ({
    y: 0, lastY: 0, goalY: 0, wayX: 0, wayZ: 0, wayT: 0, id: i, name: NAMES[i % NAMES.length], x: 0, z: 0, yaw: 0, vx: 0, vz: 0, hp: 100, alive: true, gun: 'pistol' as GunId, ammo: Infinity,
    cool: 0.6, think: 0, target: NOBODY, seen: 0, lastX: 0, lastZ: 0, chase: false, goalX: 0, goalZ: 0, hasGoal: false, strafe: 1, strafeT: 1, detour: 0, walk: 0, flash: 0, quiet: 99,
  })),
})

const wrap = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a }
/** Yaw 0 faces north (toward -z), and turning left raises it. */
export const bearing = (dx: number, dz: number) => Math.atan2(-dx, -dz)
export const aliveRivals = (s: Royale) => s.rivals.filter((r) => r.alive)
export const place = (s: Royale) => 1 + aliveRivals(s).length
export const points = (s: Royale) => s.kills * 100 + (s.won ? 500 + s.lives * 100 : 0)
export const outsideZone = (z: Zone, x: number, y: number) => Math.hypot(x - z.x, y - z.z) > z.r
export const stormDamage = (z: Zone) => STORM_DAMAGE[Math.min(STORM_DAMAGE.length - 1, z.stage)]
export const rivalHidden = (w: World, r: Rival) => r.quiet > BUSH_QUIET && inBush(w, r.x, r.z)

function addPickup(s: Royale, kind: Pickup['kind'], x: number, z: number, gun: GunId = 'pistol', ammo = 0, hold = 0, more: Pick<Pickup, 'y' | 'item' | 'gear' | 'level'> = {}) {
  s.pickups.push({ id: s.nextPickup++, kind, gun, ammo, x, z, hold, ...more })
  if (s.pickups.length > MAX_PICKUPS) s.pickups.shift()
}

/**
 * Where the next safe circle goes: inside the current one, on a spot where people can stand, and for the
 * last circles somewhere open, so they never close around a house or a lake.
 */
export function pickCircle(w: World, cx: number, cz: number, nr: number, maxShift: number, rand: () => number): [number, number] {
  let best: [number, number] = [cx, cz], bestBad = Infinity
  for (let k = 0; k < 120; k++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * Math.max(0, maxShift), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d
    if (!insideIsland(x, z, Math.min(nr, 400) + 40) || !isFree(x, z, 30, w)) continue
    let bad = 0
    if (nr <= 330) {
      const reach = nr <= 170 ? nr : nr * 0.4
      for (const b of w.boxes) if (Math.hypot(Math.max(Math.abs(x - b.x) - b.hw, 0), Math.max(Math.abs(z - b.z) - b.hd, 0)) < reach) bad++
      for (const l of w.lakes) if (Math.hypot(x - l.x, z - l.z) < l.r + reach) bad += 3
    }
    if (bad < bestBad) { bestBad = bad; best = [x, z]; if (bad === 0) break }
  }
  return best
}

/** Puts something found on the floor. Rounds are for a gun you could find, never the pistol. */
function layDown(s: Royale, f: Found, x: number, z: number, y: number, rand: () => number, hold = 0) {
  if (f.kind === 'item') return addPickup(s, 'item', x, z, 'pistol', 0, hold, { y, item: f.item })
  if (f.kind === 'gear') return addPickup(s, 'gear', x, z, 'pistol', 0, hold, { y, gear: f.gear, level: f.level })
  const finds: GunId[] = ['smg', 'rifle', 'shotgun', 'rifle', 'smg', 'sniper'], gun = finds[Math.min(finds.length - 1, Math.floor(rand() * finds.length))]
  addPickup(s, f.kind, x, z, gun, f.kind === 'gun' ? GUNS[gun].mag : Math.ceil(HANDLING[gun].clip * 0.8), hold, { y })
}

/** Takes a gun in hand. Any reload in progress is lost. */
function hold(s: Royale, h: Held) { s.gun = h.gun; s.ammo = h.ammo; s.clip = h.clip; s.reload = 0 }
const drawPistol = (s: Royale) => hold(s, { gun: 'pistol', ammo: Infinity, clip: s.pistolClip })
const fresh = (gun: GunId, ammo: number): Held => ({ gun, ammo, clip: Math.min(HANDLING[gun].clip, ammo) })

/** 1 takes the gun from your back, 2 the pistol. */
function switchTo(s: Royale, slot: 1 | 2, ev: Ev[]) {
  if (slot === 2 && s.gun !== 'pistol') { s.stowed = { gun: s.gun, ammo: s.ammo, clip: s.clip }; drawPistol(s) }
  else if (slot === 1 && s.gun === 'pistol' && s.stowed) { s.pistolClip = s.clip; hold(s, s.stowed); s.stowed = null }
  else return
  s.cool = Math.max(s.cool, 0.3)
  ev.push({ kind: 'switch', name: GUNS[s.gun].name })
}

function stepReload(s: Royale, dt: number, asked: boolean, ev: Ev[]) {
  const h = HANDLING[s.gun]
  s.clip = Math.min(s.clip, h.clip, s.ammo)
  if (s.reload > 0) {
    s.reload = Math.max(0, s.reload - dt)
    if (s.reload === 0) { s.clip = Math.min(h.clip, s.ammo); ev.push({ kind: 'loaded' }) }
  } else if ((asked || s.clip <= 0) && s.clip < h.clip && s.ammo > s.clip) { s.reload = h.reload; ev.push({ kind: 'reload' }) }
}

/** Jumping, falling, climbing through windows, standing, crouching and lying down. */
function stepBody(s: Royale, w: World, dt: number, input: Input, ev: Ev[]) {
  if (s.climb) {
    const c = s.climb
    c.t += dt
    const k = Math.min(1, c.t / CLIMB)
    s.x = c.x0 + (c.x1 - c.x0) * k; s.z = c.z0 + (c.z1 - c.z0) * k; s.y = c.y + 36 * Math.min(1, Math.sin(k * Math.PI) * 1.7)
    if (k === 1) { s.climb = null; s.y = c.y; s.air = true; s.vy = 0 }
    return
  }
  s.floor = floorAt(w, s.x, s.z, s.y)
  if (!s.air) {
    // Stairs and small steps carry you up and down. Anything deeper is a fall.
    if (s.y - s.floor <= STEP_UP) s.y = s.floor
    else { s.air = true; s.vy = 0 }
  }
  if (input.stance && !s.air) s.stance = s.stance === input.stance ? 'stand' : input.stance
  if (input.jump && !s.air) {
    const ahead = windowAhead(w, s.x, s.z, s.y, s.yaw)
    if (ahead) { s.climb = { t: 0, x0: s.x, z0: s.z, x1: ahead.toX, z1: ahead.toZ, y: s.y }; s.vx = s.vz = 0; s.stance = 'stand'; s.reload = 0; ev.push({ kind: 'climb' }); return }
    // From down low, the jump key stands you up first.
    if (s.stance !== 'stand') s.stance = 'stand'
    else { s.vy = JUMP; s.air = true; ev.push({ kind: 'jump' }) }
  }
  if (!s.air) return
  s.y += s.vy * dt - 0.5 * GRAVITY * dt * dt; s.vy -= GRAVITY * dt
  const top = ceilingAt(w, s.x, s.z, s.floor) - PERSON - 2
  if (s.y > top) { s.y = Math.max(s.floor, top); s.vy = Math.min(0, s.vy) }
  s.floor = floorAt(w, s.x, s.z, s.y)
  if (s.vy > 0 || s.y > s.floor) return
  const hit = -s.vy
  s.y = s.floor; s.vy = 0; s.air = false
  ev.push({ kind: 'thud' })
  if (hit > SAFE_FALL && !safe(s)) { const hurt = (hit - SAFE_FALL) * FALL_HURT; ev.push({ kind: 'fall', hurt }); loseHp(s, hurt, ev) }
}

/** Doors open by themselves for anyone near, away from them, and shut once nobody is. They never stop anyone. */
function stepDoors(s: Royale, w: World, dt: number, ev: Ev[]) {
  const list = w.doors ?? []
  while (s.doors.length < list.length) s.doors.push({ open: 0, dir: 1, wait: 0, held: false })
  list.forEach((d, i) => {
    const st = s.doors[i]
    // Where someone stands, measured across the door. Positive is south or east of it.
    let side = 0
    const near = (x: number, z: number, y: number) => { if (Math.abs(y - d.y) < 40 && Math.hypot(x - d.x, z - d.z) < DOOR_NEAR) side ||= (d.along === 'x' ? z - d.z : x - d.x) || 1 }
    near(s.x, s.z, s.y)
    for (const r of s.rivals) if (r.alive) near(r.x, r.z, r.y)
    if (side !== 0 || st.held) {
      if (st.wait <= 0 && st.open < 0.05) { st.dir = side > 0 ? -1 : 1; ev.push({ kind: 'door', open: true, x: d.x, z: d.z }) }
      st.wait = DOOR_SHUT
    } else if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) ev.push({ kind: 'door', open: false, x: d.x, z: d.z }) }
    st.open = Math.max(0, Math.min(1, st.open + (st.wait > 0 ? dt * 6 : -dt * 3.5)))
  })
}

/** What the use key and the jump key would do here, and doing it. */
function stepUse(s: Royale, w: World, input: Input, rand: () => number, ev: Ev[]) {
  const chest = (w.chests ?? []).findIndex((c, i) => !s.chests[i] && Math.abs(c.y - s.y) < 20 && Math.hypot(c.x - s.x, c.z - s.z) < REACH)
  const door = (w.doors ?? []).findIndex((d) => Math.abs(d.y - s.y) < 20 && Math.hypot(d.x - s.x, d.z - s.z) < REACH)
  const ahead = s.air || s.climb ? null : windowAhead(w, s.x, s.z, s.y, s.yaw)
  s.prompt = chest >= 0 ? 'chest' : ahead ? 'window' : door >= 0 && s.doors[door] ? (s.doors[door].held ? 'unprop' : 'prop') : null
  if (!input.use) return
  if (chest >= 0) {
    const c = w.chests![chest]
    s.chests[chest] = true; ev.push({ kind: 'chest' })
    // Three things land around whoever opened it, where they can be reached.
    for (const a of [-0.9, 0, 0.9]) {
      const dir = bearing(s.x - c.x, s.z - c.z) + a, [x, z] = collide(c.x - Math.sin(dir) * 40, c.z - Math.cos(dir) * 40, BODY, w, c.y)
      layDown(s, findLoot(rand, true), x, z, c.y, rand, 0.5)
    }
  } else if (door >= 0) s.doors[door].held = !s.doors[door].held
}

/** Using things from the bag. It takes a while, slows you down, and stops when you shoot, run or jump. */
function stepBag(s: Royale, dt: number, input: Input, ev: Ev[]) {
  if (input.drop && s.bag.items[input.drop] > 0) {
    s.bag.items[input.drop]--; if (s.using?.item === input.drop && s.bag.items[input.drop] === 0) s.using = null
    addPickup(s, 'item', s.x - Math.sin(s.yaw) * 20, s.z - Math.cos(s.yaw) * 20, 'pistol', 0, LEFT, { y: s.floor, item: input.drop })
  }
  if (input.heal && s.using?.item !== input.heal) {
    const it = ITEMS[input.heal]
    const why = s.bag.items[it.id] <= 0 ? `No ${it.name.toLowerCase()} in your bag` : s.climb || s.air ? 'Not while you are in the air' : it.heal > 0 && s.hp >= it.upTo ? `${it.name} only helps below ${it.upTo}%` : it.boost > 0 && s.boost > BOOST_MAX - 5 ? 'You have enough energy' : ''
    if (why) ev.push({ kind: 'cannot', why })
    else { s.using = { item: it.id, left: it.time }; s.reload = 0; ev.push({ kind: 'using', item: it.id }) }
  } else if (s.using) {
    if (input.fire || input.assist || s.sprinting || s.air || s.climb || input.reload || input.slot) { s.using = null; ev.push({ kind: 'stopped' }) }
    else if ((s.using.left -= dt) <= 0) {
      const it = ITEMS[s.using.item]
      s.using = null; s.bag.items[it.id]--
      if (it.heal > 0) s.hp = Math.max(s.hp, Math.min(it.upTo, s.hp + it.heal))
      s.boost = Math.min(BOOST_MAX, s.boost + it.boost)
      ev.push({ kind: 'used', item: it.id })
    }
  }
  if (s.boost > 0) { s.boost = Math.max(0, s.boost - dt); if (!s.inStorm) s.hp = Math.min(100, s.hp + BOOST_HEAL * dt) }
}

/** Picks where to land, lays out the loot, spreads the rivals over the places and decides the first circle. */
export function startDrop(s: Royale, w: World, x: number, z: number, rand: () => number) {
  ;[s.x, s.z] = freeSpot(x, z, w)
  s.phase = 'drop'; s.dropT = 0; s.yaw = bearing(-s.x, -s.z)
  s.pickups = []; s.bullets = []; hold(s, { gun: 'pistol', ammo: Infinity, clip: HANDLING.pistol.clip }); s.stowed = null; s.pistolClip = HANDLING.pistol.clip
  s.y = s.vy = s.floor = s.pitch = 0; s.air = false; s.climb = null; s.stance = 'stand'; s.doors = []; s.chests = []; s.bag = newBag(); s.vest = s.helmet = null; s.using = null; s.boost = 0
  // One thing by every house, just south of it, and one in the middle of every place. They take turns.
  const spots = [...w.boxes.filter((b) => b.kind === 'house').map((b) => freeSpot(b.x, b.z + b.hd + 30, w)), ...PLACES.map((p) => freeSpot(p.x, p.z, w))]
  spots.forEach(([lx, lz], i) => {
    const k = CYCLE[i % CYCLE.length]
    if (k === 'med') addPickup(s, 'med', lx, lz); else addPickup(s, 'gun', lx, lz, k, GUNS[k].mag)
  })
  const order = PLACES.map((p) => ({ p, d: Math.hypot(p.x - s.x, p.z - s.z), k: rand() })).filter((o) => o.d > 520).sort((a, b) => a.k - b.k)
  s.rivals.forEach((r, i) => {
    const at = order[i % Math.max(1, order.length)]?.p ?? PLACES[i % PLACES.length]
    for (let tries = 0; tries < 12; tries++) {
      ;[r.x, r.z] = freeSpot(at.x + (rand() * 2 - 1) * at.r * 0.7, at.z + (rand() * 2 - 1) * at.r * 0.7, w)
      if (Math.hypot(r.x - s.x, r.z - s.z) > 450) break
    }
    r.y = r.goalY = 0; r.yaw = rand() * Math.PI * 2; r.gun = randomGun(rand); r.ammo = GUNS[r.gun].mag; r.think = rand() * 0.3
  })
  s.zone = newZone()
  ;[s.zone.tx, s.zone.tz] = pickCircle(w, 0, 0, STORM_RADII[0], 300, rand)
  // Inside the houses, something lies in every room.
  for (const b of w.boxes) for (const l of b.home?.loot ?? []) layDown(s, findLoot(rand), l.x, l.z, l.y, rand)
}

function stepZone(s: Royale, w: World, dt: number, rand: () => number, ev: Ev[]) {
  const Z = s.zone
  if (Z.mode === 'done') return
  Z.t -= dt
  if (Z.mode === 'wait') {
    if (Z.t > 0) return
    Z.mode = 'move'; Z.t = STORM_SHRINK[Z.stage]; Z.fx = Z.x; Z.fz = Z.z; Z.fr = Z.r
    ev.push({ kind: 'storm', mode: 'move', stage: Z.stage })
    return
  }
  const k = 1 - Math.max(0, Z.t) / STORM_SHRINK[Z.stage]
  Z.x = Z.fx + (Z.tx - Z.fx) * k; Z.z = Z.fz + (Z.tz - Z.fz) * k; Z.r = Z.fr + (Z.tr - Z.fr) * k
  if (Z.t > 0) return
  Z.x = Z.tx; Z.z = Z.tz; Z.r = Z.tr; Z.stage++
  if (Z.stage >= STORM_RADII.length) Z.mode = 'done'
  else {
    Z.mode = 'wait'; Z.t = STORM_WAITS[Z.stage]; Z.tr = STORM_RADII[Z.stage]
    ;[Z.tx, Z.tz] = pickCircle(w, Z.x, Z.z, Z.tr, Z.r - Z.tr, rand)
  }
  ev.push({ kind: 'storm', mode: Z.mode, stage: Z.stage })
}

/** Where the player's shots and looks start, above the ground. */
const gunY = (s: Royale) => s.y + STANCES[s.stance].eyes - 15
/** How high the crosshair is on something this far away. */
const sightY = (s: Royale, far: number) => s.y + STANCES[s.stance].eyes + Math.tan(s.pitch) * far
/** Whether the player has a clear line to a rival. */
const inSight = (s: Royale, w: World, r: Rival) => clearShot(s.x, s.z, r.x, r.z, w, gunY(s), r.y + CHEST, s.doors)

/**
 * The rival in the crosshair: within AIM_NEAR of the line, in sight, in reach and not hiding. The nearest one wins.
 * With `anyHeight` up and down do not matter, for when the game aims for you.
 */
function aimTarget(s: Royale, w: World, yaw: number, reach: number, anyHeight: boolean) {
  let best: Rival | null = null, bestAlong = Infinity
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw)
  for (const r of s.rivals) {
    if (!r.alive) continue
    const dx = r.x - s.x, dz = r.z - s.z, along = dx * fx + dz * fz
    if (along <= 0 || along > reach || along >= bestAlong) continue
    if (Math.abs(dx * fz - dz * fx) > AIM_NEAR || rivalHidden(w, r)) continue
    const high = sightY(s, along) - r.y
    if ((!anyHeight && (high < -25 || high > PERSON + 30)) || !inSight(s, w, r)) continue
    best = r; bestAlong = along
  }
  return best
}

function knockOut(s: Royale, r: Rival, by: 'player' | 'rival' | 'storm', killer: string, ev: Ev[]) {
  r.alive = false; r.target = NOBODY
  if (by === 'player') s.kills++
  // Every knock-out leaves a medkit, and the gun they were carrying with the rounds that are left.
  addPickup(s, 'med', r.x + 18, r.z + 6, 'pistol', 0, 0, { y: r.y })
  if (r.gun !== 'pistol' && r.ammo > 0) addPickup(s, 'gun', r.x - 18, r.z - 6, r.gun, r.ammo, 0, { y: r.y })
  ev.push({ kind: 'ko', id: r.id, name: r.name, by, killer, x: r.x, z: r.z })
}

/** Takes life away. At zero a life goes, and with the last life the game ends. */
function loseHp(s: Royale, amount: number, ev: Ev[]) {
  s.hp -= amount
  if (s.hp > 0) return
  s.lives--
  if (s.lives > 0) { s.hp = 100; s.grace = LIFE_GRACE; s.using = null; ev.push({ kind: 'life', lives: s.lives }) }
  else { s.hp = 0; s.phase = 'over'; s.won = false; ev.push({ kind: 'over', won: false }) }
}

/** Something you put down waits like this until you walk away from it, so you do not pick it straight up again. */
const LEFT = Infinity

/** What a hit leaves after the vest, or the helmet for the head. Worn things wear out. */
function afterGear(s: Royale, dmg: number, head: boolean, ev: Ev[]) {
  const worn = head ? s.helmet : s.vest
  if (!worn) return dmg
  const take = Math.min(worn.hp, dmg * (head ? HELMET : VEST)[worn.level].cut)
  worn.hp -= take
  if (worn.hp <= 0.01) { if (head) s.helmet = null; else s.vest = null; ev.push({ kind: 'broke', gear: head ? 'helmet' : 'vest' }) }
  return dmg - take
}

const safe = (s: Royale) => s.grace > 0 || s.landed < SAFE_AFTER_LAND

function shoot(s: Royale, x: number, z: number, dir: number, gun: Gun, speed: number, from: number, exact: boolean, rand: () => number, y: number, slope: number, head: boolean, wide = 1) {
  for (let i = 0; i < gun.pellets; i++) {
    const a = dir + (gun.pellets > 1 || !exact ? (rand() * 2 - 1) * gun.cone * wide : 0)
    const up = slope + (gun.pellets > 1 ? (rand() * 2 - 1) * gun.cone * wide * 0.5 : 0)
    s.bullets.push({ x, z, vx: -Math.sin(a) * speed, vz: -Math.cos(a) * speed, left: gun.reach, dmg: gun.damage, from, y, vy: up * speed, head })
  }
}

function firePlayer(s: Royale, w: World, rand: () => number, ev: Ev[]) {
  const gun = GUNS[s.gun], speed = gun.speed * PLAYER_SHOT_SPEED
  s.cool = gun.every; s.quiet = 0
  // Aimed at someone: the shot goes to where they will be when it arrives.
  const t = aimTarget(s, w, s.yaw, gun.reach, s.loose), from = gunY(s)
  let dir = s.yaw, slope = Math.tan(s.pitch), head = false
  if (t) {
    // At the height of the crosshair: the head when it is up there, or else the chest.
    const far = Math.max(1, Math.hypot(t.x - s.x, t.z - s.z)), high = sightY(s, far) - t.y
    head = !s.loose && high > HEAD_FROM && high < HEAD_TO
    slope = (t.y + (head ? 66 : CHEST) - from) / far
  }
  if (t) { const time = Math.hypot(t.x - s.x, t.z - s.z) / speed; dir = bearing(t.x + t.vx * time - s.x, t.z + t.vz * time - s.z) }
  // Aiming and staying low keep shots together. In the air they go wide.
  const steady = (s.aiming ? 0.4 : 1) * STANCES[s.stance].cone
  shoot(s, s.x, s.z, dir, gun, speed, PLAYER, !!t, rand, from, slope, head, steady * (s.air ? 2.5 : 1))
  // Recoil pushes the gun a little up and to one side.
  s.yaw += (rand() * 2 - 1) * HANDLING[s.gun].kick * steady
  s.pitch = Math.min(LOOK_UP, s.pitch + HANDLING[s.gun].kick * steady * 0.3)
  ev.push({ kind: 'shot', by: 'player', gun: gun.id, x: s.x, z: s.z })
  s.clip--
  if (s.gun !== 'pistol' && --s.ammo <= 0) { drawPistol(s); ev.push({ kind: 'empty' }) }
}

/** Where a line first touches a circle, as a distance along it, or Infinity. */
function touch(x0: number, z0: number, ux: number, uz: number, len: number, cx: number, cz: number, r: number) {
  const fx = cx - x0, fz = cz - z0, along = fx * ux + fz * uz
  if (along < -r || along > len + r) return Infinity
  const perp2 = fx * fx + fz * fz - along * along
  if (perp2 > r * r) return Infinity
  const t = along - Math.sqrt(r * r - perp2)
  return t <= len ? Math.max(0, t) : Infinity
}

/** Bullets are real things that fly. Houses, walls, trees and rocks stop them, and so do people. */
function stepBullets(s: Royale, w: World, dt: number, ev: Ev[]) {
  const keep: Bullet[] = []
  for (const b of s.bullets) {
    const sp = Math.hypot(b.vx, b.vz), ux = b.vx / sp, uz = b.vz / sp, len = Math.min(b.left, sp * dt)
    const rise = b.vy / sp
    let best = firstHit(b.x, b.z, b.x + ux * len, b.z + uz * len, w, b.y, b.y + rise * len, s.doors), who: Rival | 'player' | null = null
    if (best > len) best = Infinity
    // The ground.
    if (rise < 0 && b.y + rise * len < 0) best = Math.min(best, b.y / -rise)
    /** Whether it passes someone at the height of their body. */
    const level = (t: number, feet: number, tall: number) => { const y = b.y + rise * t; return y > feet - 2 && y < feet + tall + 2 }
    if (b.from !== PLAYER && s.phase === 'play') { const t = touch(b.x, b.z, ux, uz, len, s.x, s.z, BODY * STANCES[s.stance].body); if (t < best && level(t, s.y, STANCES[s.stance].tall)) { best = t; who = 'player' } }
    for (const r of s.rivals) {
      if (!r.alive || r.id === b.from) continue
      const t = touch(b.x, b.z, ux, uz, len, r.x, r.z, BODY)
      if (t < best && level(t, r.y, PERSON)) { best = t; who = r }
    }
    if (best === Infinity) { b.x += ux * len; b.z += uz * len; b.y += rise * len; b.left -= len; if (b.left > 0) keep.push(b); continue }
    if (!who) { ev.push({ kind: 'impact', x: b.x + ux * best, y: Math.max(1, b.y + rise * best), z: b.z + uz * best }); continue }
    const shooter = b.from >= 0 ? s.rivals[b.from] : null
    if (who === 'player') {
      if (safe(s) || !shooter) continue
      ev.push({ kind: 'hurt', bearing: wrap(bearing(shooter.x - s.x, shooter.z - s.z) - s.yaw) })
      loseHp(s, afterGear(s, b.dmg * RIVAL_ON_PLAYER * (b.head ? HEAD : 1), b.head, ev), ev)
      continue
    }
    if (!who.alive) continue
    who.hp -= shooter ? b.dmg * RIVAL_ON_RIVAL : b.dmg * (b.head ? HEAD : 1)
    // Whoever is shot goes to where the shot came from.
    const fromX = shooter ? shooter.x : s.x, fromZ = shooter ? shooter.z : s.z
    if (who.target === NOBODY) { who.goalX = fromX; who.goalZ = fromZ; who.goalY = shooter ? shooter.y : s.y; who.hasGoal = true; who.chase = true }
    if (!shooter) ev.push({ kind: 'hit', id: who.id, head: b.head })
    if (who.hp <= 0) knockOut(s, who, shooter ? 'rival' : 'player', shooter ? shooter.name : 'you', ev)
  }
  s.bullets = keep
}

/** Medkits are picked up by walking over them. Guns too when you hold the pistol or the same gun; otherwise the pick-up key swaps. */
function collect(s: Royale, w: World, input: Input, dt: number, ev: Ev[]) {
  s.hint = null; s.label = null
  let near = LABEL_RANGE
  for (const p of [...s.pickups]) {
    p.hold = Math.max(0, p.hold - dt)
    if (p.hold === LEFT && Math.hypot(p.x - s.x, p.z - s.z) > PICKUP_RANGE * 1.4) p.hold = 0
    if (Math.abs((p.y ?? 0) - s.y) > 40) continue
    const d = Math.hypot(p.x - s.x, p.z - s.z)
    if (d > LABEL_RANGE || houseAt(w, p.x, p.z) !== houseAt(w, s.x, s.z)) continue
    if (d < near) { near = d; s.label = p }
    if (p.hold > 0 || d > PICKUP_RANGE) continue
    const take = () => { s.pickups = s.pickups.filter((q) => q !== p); if (s.label === p) s.label = null }
    if (p.kind === 'med') {
      if (s.hp > MEDKIT_FULL) continue
      s.hp = Math.min(100, s.hp + MEDKIT_HEAL); take(); ev.push({ kind: 'heal', hp: s.hp })
    } else if (p.kind === 'item') {
      const it = ITEMS[p.item!]
      if (bagUsed(s.bag) + it.weight > bagRoom(s.bag)) { if (s.noRoom !== p.id) { s.noRoom = p.id; ev.push({ kind: 'full' }) } continue }
      s.bag.items[it.id]++; take(); ev.push({ kind: 'got', name: it.name })
    } else if (p.kind === 'gear') {
      const level = p.level ?? 1
      if (p.gear === 'pack') { if (level <= s.bag.pack) continue; s.bag.pack = level }
      else {
        // Better than what you wear: a higher level, or the same one less worn.
        const old = p.gear === 'vest' ? s.vest : s.helmet, full = (p.gear === 'vest' ? VEST : HELMET)[level].hp
        if (old && (old.level > level || (old.level === level && old.hp >= full - 1))) continue
        if (p.gear === 'vest') s.vest = { level, hp: full }; else s.helmet = { level, hp: full }
      }
      take(); ev.push({ kind: 'got', name: gearName(p.gear!, level) })
    } else if (p.kind === 'ammo') {
      // Rounds go to the gun they fit, or wait in the bag until you find it.
      if (s.gun === p.gun) s.ammo += p.ammo
      else if (s.stowed?.gun === p.gun) s.stowed.ammo += p.ammo
      else {
        const spare = { ...s.bag, ammo: { ...s.bag.ammo, [p.gun]: (s.bag.ammo[p.gun] ?? 0) + p.ammo } }
        if (bagUsed(spare) > bagRoom(s.bag)) { if (s.noRoom !== p.id) { s.noRoom = p.id; ev.push({ kind: 'full' }) } continue }
        s.bag = spare
      }
      take(); ev.push({ kind: 'got', name: `${GUNS[p.gun].name} rounds ×${p.ammo}` })
    } else if (s.gun === p.gun) {
      s.ammo += p.ammo; take(); ev.push({ kind: 'gun', name: GUNS[p.gun].name })
    } else if (s.stowed?.gun === p.gun) {
      s.stowed.ammo += p.ammo; take(); ev.push({ kind: 'gun', name: GUNS[p.gun].name })
    } else if ((s.gun === 'pistol' && !s.stowed) || input.pick) {
      const old = s.gun === 'pistol' ? s.stowed : { gun: s.gun, ammo: s.ammo }
      if (old) addPickup(s, 'gun', s.x + 28, s.z + 8, old.gun, old.ammo, 1.2, { y: s.floor })
      if (s.gun === 'pistol') s.pistolClip = s.clip
      s.stowed = null; take(); hold(s, fresh(p.gun, p.ammo + (s.bag.ammo[p.gun] ?? 0))); delete s.bag.ammo[p.gun]; ev.push({ kind: 'gun', name: GUNS[p.gun].name })
    } else s.hint = p.gun
  }
}

/** What a rival does next. They think again every 0.18 to 0.3 seconds. */
function think(s: Royale, w: World, r: Rival, hunters: number, rand: () => number) {
  r.think = 0.18 + rand() * 0.12
  const Z = s.zone
  // Who they can see: the player from 520, or 95 if the player hides in a bush; each other from 230. Never more than two after the player.
  let best = NOBODY, bd = Infinity
  const dp = Math.hypot(s.x - r.x, s.z - r.z)
  if (s.phase === 'play' && (r.target === PLAYER || hunters < MAX_HUNTERS) && dp < (s.hidden ? BUSH_SEEN : SEE_PLAYER * STANCES[s.stance].seen) && clearShot(r.x, r.z, s.x, s.z, w, r.y + 60, s.y + STANCES[s.stance].eyes - 5, s.doors)) { best = PLAYER; bd = dp }
  for (const o of s.rivals) {
    if (o === r || !o.alive) continue
    const d = Math.hypot(o.x - r.x, o.z - r.z)
    if (d < bd && d < (rivalHidden(w, o) ? BUSH_SEEN : SEE_RIVAL) && clearShot(r.x, r.z, o.x, o.z, w, r.y + 60, o.y + CHEST, s.doors)) { best = o.id; bd = d }
  }
  if (best !== NOBODY) {
    if (best !== r.target) r.seen = 0
    r.target = best
    const t = best === PLAYER ? s : s.rivals[best]
    r.lastX = t.x; r.lastZ = t.z; r.lastY = r.target === PLAYER ? s.floor : t.y
    return
  }
  // Lost sight of them: go to where they were last seen.
  if (r.target !== NOBODY) { r.target = NOBODY; r.seen = 0; r.goalX = r.lastX; r.goalZ = r.lastZ; r.goalY = r.lastY; r.hasGoal = true; r.chase = true; return }
  if (r.chase && r.hasGoal && Math.hypot(r.goalX - r.x, r.goalZ - r.z) + Math.abs(r.goalY - r.y) > 30) return
  r.chase = false

  const homeX = Z.mode === 'done' ? Z.x : Z.tx, homeZ = Z.mode === 'done' ? Z.z : Z.tz, homeR = Z.mode === 'done' ? Z.r : Z.tr
  // The first of these that fits: the next circle if the storm comes soon, something useful nearby, a place in the next circle.
  if ((Z.mode === 'move' || (Z.mode === 'wait' && Z.t < 8) || outsideZone(Z, r.x, r.z)) && Math.hypot(homeX - r.x, homeZ - r.z) > homeR * 0.7) {
    r.goalX = homeX; r.goalZ = homeZ; r.goalY = 0; r.hasGoal = true; return
  }
  let loot: Pickup | null = null, ld = 520
  for (const p of s.pickups) {
    const useful = p.hold <= 0 && (p.kind === 'gun' ? r.gun === 'pistol' : p.kind === 'med' && r.hp < 70)
    // Another floor is a longer walk than it looks.
    const d = Math.hypot(p.x - r.x, p.z - r.z) + Math.abs((p.y ?? 0) - r.y) * 2
    if (useful && d < ld && !outsideZone(Z, p.x, p.z)) { loot = p; ld = d }
  }
  if (loot) { r.goalX = loot.x; r.goalZ = loot.z; r.goalY = loot.y ?? 0; r.hasGoal = true; return }
  if (r.hasGoal && Math.hypot(r.goalX - r.x, r.goalZ - r.z) + Math.abs(r.goalY - r.y) > 40) return
  // Look round a house nearby now and then, if it is inside the next circle.
  const visit = w.boxes.filter((b) => b.home && Math.hypot(b.x - r.x, b.z - r.z) < 420 && Math.hypot(b.x - homeX, b.z - homeZ) < homeR * 0.8 && houseAt(w, r.x, r.z) !== w.boxes.indexOf(b))
  if (visit.length && rand() < 0.35) {
    const spots = visit[Math.floor(rand() * visit.length)].home!.loot, l = spots[Math.floor(rand() * spots.length)]
    r.goalX = l.x; r.goalZ = l.z; r.goalY = l.y; r.hasGoal = true; return
  }
  r.goalY = 0
  const inside = PLACES.filter((p) => Math.hypot(p.x - homeX, p.z - homeZ) < homeR * 0.8)
  if (inside.length && rand() < 0.5) { const p = inside[Math.floor(rand() * inside.length)]; r.goalX = p.x + (rand() * 2 - 1) * p.r * 0.5; r.goalZ = p.z + (rand() * 2 - 1) * p.r * 0.5 }
  else {
    r.goalX = homeX; r.goalZ = homeZ
    for (let k = 0; k < 10; k++) {
      const a = rand() * Math.PI * 2, d = 150 + rand() * 350, gx = r.x + Math.cos(a) * d, gz = r.z + Math.sin(a) * d
      if (insideIsland(gx, gz, 60) && Math.hypot(gx - homeX, gz - homeZ) < homeR * 0.8) { r.goalX = gx; r.goalZ = gz; break }
    }
  }
  r.hasGoal = true
}

/** The next point on a rival's way. They look again five times a second, or when they get there. */
function heading(w: World, r: Rival, gx: number, gz: number, gy: number, dt: number): [number, number] {
  r.wayT -= dt
  if (r.wayT <= 0 || Math.hypot(r.wayX - r.x, r.wayZ - r.z) < 8) { [r.wayX, r.wayZ] = wayTo(w, r.x, r.z, r.y, gx, gz, gy); r.wayT = 0.2 }
  return [r.wayX, r.wayZ]
}

function stepRivals(s: Royale, w: World, dt: number, rand: () => number, ev: Ev[]) {
  const Z = s.zone, hurt = stormDamage(Z)
  let hunters = s.rivals.filter((r) => r.alive && r.target === PLAYER).length
  for (const r of s.rivals) {
    if (!r.alive) continue
    r.cool -= dt; r.flash = Math.max(0, r.flash - dt); r.strafeT -= dt; r.detour = Math.max(0, r.detour - dt); r.quiet += dt; r.think -= dt
    if (r.strafeT <= 0) { r.strafe = rand() < 0.5 ? -1 : 1; r.strafeT = 0.8 + rand() * 1.4 }

    // The storm hurts rivals too.
    if (outsideZone(Z, r.x, r.z)) { r.hp -= hurt * dt; if (r.hp <= 0) { if (r.target === PLAYER) hunters--; knockOut(s, r, 'storm', 'the storm', ev); continue } }

    // Loot they walk over: a gun when they have the pistol or the same gun, a medkit when hurt.
    for (const p of s.pickups) {
      if ((p.kind !== 'med' && p.kind !== 'gun') || p.hold > 0 || Math.abs((p.y ?? 0) - r.y) > 40 || Math.hypot(p.x - r.x, p.z - r.z) > PICKUP_RANGE) continue
      if (p.kind === 'med' ? r.hp > MEDKIT_FULL : r.gun !== 'pistol' && r.gun !== p.gun) continue
      if (p.kind === 'med') r.hp = Math.min(100, r.hp + MEDKIT_HEAL)
      else if (r.gun === p.gun) r.ammo += p.ammo
      else { r.gun = p.gun; r.ammo = p.ammo }
      s.pickups = s.pickups.filter((q) => q !== p)
      break
    }

    if (r.think <= 0) {
      const was = r.target === PLAYER
      think(s, w, r, hunters - (was ? 1 : 0), rand)
      hunters += (r.target === PLAYER ? 1 : 0) - (was ? 1 : 0)
    }
    // Their target may be gone since they last thought.
    const other = r.target >= 0 ? s.rivals[r.target] : null
    if (other && !other.alive) { r.target = NOBODY; r.seen = 0 }
    if (r.target === PLAYER && s.phase !== 'play') r.target = NOBODY

    const gun = GUNS[r.gun]
    let moveX = 0, moveZ = 0, speed = RIVAL_SPEED
    if (r.target !== NOBODY) {
      const t = r.target === PLAYER ? s : s.rivals[r.target]
      const tx = t.x, tz = t.z, td = Math.hypot(tx - r.x, tz - r.z), want = bearing(tx - r.x, tz - r.z)
      r.seen += dt
      r.yaw += Math.max(-6 * dt, Math.min(6 * dt, wrap(want - r.yaw)))
      // Keep the gun's distance, farther when hurt, and step from side to side. Half speed in a fight.
      const keep = gun.keep * (r.hp < 35 ? 1.6 : 1), fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw)
      if (td > keep * 1.15) { moveX = fx; moveZ = fz } else if (td < keep * 0.85) { moveX = -fx; moveZ = -fz }
      moveX += Math.cos(r.yaw) * r.strafe * 0.8; moveZ += -Math.sin(r.yaw) * r.strafe * 0.8
      speed *= 0.5
      if (r.seen >= REACT && r.cool <= 0 && td <= gun.reach && Math.abs(wrap(want - r.yaw)) < 0.3) {
        r.cool = gun.every * (1.35 + rand() * 0.6); r.flash = 1; r.quiet = 0
        // They miss by less the longer they look, and more when they are behind the player.
        const behind = r.target === PLAYER && (-Math.sin(s.yaw)) * (r.x - s.x) + (-Math.cos(s.yaw)) * (r.z - s.z) < 0
        const miss = Math.max(MISS_MIN, MISS_START - MISS_DROP * (r.seen - REACT)) * (behind ? MISS_BEHIND : 1)
        // From the shoulder to the chest, or now and then to the head.
        const head = r.target === PLAYER && rand() < 0.15, tall = r.target === PLAYER ? STANCES[s.stance].tall : PERSON, high = t.y + tall * (head ? 0.9 : 0.6)
        shoot(s, r.x, r.z, want + (rand() * 2 - 1) * miss, gun, gun.speed, r.id, true, rand, r.y + CHEST, (high - r.y - CHEST) / Math.max(1, td), head)
        ev.push({ kind: 'shot', by: 'rival', gun: gun.id, x: r.x, z: r.z })
        if (r.gun !== 'pistol' && --r.ammo <= 0) { r.gun = 'pistol'; r.ammo = Infinity }
      }
    } else if (r.hasGoal) {
      if (Math.hypot(r.goalX - r.x, r.goalZ - r.z) < 12 && Math.abs(r.goalY - r.y) < 30) r.hasGoal = false
      else {
        const [toX, toZ] = heading(w, r, r.goalX, r.goalZ, r.goalY, dt), gd = Math.max(0.01, Math.hypot(toX - r.x, toZ - r.z))
        const want = bearing(toX - r.x, toZ - r.z)
        r.yaw += Math.max(-5 * dt, Math.min(5 * dt, wrap(want - r.yaw)))
        const hx = (toX - r.x) / gd, hz = (toZ - r.z) / gd
        // Stuck on something: walk around it for a moment.
        if (r.detour > 0) { moveX = -hz * r.strafe + hx * 0.35; moveZ = hx * r.strafe + hz * 0.35 } else { moveX = hx; moveZ = hz }
      }
    }
    // Caught outside the circle, they run for it even in a fight.
    if (outsideZone(Z, r.x, r.z)) {
      const [toX, toZ] = heading(w, r, Z.x, Z.z, 0, dt), hx = toX - r.x, hz = toZ - r.z, hd = Math.max(0.01, Math.hypot(hx, hz))
      if (r.detour > 0) { moveX = -hz / hd * r.strafe + hx / hd * 0.35; moveZ = hx / hd * r.strafe + hz / hd * 0.35 } else { moveX = hx / hd; moveZ = hz / hd }
      speed = RIVAL_SPEED
    }

    const len = Math.hypot(moveX, moveZ), ox = r.x, oz = r.z
    if (len > 0.01) {
      const nx = r.x + (moveX / len) * speed * dt, nz = r.z + (moveZ / len) * speed * dt
      const [cx, cz] = collide(nx, nz, BODY, w, r.y)
      if (Math.hypot(cx - r.x, cz - r.z) < speed * dt * 0.3) { r.strafe = -r.strafe; r.strafeT = 1; r.detour = 0.9 }
      r.walk += Math.hypot(cx - r.x, cz - r.z); r.x = cx; r.z = cz
    }
    const ground = floorAt(w, r.x, r.z, r.y)
    r.y = r.y - ground <= STEP_UP ? ground : Math.max(ground, r.y - 380 * dt)
    r.vx = dt > 0 ? (r.x - ox) / dt : 0; r.vz = dt > 0 ? (r.z - oz) / dt : 0
  }
}

/** Moves the game on. Everything here is rules; nothing draws. Returns what happened, for sound and effects. */
export function step(s: Royale, w: World, dt: number, input: Input, rand: () => number): Ev[] {
  const ev: Ev[] = []
  s.t += dt
  if (s.phase === 'drop') {
    s.dropT += dt
    if (s.dropT >= DROP_TIME) { s.phase = 'play'; s.landed = 0; ev.push({ kind: 'landed' }) }
    return ev
  }
  if (s.phase !== 'play') return ev
  s.landed += dt; s.grace = Math.max(0, s.grace - dt); s.cool -= dt; s.quiet += dt
  for (const r of s.rivals) if (!r.alive) r.flash = 0
  stepZone(s, w, dt, rand, ev)

  s.loose = input.auto || input.assist
  stepDoors(s, w, dt, ev)
  stepBody(s, w, dt, input, ev)
  if (s.phase !== 'play') return ev
  stepBag(s, dt, input, ev)
  if (input.slot && !s.climb) switchTo(s, input.slot, ev)
  if (!s.climb && !s.using) stepReload(s, dt, !!input.reload, ev)
  const busy = !!s.climb || !!s.using
  s.aiming = !!input.aim && s.reload <= 0 && !busy

  // Looking. Near a rival the mouse turns slower and the view follows them, but not during a quick turn.
  const gun = GUNS[s.gun], quick = Math.abs(input.turn) > 0.06
  const near = aimTarget(s, w, s.yaw, gun.reach, s.loose)
  s.pitch = Math.max(LOOK_DOWN, Math.min(LOOK_UP, s.pitch + (input.pitch ?? 0)))
  s.yaw += input.turn * (near && !quick ? LOOK_SLOW : 1)
  if (near && !quick && s.track?.id === near.id) s.yaw += FOLLOW * wrap(bearing(near.x - s.x, near.z - s.z) - s.track.b)

  // Space finds the best rival in sight (near and in front first), turns to them and shoots once they are in the crosshair.
  let assist: Rival | null = null
  const ready = (r: Rival) => r.alive && !rivalHidden(w, r) && Math.hypot(r.x - s.x, r.z - s.z) <= gun.reach && inSight(s, w, r)
  if (input.assist) {
    let score = Infinity
    for (const r of s.rivals) {
      if (!ready(r)) continue
      const v = Math.hypot(r.x - s.x, r.z - s.z) + Math.abs(wrap(bearing(r.x - s.x, r.z - s.z) - s.yaw)) * 160
      if (v < score) { score = v; assist = r }
    }
    if (assist) s.yaw += Math.max(-ASSIST_TURN * dt, Math.min(ASSIST_TURN * dt, wrap(bearing(assist.x - s.x, assist.z - s.z) - s.yaw)))
  } else if (input.auto && Math.abs(input.turn) < 1e-4) {
    // On a phone, while the finger rests, turn the last bit to someone close to the crosshair.
    let off = TOUCH_SNAP, snap: Rival | null = null
    for (const r of s.rivals) { if (!ready(r)) continue; const o = Math.abs(wrap(bearing(r.x - s.x, r.z - s.z) - s.yaw)); if (o < off) { off = o; snap = r } }
    if (snap) s.yaw += Math.max(-ASSIST_TURN * dt, Math.min(ASSIST_TURN * dt, wrap(bearing(snap.x - s.x, snap.z - s.z) - s.yaw)))
  }

  // Walking, with a soft start and stop.
  const fwd = input.mz < 0 ? input.mz * BACK : input.mz, len = Math.hypot(input.mx, fwd)
  const k = len > 1 ? 1 / len : 1
  const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw)
  // Sprinting is only forwards and standing, and stops while you aim or shoot.
  const canSprint = !!input.sprint && fwd > 0.5 && s.stance === 'stand' && !s.aiming && !input.fire && !input.assist && !s.winded && !s.climb
  s.sprinting = canSprint && s.breath > 0
  s.breath = Math.max(0, Math.min(1, s.breath + (s.sprinting ? -dt / BREATH : dt / BREATH_BACK)))
  if (s.sprinting && s.breath <= 0) { s.winded = true; s.sprinting = false; ev.push({ kind: 'winded' }) }
  if (s.winded && s.breath >= BREATH_AGAIN) s.winded = false
  const pace = SPEED * STANCES[s.stance].speed * (s.sprinting ? SPRINT : s.aiming ? AIM_SPEED : 1) * (s.using ? 0.5 : 1) * (s.boost > 0 ? BOOST_SPEED : 1)
  // In the air you keep most of the speed you jumped with.
  const wantX = (fx * fwd + rx * input.mx) * k * pace, wantZ = (fz * fwd + rz * input.mx) * k * pace, soft = Math.min(1, dt * (s.air ? 3 : 14))
  s.vx += (wantX - s.vx) * soft; s.vz += (wantZ - s.vz) * soft
  if (!s.climb && Math.hypot(s.vx, s.vz) > 0.5) {
    // In short steps, so that nobody runs through a thin wall.
    const far = Math.hypot(s.vx, s.vz) * dt, n = houseAt(w, s.x, s.z) < 0 && far < 16 ? 1 : Math.max(1, Math.ceil(far / 8))
    for (let i = 0; i < n; i++) {
      const [cx, cz] = collide(s.x + (s.vx * dt) / n, s.z + (s.vz * dt) / n, BODY, w, s.y)
      s.walk += Math.hypot(cx - s.x, cz - s.z); s.x = cx; s.z = cz
      if (!s.air) { const ground = floorAt(w, s.x, s.z, s.y); if (s.y - ground <= STEP_UP) s.y = s.floor = ground }
    }
  }

  // One press does one thing: a key that just swapped guns does not also work the door.
  const overGun = !!s.hint
  collect(s, w, input, dt, ev)
  stepUse(s, w, overGun ? { ...input, use: false } : input, rand, ev)
  const held = GUNS[s.gun], aimed = aimTarget(s, w, s.yaw, held.reach, s.loose)
  s.aim = aimed ? aimed.id : NOBODY
  // Space with nobody about shoots straight ahead.
  const assistShoot = input.assist && (!assist || !!aimed)
  if ((input.fire || assistShoot || (input.auto && !!aimed)) && !busy && s.cool <= 0 && s.reload <= 0 && s.clip > 0) firePlayer(s, w, rand, ev)

  stepBullets(s, w, dt, ev)
  if (s.phase !== 'play') return ev
  s.hidden = s.quiet > BUSH_QUIET && inBush(w, s.x, s.z)

  // The storm: outside the circle you lose life every second, more as it gets smaller.
  s.inStorm = outsideZone(s.zone, s.x, s.z)
  if (s.inStorm && !safe(s)) loseHp(s, stormDamage(s.zone) * dt, ev)
  if (s.phase !== 'play') return ev

  stepRivals(s, w, dt, rand, ev)
  const t = s.aim >= 0 ? s.rivals[s.aim] : null
  s.track = t && t.alive ? { id: t.id, b: bearing(t.x - s.x, t.z - s.z) } : null
  if (s.phase === 'play' && aliveRivals(s).length === 0) { s.phase = 'over'; s.won = true; ev.push({ kind: 'over', won: true }) }
  return ev
}
