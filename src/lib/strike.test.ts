import { describe, expect, it } from 'vitest'
import { seeded } from './puzzles'
import { bossHp, finalScore, isBossLevel, MAX_LEVEL, newStrike, quotaFor, step, type Enemy, type Strike } from './strike'

const idle = { left: false, right: false, up: false, down: false }
const rock = (x: number, y: number, hp = 1): Enemy => ({ kind: 'rock', x, y, r: 14, hp, max: hp, vx: 0, vy: 0, t: 0, cd: 99, x0: x })
const run = (s: Strike, seconds: number, seed = 3) => { const r = seeded(seed); let state = s; for (let i = 0; i < seconds * 60; i++) state = step(state, 1 / 60, r, idle).state; return state }

describe('sky strike', () => {
  it('has a boss every third level and needs more kills as levels rise', () => {
    expect([1, 2, 3, 6, 9].map(isBossLevel)).toEqual([false, false, true, true, true])
    expect(quotaFor(2)).toBeGreaterThan(quotaFor(1))
    expect(quotaFor(3)).toBe(1)
    expect(bossHp(6)).toBeGreaterThan(bossHp(3))
  })
  it('fires on its own', () => {
    const { events } = step({ ...newStrike(), fire: 0 }, 1 / 60, seeded(1), idle)
    expect(events.shoot).toBe(1)
  })
  it('a bullet destroys a one-hit enemy and scores it', () => {
    const s = { ...newStrike(), wait: 99, fire: 5, enemies: [rock(200, 300)], bullets: [{ x: 200, y: 305, vx: 0, vy: -600 }] }
    const { state, events } = step(s, 1 / 60, seeded(1), idle)
    expect(events.kill).toBe(1)
    expect(state.killed).toBe(1)
    expect(state.score).toBe(10)
    expect(state.enemies).toHaveLength(0)
  })
  it('a tougher enemy survives the first hit', () => {
    const s = { ...newStrike(), wait: 99, fire: 5, enemies: [rock(200, 300, 2)], bullets: [{ x: 200, y: 305, vx: 0, vy: -600 }] }
    const { state } = step(s, 1 / 60, seeded(1), idle)
    expect(state.enemies[0].hp).toBe(1)
    expect(state.killed).toBe(0)
  })
  it('a collision costs one life, then the plane is safe for a moment', () => {
    const base = newStrike()
    const s = { ...base, wait: 99, fire: 5, enemies: [rock(base.x, base.y), rock(base.x, base.y)] }
    const { state, events } = step(s, 1 / 60, seeded(1), idle)
    expect(events.hit).toBe(1)
    expect(state.lives).toBe(2)
    expect(state.hurt).toBeGreaterThan(1)
  })
  it('ends the game when the last life is lost', () => {
    const base = newStrike()
    const { state, events } = step({ ...base, lives: 1, wait: 99, fire: 5, enemies: [rock(base.x, base.y)] }, 1 / 60, seeded(1), idle)
    expect(events.over).toBe(true)
    expect(state.phase).toBe('over')
    expect(step(state, 1, seeded(1), idle).state).toBe(state)
  })
  it('clears a level when the quota is met, then starts the next with lives and score kept', () => {
    const s: Strike = { ...newStrike(), lives: 2, score: 40, killed: quotaFor(1) - 1, total: 9, wait: 99, fire: 5, enemies: [rock(200, 300)], bullets: [{ x: 200, y: 305, vx: 0, vy: -600 }] }
    const cleared = step(s, 1 / 60, seeded(1), idle)
    expect(cleared.events.clear).toBe(true)
    expect(cleared.state.phase).toBe('clear')
    expect(cleared.state.score).toBe(40 + 10 + 100)
    const next = run(cleared.state, 3)
    expect(next.level).toBe(2)
    expect(next.phase).toBe('play')
    expect(next.lives).toBe(2)
    expect(next.killed).toBe(0)
    expect(next.total).toBe(10)
  })
  it('starts boss levels with the boss and clears them when it dies', () => {
    const s = newStrike(3)
    expect(s.enemies.map((e) => e.kind)).toEqual(['boss'])
    const boss = { ...s.enemies[0], y: 110, x: 200, hp: 1 }
    const { state, events } = step({ ...s, enemies: [boss], wait: 99, fire: 5, bullets: [{ x: 200, y: 112, vx: 0, vy: -600 }] }, 1 / 60, seeded(1), idle)
    expect(events.boss).toBe(true)
    expect(state.phase).toBe('clear')
    expect(state.score).toBe(500 + 300)
  })
  it('wins after the last level and adds a bonus per life', () => {
    const s: Strike = { ...newStrike(MAX_LEVEL), phase: 'clear', clear: 0.01, lives: 2, score: 1000, enemies: [] }
    const { state, events } = step(s, 0.05, seeded(1), idle)
    expect(events.won).toBe(true)
    expect(state.phase).toBe('won')
    expect(finalScore(state)).toBe(1400)
  })
  it('a power-up gives a three-way shot, and a heart adds a life up to five', () => {
    const base = newStrike()
    const spread = step({ ...base, wait: 99, pickups: [{ kind: 'spread', x: base.x, y: base.y }], fire: 5 }, 1 / 60, seeded(1), idle).state
    expect(spread.power).toBeGreaterThan(8)
    expect(step({ ...spread, fire: 0 }, 1 / 60, seeded(1), idle).state.bullets).toHaveLength(3)
    const heart = step({ ...base, lives: 5, wait: 99, fire: 5, pickups: [{ kind: 'heart', x: base.x, y: base.y }] }, 1 / 60, seeded(1), idle).state
    expect(heart.lives).toBe(5)
  })
  it('keeps the plane inside the sky', () => {
    const s = run({ ...newStrike(), wait: 99 }, 4)
    expect(s.x).toBeGreaterThan(0)
    const left = { ...idle, left: true, up: true }
    let t = { ...newStrike(), wait: 99 }
    for (let i = 0; i < 400; i++) t = step(t, 1 / 60, seeded(2), left).state
    expect(t.goalX).toBeGreaterThanOrEqual(14)
    expect(t.goalY).toBeGreaterThanOrEqual(200)
  })
  it('stays playable for a minute with no input (nothing throws, numbers stay finite)', () => {
    const s = run({ ...newStrike(4), lives: 99 }, 60)
    expect([s.x, s.y, s.score]).toSatisfy((v: number[]) => v.every(Number.isFinite))
    expect(s.enemies.length).toBeLessThan(40)
  })
})

import { codeScore, grade, newCode } from './code'
describe('code breaker', () => {
  it('grades exact and near pegs, counting each peg once', () => {
    expect(grade([0, 1, 2], [0, 1, 2])).toEqual({ exact: 3, near: 0 })
    expect(grade([0, 1, 2], [2, 0, 1])).toEqual({ exact: 0, near: 3 })
    expect(grade([0, 0, 1], [0, 1, 0])).toEqual({ exact: 1, near: 2 })
    expect(grade([0, 1, 2, 3], [0, 0, 0, 0])).toEqual({ exact: 1, near: 0 })
    expect(grade([1, 1, 2], [1, 2, 2])).toEqual({ exact: 2, near: 0 })
  })
  it('makes codes of the right size and range, and rewards fewer tries', () => {
    const c = newCode(5, 6, seeded(4))
    expect(c).toHaveLength(5)
    expect(c.every((n) => n >= 0 && n < 6)).toBe(true)
    expect(codeScore('agent', 2, 20)).toBeGreaterThan(codeScore('agent', 8, 20))
    expect(codeScore('master', 3, 30)).toBeGreaterThan(codeScore('rookie', 3, 30))
  })
})
