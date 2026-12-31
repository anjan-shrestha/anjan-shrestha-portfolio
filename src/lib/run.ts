/** Rules for Ring Run. The ball stays at z = 0 and the track flows toward it. The track is 8 wide (x from -4 to 4). */
export const TRACK_HALF = 4
export const MAX_LIVES = 3
export const GRAVITY = 32
export const JUMP_SPEED = 11
const SIDE_SPEED = 9
export const SPAWN_Z = 110

export type Item =
  | { kind: 'block'; x: number; w: number; z: number }
  | { kind: 'gap'; z: number; len: number }
  | { kind: 'ring'; x: number; z: number }
export type Run = { dist: number; speed: number; x: number; vx: number; y: number; vy: number; lives: number; rings: number; hurt: number; shake: number; items: Item[]; over: boolean }
export type RunInput = { dx: number; jump: boolean }
export type RunEvents = { ring: boolean; hit: boolean; fall: boolean; jump: boolean; fx: { x: number; y: number; z: number; kind: 'ring' | 'hit' }[] }

export const newRun = (): Run => ({ dist: 0, speed: 16, x: 0, vx: 0, y: 0, vy: 0, lives: MAX_LIVES, rings: 0, hurt: 0, shake: 0, items: [], over: false })
export const speedAt = (dist: number) => Math.min(36, 16 + dist * 0.0045)
export const finalScore = (s: Run) => Math.round(s.dist) + s.rings * 50

/** Adds the next group of things ahead of the ball: a line of rings, blocks to steer round, or a gap to jump. */
export function spawn(s: Run, rand: () => number): Item[] {
  const far = s.items.reduce((m, i) => Math.min(m, i.z), -30)
  const z = far - (13 + rand() * 9)
  const pick = rand(), easy = s.dist < 80
  const lane = () => (rand() * 2 - 1) * (TRACK_HALF - 1.2)
  if (pick < 0.3 || easy && pick < 0.55) {
    const x = lane(), bend = (rand() - 0.5) * 2.4
    return [0, 1, 2, 3].map((k) => ({ kind: 'ring' as const, x: Math.max(-3.2, Math.min(3.2, x + bend * k * 0.5)), z: z - k * 4 }))
  }
  if (pick < 0.72 || easy) {
    const side = rand() < 0.5 ? -1 : 1, w = 4 + rand() * 1.6
    const items: Item[] = [{ kind: 'block', x: side * (TRACK_HALF - w / 2), w, z }]
    // Sometimes a second block follows on the other side, so the ball has to weave.
    if (rand() < 0.55) items.push({ kind: 'block', x: -side * (TRACK_HALF - w / 2), w, z: z - 9 })
    items.push({ kind: 'ring', x: -side * 2, z: z - 2 })
    return items
  }
  // A gap long enough to need a jump, short enough to clear at the current speed.
  const len = Math.min(9, Math.max(4, s.speed * 0.3 + rand() * 1.5))
  return [{ kind: 'gap', z, len }, { kind: 'ring', x: 0, z }]
}

/** Moves the game on by dt seconds. Returns the new state and what happened, for sound and sparks. */
export function step(s: Run, dt: number, rand: () => number, input: RunInput): { state: Run; events: RunEvents } {
  const events: RunEvents = { ring: false, hit: false, fall: false, jump: false, fx: [] }
  if (s.over) return { state: s, events }
  const t: Run = { ...s, items: [] }
  t.speed = speedAt(s.dist)
  const move = t.speed * dt
  t.dist = s.dist + move
  t.hurt = Math.max(0, s.hurt - dt)
  t.shake = Math.max(0, s.shake - dt * 3)

  // Steering eases toward the wanted side speed, and the ball stays on the track.
  t.vx = s.vx + (input.dx * SIDE_SPEED - s.vx) * Math.min(1, dt * 12)
  t.x = Math.max(-TRACK_HALF + 0.55, Math.min(TRACK_HALF - 0.55, s.x + t.vx * dt))

  // Jumping needs the ground under the ball.
  t.vy = s.vy; t.y = s.y
  if (input.jump && s.y <= 0.001) { t.vy = JUMP_SPEED; events.jump = true }
  t.vy -= GRAVITY * dt
  t.y = Math.max(0, s.y + t.vy * dt)
  if (t.y === 0 && t.vy < 0) t.vy = 0

  const kept: Item[] = []
  for (const it of s.items) {
    const n = { ...it, z: it.z + move } as Item
    if (n.z > 8) continue
    if (n.kind === 'ring' && Math.abs(n.z) < 0.9 && Math.abs(n.x - t.x) < 1.35 && t.y < 2.6) {
      t.rings++; events.ring = true; events.fx.push({ x: n.x, y: 1.2, z: 0, kind: 'ring' }); continue
    }
    if (n.kind === 'block' && t.hurt === 0 && Math.abs(n.z) < 0.9 + 0.5 && t.y < 1.1 && Math.abs(n.x - t.x) < n.w / 2 + 0.45) {
      t.lives--; t.hurt = 1.3; t.shake = 1; events.hit = true; events.fx.push({ x: t.x, y: 0.8, z: 0, kind: 'hit' }); continue
    }
    if (n.kind === 'gap' && t.hurt === 0 && t.y <= 0.001 && Math.abs(n.z) < n.len / 2 - 0.2) {
      t.lives--; t.hurt = 1.3; t.shake = 1; t.vy = 0; events.hit = events.fall = true; events.fx.push({ x: t.x, y: 0.2, z: 0, kind: 'hit' }); continue
    }
    kept.push(n)
  }
  t.items = kept
  if (t.items.reduce((m, i) => Math.min(m, i.z), 0) > -SPAWN_Z) t.items = [...t.items, ...spawn(t, rand)]
  if (t.lives <= 0) t.over = true
  return { state: t, events }
}
