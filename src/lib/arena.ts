import type { Rng } from './puzzles'

/** A round arena of radius 60. A safe circle shrinks toward the middle, and everyone outside it takes damage. */
export const ARENA_R = 60
export const BOTS = 20
export const START_ZONE = 56
export const END_ZONE = 7
export const ZONE_SECONDS = 170
export const RANGE = 30
const SPEED_PLAYER = 9, SPEED_BOT = 6.2, BULLET_SPEED = 46, BULLET_LIFE = 0.8

export type Unit = { id: number; x: number; y: number; a: number; hp: number; cd: number; alive: boolean; tx: number; ty: number; wait: number; strafe: number; flash: number; vx: number; vy: number }
export type Bullet = { x: number; y: number; vx: number; vy: number; life: number; owner: number; dmg: number }
export type Kit = { x: number; y: number }
export type Arena = {
  player: Unit; bots: Unit[]; bullets: Bullet[]; kits: Kit[]; time: number; zone: number; kills: number
  over: boolean; won: boolean; placement: number; hurt: number; killer: number; dash: number; dashCd: number
}
export type Events = { shot: boolean; hit: boolean; kill: number; death: boolean; won: boolean; heal: boolean; zone: boolean; dash: boolean }

/** A sprint lasts a third of a second at more than double speed, then needs time to recharge. */
export const DASH_TIME = 0.35
export const DASH_WAIT = 2.5
export const zoneAt = (time: number) => START_ZONE - (START_ZONE - END_ZONE) * Math.min(1, time / ZONE_SECONDS)
export const alive = (s: Arena) => s.bots.filter((b) => b.alive).length + (s.player.alive ? 1 : 0)

const unit = (id: number, x: number, y: number): Unit => ({ id, x, y, a: 0, hp: 100, cd: 1, alive: true, tx: x, ty: y, wait: 0, strafe: 1, flash: 0, vx: 0, vy: 0 })

export function newArena(r: Rng = Math.random): Arena {
  const bots = Array.from({ length: BOTS }, (_, i) => {
    const a = (i / BOTS) * Math.PI * 2 + r() * 0.2, d = 30 + r() * 22
    return unit(i + 1, Math.cos(a) * d, Math.sin(a) * d)
  })
  const kits = Array.from({ length: 8 }, () => { const a = r() * Math.PI * 2, d = 6 + r() * 42; return { x: Math.cos(a) * d, y: Math.sin(a) * d } })
  return { player: unit(0, 0, 0), bots, bullets: [], kits, time: 0, zone: START_ZONE, kills: 0, over: false, won: false, placement: 0, hurt: 0, killer: -1, dash: 0, dashCd: 0 }
}

const dist2 = (a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2

/** The closest living enemy within range, or null. */
export function nearest(u: Unit, others: Unit[], range = RANGE) {
  let best: Unit | null = null, bd = range * range
  for (const o of others) { if (!o.alive || o.id === u.id) continue; const d = dist2(u, o); if (d < bd) { bd = d; best = o } }
  return best
}

function clampArena(u: Unit) {
  const d = Math.hypot(u.x, u.y)
  if (d > ARENA_R - 1) { u.x = (u.x / d) * (ARENA_R - 1); u.y = (u.y / d) * (ARENA_R - 1) }
}

export function step(prev: Arena, dt: number, r: Rng, input: { dx: number; dy: number; fire?: boolean; dash?: boolean }): { state: Arena; events: Events } {
  const ev: Events = { shot: false, hit: false, kill: 0, death: false, won: false, heal: false, zone: false, dash: false }
  if (prev.over) return { state: prev, events: ev }
  dt = Math.min(dt, 0.05)
  const player = { ...prev.player }, bots = prev.bots.map((b) => ({ ...b }))
  const all = [player, ...bots]
  const time = prev.time + dt, zone = zoneAt(time)
  let bullets = prev.bullets.map((b) => ({ ...b, x: b.x + b.vx * dt, y: b.y + b.vy * dt, life: b.life - dt })).filter((b) => b.life > 0)
  let kits = prev.kits
  let kills = prev.kills, hurt = Math.max(0, prev.hurt - dt), killer = prev.killer

  const fire = (u: Unit, target: Unit, spread: number, dmg: number, cd: number, lead: number) => {
    // Aim a little ahead of a moving target; the player is better at it than the bots.
    const t = Math.hypot(target.x - u.x, target.y - u.y) / BULLET_SPEED
    const aim = Math.atan2(target.y + target.vy * t * lead - u.y, target.x + target.vx * t * lead - u.x) + (r() - 0.5) * 2 * spread
    u.a = Math.atan2(target.y - u.y, target.x - u.x)
    bullets.push({ x: u.x + Math.cos(aim) * 0.8, y: u.y + Math.sin(aim) * 0.8, vx: Math.cos(aim) * BULLET_SPEED, vy: Math.sin(aim) * BULLET_SPEED, life: BULLET_LIFE, owner: u.id, dmg })
    u.cd = cd; u.flash = 0.08
    if (u.id === 0) ev.shot = true
  }

  // The player moves with the controls and shoots the closest enemy automatically.
  let dash = Math.max(0, prev.dash - dt), dashCd = Math.max(0, prev.dashCd - dt)
  if (player.alive) {
    let { dx, dy } = input
    if (input.dash && dashCd === 0) { dash = DASH_TIME; dashCd = DASH_WAIT; ev.dash = true }
    // A sprint with no direction goes the way the player is facing.
    if (dash > 0 && Math.hypot(dx, dy) < 0.05) { dx = Math.cos(player.a); dy = Math.sin(player.a) }
    const speed = SPEED_PLAYER * (dash > 0 ? 2.3 : 1)
    const len = Math.hypot(dx, dy)
    if (len > 0.05) { const k = Math.min(1, len) / len; player.vx = dx * k * speed; player.vy = dy * k * speed; player.x += player.vx * dt; player.y += player.vy * dt; player.a = Math.atan2(dy, dx) }
    if (len <= 0.05) { player.vx = 0; player.vy = 0 }
    clampArena(player)
    player.cd -= dt; player.flash = Math.max(0, player.flash - dt)
    const t = nearest(player, bots)
    if (t) { player.a = Math.atan2(t.y - player.y, t.x - player.x); if (player.cd <= 0 && (input.fire ?? true)) fire(player, t, 0.04, 14, 0.27, 1) }
  }

  // Bots head for the safe circle when they are near its edge, fight when they see someone, and wander otherwise.
  for (const b of bots) {
    if (!b.alive) continue
    b.cd -= dt; b.wait -= dt; b.flash = Math.max(0, b.flash - dt)
    const edge = Math.hypot(b.x, b.y) > zone - 4
    const t = nearest(b, all, 26)
    let mx = 0, my = 0
    if (edge) { const d = Math.hypot(b.x, b.y) || 1; mx = -b.x / d; my = -b.y / d }
    else if (t) {
      const d = Math.sqrt(dist2(b, t)), ang = Math.atan2(t.y - b.y, t.x - b.x)
      if (b.wait <= 0) { b.strafe = r() < 0.5 ? -1 : 1; b.wait = 0.8 + r() }
      const close = d > 14 ? 1 : d < 8 ? -1 : 0
      mx = Math.cos(ang) * close + Math.cos(ang + Math.PI / 2) * b.strafe * 0.7
      my = Math.sin(ang) * close + Math.sin(ang + Math.PI / 2) * b.strafe * 0.7
      b.a = ang
      if (b.cd <= 0) fire(b, t, 0.1 + d * 0.004, 10, 0.75 + r() * 0.5, 0.5)
    } else {
      if (b.wait <= 0 || dist2(b, { x: b.tx, y: b.ty }) < 4) {
        const a = r() * Math.PI * 2, d = r() * Math.max(4, zone - 6)
        b.tx = Math.cos(a) * d; b.ty = Math.sin(a) * d; b.wait = 3 + r() * 3
      }
      const d = Math.hypot(b.tx - b.x, b.ty - b.y) || 1
      mx = (b.tx - b.x) / d; my = (b.ty - b.y) / d
      b.a = Math.atan2(my, mx)
    }
    const m = Math.hypot(mx, my)
    if (m > 0.01) { b.vx = (mx / m) * SPEED_BOT; b.vy = (my / m) * SPEED_BOT; b.x += b.vx * dt; b.y += b.vy * dt } else { b.vx = 0; b.vy = 0 }
    clampArena(b)
  }

  // Bullets hit the first living unit they touch, other than the one that fired them.
  const kill = (owner: number) => { ev.kill += owner === 0 ? 1 : 0; if (owner === 0) kills++ }
  bullets = bullets.filter((bl) => {
    const target = all.find((u) => u.alive && u.id !== bl.owner && dist2(u, bl) < 0.85 ** 2)
    if (!target) return true
    target.hp -= bl.dmg
    if (target.id === 0) { hurt = 0.35; ev.hit = true }
    if (target.hp <= 0) { target.alive = false; kill(bl.owner); if (target.id === 0) { killer = bl.owner } }
    return false
  })

  // Outside the safe circle everyone is hurt, a little more each second the circle shrinks.
  const zoneDmg = (4 + (time / ZONE_SECONDS) * 10) * dt
  for (const u of all) {
    if (!u.alive || Math.hypot(u.x, u.y) <= zone) continue
    u.hp -= zoneDmg
    if (u.id === 0) ev.zone = true
    if (u.hp <= 0) { u.alive = false; if (u.id === 0) killer = -2 }
  }
  // Medkits.
  kits = kits.filter((k) => {
    const taker = all.find((u) => u.alive && u.hp < 100 && dist2(u, k) < 1.5 ** 2)
    if (!taker) return true
    taker.hp = Math.min(100, taker.hp + 40)
    if (taker.id === 0) ev.heal = true
    return false
  })

  const left = all.filter((u) => u.alive).length
  let over = false, won = false, placement = 0
  if (!player.alive) { over = true; placement = left + 1; ev.death = true }
  else if (left === 1) { over = true; won = true; placement = 1; ev.won = true }
  return { state: { player, bots, bullets, kits, time, zone, kills, over, won, placement, hurt, killer, dash, dashCd }, events: ev }
}

/** Kills are worth 100, each rival outlasted 40, and a win adds 1000. */
export const arenaScore = (s: Arena) => s.kills * 100 + (BOTS + 1 - s.placement) * 40 + (s.won ? 1000 : 0)
