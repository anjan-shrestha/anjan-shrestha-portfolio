import type { Rng } from './puzzles'

/** The sky is 400 wide and 640 tall, whatever size it is drawn at. */
export const W = 400
export const H = 640
export const PLAYER_R = 14
export const MAX_LEVEL = 9
export const Y_MIN = H * 0.42
export const Y_MAX = H - 44

export type Kind = 'rock' | 'drone' | 'heavy' | 'boss'
export type Enemy = { kind: Kind; x: number; y: number; r: number; hp: number; max: number; vx: number; vy: number; t: number; cd: number; x0: number }
export type Bullet = { x: number; y: number; vx: number; vy: number }
export type Pickup = { kind: 'spread' | 'heart'; x: number; y: number }
export type Phase = 'play' | 'clear' | 'won' | 'over'
export type Strike = {
  x: number; y: number; goalX: number; goalY: number; lives: number; score: number; level: number; killed: number; quota: number; total: number
  bullets: Bullet[]; enemies: Enemy[]; shots: Bullet[]; pickups: Pickup[]; time: number; fire: number; wait: number; hurt: number; power: number
  phase: Phase; clear: number; shake: number; bombs: number; flash: number
}
export type Events = { shoot: number; kill: number; hit: number; pick: number; boss: boolean; clear: boolean; won: boolean; over: boolean; bomb: boolean }
/** fire: hold to shoot (left out means always shooting). bomb: true for the frame the bomb button is pressed. */
export type Keys = { left: boolean; right: boolean; up: boolean; down: boolean; fire?: boolean; bomb?: boolean }

export const isBossLevel = (level: number) => level % 3 === 0
/** How many enemies must be shot down to finish a level. Boss levels have just the boss. */
export const quotaFor = (level: number) => (isBossLevel(level) ? 1 : 8 + level * 3)
/** Seconds between new enemies. It shrinks level by level. */
export const gapFor = (level: number) => Math.max(0.35, 1.05 - level * 0.07)
export const bossHp = (level: number) => 28 + level * 8
export const points: Record<Kind, number> = { rock: 10, drone: 25, heavy: 60, boss: 500 }

const boss = (level: number): Enemy => ({ kind: 'boss', x: W / 2, y: -60, r: 44, hp: bossHp(level), max: bossHp(level), vx: 0, vy: 0, t: 0, cd: 1.5, x0: W / 2 })

export function newStrike(level = 1): Strike {
  return {
    x: W / 2, y: Y_MAX - 20, goalX: W / 2, goalY: Y_MAX - 20, lives: 3, score: 0, level, killed: 0, quota: quotaFor(level), total: 0,
    bullets: [], enemies: isBossLevel(level) ? [boss(level)] : [], shots: [], pickups: [], time: 0, fire: 0.2, wait: 0.7, hurt: 0, power: 0,
    phase: 'play', clear: 0, shake: 0, bombs: 2, flash: 0,
  }
}

function spawn(level: number, r: Rng): Enemy {
  const roll = r()
  const x0 = 30 + r() * (W - 60)
  if (level >= 4 && roll < 0.2) return { kind: 'heavy', x: x0, y: -26, r: 24, hp: 5, max: 5, vx: 0, vy: 52 + level * 3, t: 0, cd: 1.2 + r(), x0 }
  if (level >= 2 && roll < 0.55) return { kind: 'drone', x: x0, y: -18, r: 15, hp: 2, max: 2, vx: 0, vy: 72 + level * 6, t: r() * 6, cd: 99, x0 }
  const radius = 13 + r() * 12
  return { kind: 'rock', x: x0, y: -radius, r: radius, hp: radius > 20 ? 2 : 1, max: radius > 20 ? 2 : 1, vx: (r() - 0.5) * 70, vy: 88 + level * 9 + r() * 30, t: r() * 6, cd: 99, x0 }
}

const moveBullet = (b: Bullet, dt: number): Bullet => ({ x: b.x + b.vx * dt, y: b.y + b.vy * dt, vx: b.vx, vy: b.vy })
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function step(s: Strike, dt: number, r: Rng, keys: Keys): { state: Strike; events: Events } {
  const ev: Events = { shoot: 0, kill: 0, hit: 0, pick: 0, boss: false, clear: false, won: false, over: false, bomb: false }
  if (s.phase === 'over' || s.phase === 'won') return { state: s, events: ev }
  dt = Math.min(dt, 0.05)
  const time = s.time + dt

  // The plane glides to where the pointer or the keys are pointing it.
  const goalX = clamp(s.goalX + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 420 * dt, PLAYER_R, W - PLAYER_R)
  const goalY = clamp(s.goalY + ((keys.down ? 1 : 0) - (keys.up ? 1 : 0)) * 360 * dt, Y_MIN, Y_MAX)
  const x = s.x + (goalX - s.x) * (1 - Math.exp(-18 * dt))
  const y = s.y + (goalY - s.y) * (1 - Math.exp(-18 * dt))
  const hurtLeft = Math.max(0, s.hurt - dt), shake = Math.max(0, s.shake - dt), power = Math.max(0, s.power - dt)
  const base = { x, y, goalX, goalY, time, power, shake, flash: Math.max(0, s.flash - dt) }

  if (s.phase === 'clear') {
    const clear = s.clear - dt
    if (clear > 0) return { state: { ...s, ...base, hurt: hurtLeft, clear, bullets: s.bullets.map((b) => moveBullet(b, dt)).filter((b) => b.y > -20) }, events: ev }
    if (s.level >= MAX_LEVEL) {
      ev.won = true
      return { state: { ...s, ...base, phase: 'won', clear: 0, score: s.score + s.lives * 200 }, events: ev }
    }
    const next = newStrike(s.level + 1)
    return { state: { ...next, ...base, lives: s.lives, score: s.score, total: s.total, hurt: 0, power: s.power, bombs: s.bombs }, events: ev }
  }

  // Fire: automatic, so one hand or one thumb is enough.
  let fire = s.fire - dt
  let bullets = s.bullets.map((b) => moveBullet(b, dt)).filter((b) => b.y > -20 && b.x > -20 && b.x < W + 20)
  if (fire <= 0 && (keys.fire ?? true)) {
    if (power > 0) bullets.push({ x: x - 8, y: y - 14, vx: -95, vy: -640 }, { x, y: y - 20, vx: 0, vy: -680 }, { x: x + 8, y: y - 14, vx: 95, vy: -640 })
    else bullets.push({ x, y: y - 20, vx: 0, vy: -680 })
    fire = power > 0 ? 0.17 : 0.22
    ev.shoot = 1
  }

  // Enemies move and, if they can, shoot.
  const shots = s.shots.map((b) => moveBullet(b, dt)).filter((b) => b.y < H + 20 && b.x > -20 && b.x < W + 20)
  let enemies = s.enemies.map((e): Enemy => {
    const t = e.t + dt
    if (e.kind === 'boss') return { ...e, t, y: Math.min(110, e.y + 80 * dt), x: W / 2 + Math.sin(t * (0.8 + s.level * 0.05)) * (W / 2 - e.r - 16), cd: e.cd - dt }
    if (e.kind === 'drone') return { ...e, t, y: e.y + e.vy * dt, x: clamp(e.x0 + Math.sin(t * 2.4) * 64, e.r, W - e.r) }
    const nx = e.x + e.vx * dt
    const bounce = nx < e.r || nx > W - e.r
    return { ...e, t, y: e.y + e.vy * dt, vx: bounce ? -e.vx : e.vx, x: clamp(nx, e.r, W - e.r), cd: e.cd - dt }
  })
  for (const e of enemies) {
    if (e.kind !== 'boss' && e.kind !== 'heavy') continue
    if (e.cd > 0 || e.y < 20 || e.y > H * 0.65) continue
    if (e.kind === 'boss') {
      const v = 190 + s.level * 6
      shots.push({ x: e.x, y: e.y + e.r, vx: -85, vy: v }, { x: e.x, y: e.y + e.r, vx: 0, vy: v }, { x: e.x, y: e.y + e.r, vx: 85, vy: v })
      e.cd = Math.max(0.7, 1.35 - s.level * 0.05)
    } else { shots.push({ x: e.x, y: e.y + e.r, vx: 0, vy: 210 + s.level * 8 }); e.cd = 1.9 }
  }

  // New enemies arrive until the level's quota is met. Boss levels add a few rocks around the boss.
  let wait = s.wait - dt
  if (wait <= 0) {
    const room = enemies.filter((e) => e.kind !== 'boss').length < 5 + s.level
    // Boss levels only add rocks (level 1 spawns nothing else).
    if (room && s.killed < s.quota) enemies.push(spawn(isBossLevel(s.level) ? 1 : s.level, r))
    wait = isBossLevel(s.level) ? 1.7 : gapFor(s.level)
  }

  // The bomb destroys every ordinary enemy on screen, hurts the boss and wipes out enemy fire.
  let bombs = s.bombs, flash = base.flash
  if (keys.bomb && bombs > 0) {
    bombs--; flash = 0.6; ev.bomb = true
    for (const e of enemies) e.hp = e.kind === 'boss' ? e.hp - 12 : 0
    shots.length = 0
  }

  // Bullets against enemies.
  let killed = s.killed, total = s.total, score = s.score
  const pickups = s.pickups.map((p) => ({ ...p, y: p.y + 90 * dt })).filter((p) => p.y < H + 20)
  const live: Bullet[] = []
  for (const b of bullets) {
    const target = enemies.find((e) => e.hp > 0 && (e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + 4) ** 2)
    if (target) target.hp -= 1
    else live.push(b)
  }
  bullets = live
  const survivors: Enemy[] = []
  for (const e of enemies) {
    if (e.hp > 0) { survivors.push(e); continue }
    killed++; total++; ev.kill++; score += points[e.kind]
    if (e.kind === 'boss') ev.boss = true
    const drop = r()
    if (drop < 0.1) pickups.push({ kind: 'spread', x: e.x, y: e.y })
    else if (drop < 0.14) pickups.push({ kind: 'heart', x: e.x, y: e.y })
  }
  enemies = survivors

  // The plane against enemies and enemy fire.
  let lives = s.lives, hurt = hurtLeft, shakeNow = shake
  const hurtPlane = () => { if (hurt > 0) return; lives--; ev.hit++; hurt = 1.4; shakeNow = 0.4 }
  enemies = enemies.filter((e) => {
    if ((e.x - x) ** 2 + (e.y - y) ** 2 >= (e.r + PLAYER_R * 0.7) ** 2) return e.y - e.r < H + 40
    hurtPlane()
    return e.kind === 'boss'
  })
  const incoming = shots.filter((b) => {
    if ((b.x - x) ** 2 + (b.y - y) ** 2 >= (PLAYER_R * 0.7 + 4) ** 2) return true
    hurtPlane()
    return false
  })
  let powerNow = power
  const loose = pickups.filter((p) => {
    if ((p.x - x) ** 2 + (p.y - y) ** 2 >= (PLAYER_R + 12) ** 2) return true
    ev.pick++
    if (p.kind === 'spread') powerNow = 9
    else lives = Math.min(5, lives + 1)
    return false
  })

  let phase: Phase = 'play', clear = 0
  if (lives <= 0) { phase = 'over'; ev.over = true }
  else if (killed >= s.quota) {
    phase = 'clear'; clear = 2.6; ev.clear = true
    if (isBossLevel(s.level)) bombs = Math.min(3, bombs + 1)
    score += 100 * s.level
    enemies = []; incoming.length = 0
  }
  return {
    state: { ...s, ...base, shake: shakeNow, power: powerNow, lives, hurt, score, killed, total, bullets, enemies, shots: incoming, pickups: loose, fire, wait, phase, clear, bombs, flash },
    events: ev,
  }
}

export const finalScore = (s: Strike) => Math.round(s.score)
