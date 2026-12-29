import type { Rng } from './puzzles'

/** The play field is 400 wide and 640 tall, whatever size it is drawn at. */
export const W = 400
export const H = 640
export const SHIP_Y = H - 90
export const SHIP_R = 15
export type Thing = { kind: 'block' | 'orb'; x: number; y: number; r: number; spin: number }
export type Dash = { x: number; goal: number; lives: number; score: number; orbs: number; time: number; speed: number; things: Thing[]; wait: number; hurt: number; over: boolean; shake: number }
export type Events = { orb: number; hit: number; over: boolean }

export const newDash = (): Dash => ({ x: W / 2, goal: W / 2, lives: 3, score: 0, orbs: 0, time: 0, speed: 210, things: [], wait: 0.6, hurt: 0, over: false, shake: 0 })
/** Falling speed in pixels a second, after `time` seconds. It climbs steadily and stops at a ceiling. */
export const speedAt = (time: number) => Math.min(560, 210 + time * 7.5)
/** Seconds between new things. It shrinks as the game goes on. */
export const gapAt = (time: number) => Math.max(0.3, 0.85 - time * 0.011)

export function step(s: Dash, dt: number, r: Rng, keys: { left: boolean; right: boolean }): { state: Dash; events: Events } {
  const ev: Events = { orb: 0, hit: 0, over: false }
  if (s.over) return { state: s, events: ev }
  dt = Math.min(dt, 0.05)
  const time = s.time + dt, speed = speedAt(time)
  // Keys move the target; the ship glides toward it, so mouse and keys feel the same.
  let goal = s.goal + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 480 * dt
  goal = Math.max(SHIP_R, Math.min(W - SHIP_R, goal))
  const x = s.x + (goal - s.x) * (1 - Math.exp(-16 * dt))
  let wait = s.wait - dt
  const things = s.things.map((t) => ({ ...t, y: t.y + speed * dt, spin: t.spin + dt * 3 }))
  if (wait <= 0) {
    const orb = r() < 0.32
    const radius = orb ? 11 : 16 + r() * 14
    things.push({ kind: orb ? 'orb' : 'block', x: radius + r() * (W - radius * 2), y: -radius, r: radius, spin: r() * 6 })
    // Sometimes a second block, so the field gets crowded as time goes on.
    if (!orb && r() < Math.min(0.5, time / 120)) { const rr = 16 + r() * 12; things.push({ kind: 'block', x: rr + r() * (W - rr * 2), y: -rr - 60, r: rr, spin: r() * 6 }) }
    wait = gapAt(time)
  }
  let lives = s.lives, orbs = s.orbs, hurt = Math.max(0, s.hurt - dt), shake = Math.max(0, s.shake - dt)
  const kept: Thing[] = []
  for (const t of things) {
    const dx = t.x - x, dy = t.y - SHIP_Y
    const touch = dx * dx + dy * dy < (t.r + SHIP_R * 0.8) ** 2
    if (touch && t.kind === 'orb') { orbs++; ev.orb++; continue }
    if (touch && hurt === 0) { lives--; ev.hit++; hurt = 1.1; shake = 0.35; continue }
    if (t.y - t.r < H + 40) kept.push(t)
  }
  const score = s.score + dt * 12 * (speed / 210) + ev.orb * 50
  const over = lives <= 0
  ev.over = over
  return { state: { x, goal, lives, score, orbs, time, speed, things: kept, wait, hurt, over, shake }, events: ev }
}

export const finalScore = (s: Dash) => Math.round(s.score)
