import type { Rng } from './puzzles'

/** The canyon is 28 wide (x from -14 to 14). The plane stays at z = 0 and the world flows toward it. */
export const HALF = 14
export const Y_LOW = 1
export const Y_HIGH = 9
export const PLANE_R = 0.9
export const FAR = -190

export type Rock = { x: number; y: number; z: number; r: number; hp: number; spin: number }
export type Drop = { x: number; y: number; z: number }
export type Gate = { z: number; gx: number; gw: number; passed: boolean }
export type Shot = { x: number; y: number; z: number }
export type Canyon = {
  x: number; y: number; goalX: number; goalY: number; lives: number; score: number; drops: number; rocksDown: number; gates: number
  dist: number; speed: number; time: number; rocks: Rock[]; collect: Drop[]; gateList: Gate[]; shots: Shot[]; fire: number
  nextRock: number; nextDrop: number; nextGate: number; hurt: number; over: boolean; shake: number; lastGx: number; roll: number; rollCd: number
}
export type Events = { rock: number; drop: number; gate: number; hit: number; life: boolean; over: boolean; shoot: boolean; roll: boolean; fx: { x: number; y: number; z: number; kind: 'rock' | 'drop' | 'hit' }[] }

export const speedAt = (time: number) => Math.min(95, 42 + time * 1.2)
/** How long a barrel roll lasts and how long until the next one. */
export const ROLL_TIME = 0.7
export const ROLL_WAIT = 3
/** Distance between mountain gates, and the width of the opening. Both tighten with time. */
export const spacingAt = (time: number) => Math.max(46, 78 - time * 0.5)
export const gapAt = (time: number) => Math.max(6.5, 12 - time * 0.07)

export const newCanyon = (): Canyon => ({
  x: 0, y: 4, goalX: 0, goalY: 4, lives: 3, score: 0, drops: 0, rocksDown: 0, gates: 0, dist: 0, speed: 42, time: 0,
  rocks: [], collect: [], gateList: [], shots: [], fire: 0.3, nextRock: 70, nextDrop: 55, nextGate: 120, hurt: 0, over: false, shake: 0, lastGx: 0, roll: 0, rollCd: 0,
})

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const d3 = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2

export function step(s: Canyon, dt: number, r: Rng, input: { dx: number; dy: number; fire?: boolean; roll?: boolean }): { state: Canyon; events: Events } {
  const ev: Events = { rock: 0, drop: 0, gate: 0, hit: 0, life: false, over: false, shoot: false, roll: false, fx: [] }
  if (s.over) return { state: s, events: ev }
  dt = Math.min(dt, 0.05)
  const time = s.time + dt, speed = speedAt(time), move = speed * dt
  let roll = Math.max(0, s.roll - dt), rollCd = Math.max(0, s.rollCd - dt)
  if (input.roll && rollCd === 0) { roll = ROLL_TIME; rollCd = ROLL_WAIT; ev.roll = true }
  const goalX = clamp(s.goalX + input.dx * 24 * (roll > 0 ? 1.6 : 1) * dt, -HALF + 1, HALF - 1)
  const goalY = clamp(s.goalY + input.dy * 18 * dt, Y_LOW, Y_HIGH)
  const x = s.x + (goalX - s.x) * (1 - Math.exp(-9 * dt))
  const y = s.y + (goalY - s.y) * (1 - Math.exp(-9 * dt))
  const plane = { x, y, z: 0 }

  // The plane fires by itself, straight ahead.
  let fire = s.fire - dt
  let shots = s.shots.map((b) => ({ ...b, z: b.z - 170 * dt })).filter((b) => b.z > FAR)
  if (fire <= 0 && (input.fire ?? true)) { shots.push({ x, y, z: -2 }); fire = 0.17; ev.shoot = true }

  let rocks = s.rocks.map((k) => ({ ...k, z: k.z + move, spin: k.spin + dt }))
  let collect = s.collect.map((d) => ({ ...d, z: d.z + move }))
  const gateList = s.gateList.map((g) => ({ ...g, z: g.z + move }))

  // New things appear at the far end.
  let { nextRock, nextDrop, nextGate, lastGx } = s
  nextRock -= move; nextDrop -= move; nextGate -= move
  if (nextGate <= 0) {
    const gw = gapAt(time)
    const gx = clamp(lastGx + (r() - 0.5) * 16, -HALF + gw / 2 + 0.5, HALF - gw / 2 - 0.5)
    gateList.push({ z: FAR, gx, gw, passed: false }); lastGx = gx; nextGate = spacingAt(time)
  }
  if (nextRock <= 0) { rocks.push({ x: (r() - 0.5) * (HALF * 1.7), y: Y_LOW + 0.5 + r() * (Y_HIGH - 1.5), z: FAR, r: 1.1 + r() * 1.3, hp: 0, spin: r() * 6 }); rocks[rocks.length - 1].hp = rocks[rocks.length - 1].r > 1.9 ? 2 : 1; nextRock = 26 + r() * 30 }
  if (nextDrop <= 0) { collect.push({ x: (r() - 0.5) * (HALF * 1.6), y: Y_LOW + 1 + r() * (Y_HIGH - 3), z: FAR }); nextDrop = 34 + r() * 40 }

  // Bullets against rocks.
  const live: Shot[] = []
  let score = s.score + move * 0.1
  let rocksDown = s.rocksDown
  for (const b of shots) {
    const hit = rocks.find((k) => k.hp > 0 && d3(k, b) < (k.r + 0.5) ** 2)
    if (hit) hit.hp--; else live.push(b)
  }
  shots = live
  rocks = rocks.filter((k) => { if (k.hp > 0) return true; ev.rock++; rocksDown++; ev.fx.push({ x: k.x, y: k.y, z: k.z, kind: 'rock' }); score += 15; return false })

  let lives = s.lives, hurt = Math.max(0, s.hurt - dt), shake = Math.max(0, s.shake - dt)
  const hurtPlane = () => { if (hurt > 0 || roll > 0) return; ev.fx.push({ x, y, z: 0, kind: 'hit' }); lives--; ev.hit++; hurt = 1.5; shake = 0.5 }

  rocks = rocks.filter((k) => { if (d3(k, plane) < (k.r + PLANE_R) ** 2) { hurtPlane(); return false } return k.z < 12 })
  let drops = s.drops
  collect = collect.filter((d) => {
    if (d3(d, plane) < 2.2 ** 2) { drops++; ev.drop++; ev.fx.push({ x: d.x, y: d.y, z: d.z, kind: 'drop' }); score += 40; if (drops % 5 === 0 && lives < 5) { lives++; ev.life = true } return false }
    return d.z < 12
  })
  let gates = s.gates
  const passed = gateList.map((g) => {
    if (!g.passed && g.z >= -5) {
      if (Math.abs(x - g.gx) > g.gw / 2 - PLANE_R) hurtPlane(); else { ev.gate++; gates++; score += 25 }
      return { ...g, passed: true }
    }
    return g
  }).filter((g) => g.z < 30)

  const over = lives <= 0
  ev.over = over
  return { state: { x, y, goalX, goalY, lives, score, drops, rocksDown, gates, dist: s.dist + move, speed, time, rocks, collect, gateList: passed, shots, fire, nextRock, nextDrop, nextGate, hurt, over, shake, lastGx, roll, rollCd }, events: ev }
}

export const finalScore = (s: Canyon) => Math.round(s.score)
