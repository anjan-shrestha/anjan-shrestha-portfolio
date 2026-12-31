import { describe, expect, it } from 'vitest'
import { finalScore, newRun, spawn, speedAt, step, TRACK_HALF, type Run } from './run'

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const idle = { dx: 0, jump: false }
const at = (s: Partial<Run>): Run => ({ ...newRun(), ...s })

describe('ring run', () => {
  it('speeds up with distance but never past the cap', () => {
    expect(speedAt(0)).toBe(16)
    expect(speedAt(1000)).toBeGreaterThan(speedAt(100))
    expect(speedAt(1e6)).toBe(36)
  })

  it('keeps the track filled ahead of the ball and drops what has passed', () => {
    let s = newRun()
    const r = seeded(7)
    for (let i = 0; i < 600; i++) s = step(s, 1 / 60, r, { dx: 0, jump: false }).state
    expect(s.items.some((i) => i.z < -80)).toBe(true)
    expect(s.items.every((i) => i.z <= 8)).toBe(true)
  })

  it('collects a ring in the ball\'s path and counts it', () => {
    const s = at({ items: [{ kind: 'ring', x: 0, z: -0.2 }] })
    const { state, events } = step(s, 1 / 60, seeded(1), idle)
    expect(events.ring).toBe(true)
    expect(state.rings).toBe(1)
    expect(state.items.some((i) => i.kind === 'ring' && Math.abs(i.z) < 1)).toBe(false)
  })

  it('misses a ring on the other side of the track', () => {
    const s = at({ items: [{ kind: 'ring', x: 3, z: -0.2 }] })
    expect(step(s, 1 / 60, seeded(1), idle).events.ring).toBe(false)
  })

  it('costs a life to hit a block, then protects the ball for a moment', () => {
    const block = { kind: 'block' as const, x: 0, w: 3, z: -0.2 }
    const first = step(at({ items: [block] }), 1 / 60, seeded(1), idle)
    expect(first.events.hit).toBe(true)
    expect(first.state.lives).toBe(2)
    const again = step({ ...first.state, items: [{ ...block, z: -0.2 }] }, 1 / 60, seeded(1), idle)
    expect(again.events.hit).toBe(false)
    expect(again.state.lives).toBe(2)
  })

  it('lets a jump clear a block and a gap', () => {
    const jumping = at({ y: 2, vy: 0, items: [{ kind: 'block', x: 0, w: 3, z: -0.2 }, { kind: 'gap', z: -0.2, len: 6 }] })
    const { events, state } = step(jumping, 1 / 60, seeded(1), idle)
    expect(events.hit).toBe(false)
    expect(state.lives).toBe(3)
  })

  it('falls into a gap when on the ground', () => {
    const { events, state } = step(at({ items: [{ kind: 'gap', z: 0, len: 6 }] }), 1 / 60, seeded(1), idle)
    expect(events.fall).toBe(true)
    expect(state.lives).toBe(2)
  })

  it('only jumps from the ground, and stays on the track when steering hard', () => {
    expect(step(newRun(), 1 / 60, seeded(1), { dx: 0, jump: true }).events.jump).toBe(true)
    expect(step(at({ y: 3, vy: 1 }), 1 / 60, seeded(1), { dx: 0, jump: true }).events.jump).toBe(false)
    let s = newRun()
    for (let i = 0; i < 200; i++) s = step(s, 1 / 60, seeded(2), { dx: 1, jump: false }).state
    expect(s.x).toBeLessThanOrEqual(TRACK_HALF)
  })

  it('ends when the last life goes, and the score is distance plus 50 a ring', () => {
    const { state } = step(at({ lives: 1, items: [{ kind: 'gap', z: 0, len: 6 }] }), 1 / 60, seeded(1), idle)
    expect(state.over).toBe(true)
    expect(finalScore(at({ dist: 120.4, rings: 3 }))).toBe(120 + 150)
  })

  it('never builds a gap too long to jump at top speed', () => {
    const r = seeded(5)
    for (let i = 0; i < 300; i++) for (const it of spawn(at({ dist: 5000, speed: 36 }), r)) if (it.kind === 'gap') expect(it.len).toBeLessThanOrEqual(9)
  })
})
