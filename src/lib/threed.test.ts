import { describe, expect, it } from 'vitest'
import { arenaScore, BOTS, newArena, step as arenaStep, zoneAt, END_ZONE, START_ZONE, type Arena } from './arena'
import { finalScore, gapAt, newCanyon, speedAt, step, type Canyon } from './canyon'
import { seeded } from './puzzles'

const none = { dx: 0, dy: 0 }
const calm = (c: Partial<Canyon> = {}): Canyon => ({ ...newCanyon(), fire: 5, nextRock: 999, nextDrop: 999, nextGate: 999, ...c })

describe('canyon flight', () => {
  it('speeds up and narrows the gaps over time, within limits', () => {
    expect(speedAt(60)).toBeGreaterThan(speedAt(0))
    expect(speedAt(9999)).toBeLessThanOrEqual(95)
    expect(gapAt(9999)).toBeGreaterThanOrEqual(6.5)
  })
  it('scores a gate when the plane flies through the opening', () => {
    const s = calm({ gateList: [{ z: -0.5, gx: 0, gw: 10, passed: false }] })
    const { state, events } = step(s, 0.05, seeded(1), none)
    expect(events.gate).toBe(1)
    expect(state.lives).toBe(3)
  })
  it('costs a life when the plane hits the mountain beside the opening', () => {
    const s = calm({ gateList: [{ z: -0.5, gx: 10, gw: 6, passed: false }] })
    const { state, events } = step(s, 0.05, seeded(1), none)
    expect(events.hit).toBe(1)
    expect(state.lives).toBe(2)
  })
  it('shoots a rock down', () => {
    const s = calm({ fire: 0, rocks: [{ x: 0, y: 4, z: -4, r: 1.2, hp: 1, spin: 0 }] })
    let t = s
    let down = 0
    for (let i = 0; i < 30; i++) { const r = step(t, 1 / 60, seeded(2), none); t = r.state; down += r.events.rock }
    expect(down).toBe(1)
    expect(t.rocksDown).toBe(1)
  })
  it('collects water drops, and every fifth gives a life', () => {
    const s = calm({ drops: 4, lives: 2, collect: [{ x: 0, y: 4, z: 0 }] })
    const { state, events } = step(s, 0.02, seeded(1), none)
    expect(events.drop).toBe(1)
    expect(state.lives).toBe(3)
  })
  it('ends when the last life is lost, and stays finite in a long unattended flight', () => {
    const over = step(calm({ lives: 1, rocks: [{ x: 0, y: 4, z: 0, r: 2, hp: 1, spin: 0 }] }), 0.02, seeded(1), none).state
    expect(over.over).toBe(true)
    let t = { ...newCanyon(), lives: 999 }
    const r = seeded(5)
    for (let i = 0; i < 60 * 60; i++) t = step(t, 1 / 60, r, none).state
    expect(Number.isFinite(finalScore(t))).toBe(true)
    expect(t.rocks.length + t.gateList.length).toBeLessThan(40)
  })
})

describe('last stand arena', () => {
  it('starts with twenty bots and a full-size circle that shrinks to a minimum', () => {
    const s = newArena(seeded(1))
    expect(s.bots).toHaveLength(BOTS)
    expect(zoneAt(0)).toBe(START_ZONE)
    expect(zoneAt(99999)).toBe(END_ZONE)
  })
  it('the player shoots the nearest bot automatically and can eliminate it', () => {
    const s: Arena = { ...newArena(seeded(1)), bots: newArena(seeded(1)).bots.map((b, i) => (i === 0 ? { ...b, x: 10, y: 0, hp: 10, cd: 99 } : { ...b, x: 55, y: 55, cd: 99, alive: false })) }
    let t = s
    let kills = 0
    for (let i = 0; i < 120; i++) { const r = arenaStep(t, 1 / 60, seeded(3), none); t = r.state; kills += r.events.kill }
    expect(kills).toBe(1)
    expect(t.won).toBe(true)
    expect(t.placement).toBe(1)
    expect(arenaScore(t)).toBe(100 + 20 * 40 + 1000)
  })
  it('hurts anyone outside the safe circle', () => {
    const base = newArena(seeded(1))
    const s: Arena = { ...base, time: 160, bots: base.bots.map((b) => ({ ...b, alive: false })).concat([{ ...base.bots[0], alive: true, x: 0, y: 0, cd: 99 }]).slice(BOTS - 1), player: { ...base.player, x: 40, y: 0 } }
    const { state, events } = arenaStep(s, 0.05, seeded(1), none)
    expect(events.zone).toBe(true)
    expect(state.player.hp).toBeLessThan(100)
  })
  it('a full match with a passive player ends and never produces bad numbers', () => {
    let t = newArena(seeded(9))
    const r = seeded(11)
    for (let i = 0; i < 60 * 240 && !t.over; i++) t = arenaStep(t, 1 / 60, r, none).state
    expect(t.over).toBe(true)
    expect(t.placement).toBeGreaterThanOrEqual(1)
    expect(Number.isFinite(t.player.x) && t.bots.every((b) => Number.isFinite(b.x) && Number.isFinite(b.y))).toBe(true)
  })
})

import { DASH_WAIT } from './arena'
import { ROLL_WAIT } from './canyon'
import { newStrike, step as strikeStep } from './strike'

describe('fire controls and special moves', () => {
  const keys = { left: false, right: false, up: false, down: false }
  it('sky strike holds fire until asked, and the bomb clears the screen once per bomb', () => {
    const s = { ...newStrike(), fire: 0, wait: 99 }
    expect(strikeStep(s, 1 / 60, seeded(1), { ...keys, fire: false }).events.shoot).toBe(0)
    expect(strikeStep(s, 1 / 60, seeded(1), { ...keys, fire: true }).events.shoot).toBe(1)
    const rock = { kind: 'rock' as const, x: 100, y: 200, r: 14, hp: 2, max: 2, vx: 0, vy: 0, t: 0, cd: 99, x0: 100 }
    const busy = { ...s, enemies: [rock, { ...rock, x: 300 }], shots: [{ x: 50, y: 50, vx: 0, vy: 100 }] }
    const { state, events } = strikeStep(busy, 1 / 60, seeded(1), { ...keys, fire: false, bomb: true })
    expect(events.bomb).toBe(true)
    expect(state.enemies).toHaveLength(0)
    expect(state.shots).toHaveLength(0)
    expect(state.killed).toBe(2)
    expect(state.bombs).toBe(1)
    const empty = { ...state, bombs: 0 }
    expect(strikeStep(empty, 1 / 60, seeded(1), { ...keys, bomb: true }).events.bomb).toBe(false)
  })
  it('canyon flight shoots only when asked, and a barrel roll dodges a crash then needs to recharge', () => {
    expect(step(calm({ fire: 0 }), 1 / 60, seeded(1), { dx: 0, dy: 0, fire: false }).events.shoot).toBe(false)
    const rolling = step(calm(), 1 / 60, seeded(1), { dx: 0, dy: 0, roll: true }).state
    expect(rolling.rollCd).toBe(ROLL_WAIT)
    const crash = step({ ...rolling, rocks: [{ x: rolling.x, y: rolling.y, z: 0, r: 2, hp: 1, spin: 0 }] }, 1 / 60, seeded(1), none)
    expect(crash.events.hit).toBe(0)
    expect(crash.state.lives).toBe(3)
    expect(step(crash.state, 1 / 60, seeded(1), { dx: 0, dy: 0, roll: true }).events.roll).toBe(false)
  })
  it('last stand holds fire until asked, and a dash covers more ground', () => {
    const base = newArena(seeded(1))
    const s = { ...base, player: { ...base.player, cd: 0 }, bots: base.bots.map((b, i) => (i === 0 ? { ...b, x: 8, y: 0, cd: 99 } : { ...b, alive: false })) }
    expect(arenaStep(s, 1 / 60, seeded(1), { dx: 0, dy: 0, fire: false }).events.shot).toBe(false)
    expect(arenaStep(s, 1 / 60, seeded(1), { dx: 0, dy: 0, fire: true }).events.shot).toBe(true)
    const walk = arenaStep(s, 0.05, seeded(1), { dx: 0, dy: -1, fire: false }).state
    const sprint = arenaStep(s, 0.05, seeded(1), { dx: 0, dy: -1, fire: false, dash: true })
    expect(sprint.events.dash).toBe(true)
    expect(Math.abs(sprint.state.player.y)).toBeGreaterThan(Math.abs(walk.player.y) * 2)
    expect(sprint.state.dashCd).toBe(DASH_WAIT)
  })
})
