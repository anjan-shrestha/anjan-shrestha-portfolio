import { describe, expect, it } from 'vitest'
import { finalScore, gapAt, newDash, SHIP_R, SHIP_Y, speedAt, step, W } from './dash'
import { accuracyOf, flip, isMismatch, memoryScore, newDeck, settle, sizes } from './memory'
import { seeded } from './puzzles'
import { accuracy, hitGood, hitTrap, missGood, multiplierFor, rushPace, rushStart } from './rush'

describe('memory', () => {
  const state = () => newDeck(6, seeded(5))
  const find = (s: ReturnType<typeof state>) => { const a = 0; const b = s.deck.findIndex((c, i) => i !== a && c === s.deck[a]); const other = s.deck.findIndex((c) => c !== s.deck[a]); return { a, b, other } }
  it('deals every symbol twice', () => {
    for (const z of sizes) {
      const d = newDeck(z.pairs, seeded(1)).deck
      expect(d).toHaveLength(z.pairs * 2)
      for (const c of new Set(d)) expect(d.filter((x) => x === c)).toHaveLength(2)
    }
  })
  it('keeps a matching pair open and counts the move', () => {
    const s = state(), { a, b } = find(s)
    const next = flip(flip(s, a), b)
    expect(next.matched[a] && next.matched[b]).toBe(true)
    expect(next.moves).toBe(1)
    expect(next.misses).toBe(0)
  })
  it('holds a mismatch until it is settled, and ignores a third flip', () => {
    const s = state(), { a, other } = find(s)
    const two = flip(flip(s, a), other)
    expect(isMismatch(two)).toBe(true)
    expect(flip(two, 3)).toBe(two)
    expect(settle(two).open).toEqual([])
    expect(two.misses).toBe(1)
  })
  it('ignores a repeat click on the same card', () => {
    const s = state(), one = flip(s, 0)
    expect(flip(one, 0)).toBe(one)
  })
  it('wins when every pair is matched', () => {
    let s = state()
    for (const c of new Set(s.deck)) { const [i, j] = s.deck.flatMap((x, k) => (x === c ? [k] : [])); s = flip(flip(s, i), j) }
    expect(s.done).toBe(true)
    expect(s.moves).toBe(6)
  })
  it('scores accuracy and speed', () => {
    const o = { pairs: 8, par: 60, moves: 8, seconds: 30 }
    expect(memoryScore(o)).toBeGreaterThan(memoryScore({ ...o, moves: 20 }))
    expect(memoryScore(o)).toBeGreaterThan(memoryScore({ ...o, seconds: 70 }))
    expect(accuracyOf(8, 16)).toBe(50)
    expect(accuracyOf(8, 0)).toBe(0)
  })
})

describe('action rush', () => {
  it('speeds up as the round goes on', () => {
    expect(rushPace(25).spawnMs).toBeLessThan(rushPace(0).spawnMs)
    expect(rushPace(25).lifeMs).toBeLessThan(rushPace(0).lifeMs)
    expect(rushPace(25).trap).toBeGreaterThan(rushPace(0).trap)
    expect(rushPace(999)).toEqual(rushPace(30))
  })
  it('builds a combo multiplier that caps', () => {
    expect(multiplierFor(0)).toBe(1)
    expect(multiplierFor(4)).toBe(2)
    expect(multiplierFor(400)).toBe(5)
  })
  it('scores hits, resets on traps and misses, and never goes negative', () => {
    let s = rushStart
    for (let i = 0; i < 5; i++) s = hitGood(s)
    expect(s.combo).toBe(5)
    const high = s.score
    s = hitTrap(s)
    expect(s.combo).toBe(0)
    expect(s.bestCombo).toBe(5)
    expect(s.score).toBeLessThan(high)
    expect(hitTrap(rushStart).score).toBe(0)
    expect(missGood(hitGood(rushStart)).combo).toBe(0)
    expect(accuracy({ ...rushStart, hits: 3, traps: 1 })).toBe(75)
    expect(accuracy(rushStart)).toBe(0)
  })
})

describe('neon dash', () => {
  const none = { left: false, right: false }
  it('gets faster and busier, up to a limit', () => {
    expect(speedAt(60)).toBeGreaterThan(speedAt(0))
    expect(speedAt(9999)).toBe(560)
    expect(gapAt(60)).toBeLessThan(gapAt(0))
    expect(gapAt(9999)).toBe(0.3)
  })
  it('steers with the keys and stays inside the field', () => {
    let s = newDash(); const r = seeded(2)
    for (let i = 0; i < 200; i++) s = step(s, 1 / 60, r, { left: false, right: true }).state
    expect(s.x).toBeGreaterThan(W / 2)
    expect(s.x).toBeLessThanOrEqual(W)
    for (let i = 0; i < 600; i++) s = step(s, 1 / 60, r, { left: true, right: false }).state
    expect(s.x).toBeGreaterThanOrEqual(SHIP_R - 1)
  })
  it('collects an orb for points', () => {
    const s = { ...newDash(), wait: 99, things: [{ kind: 'orb' as const, x: W / 2, y: SHIP_Y, r: 11, spin: 0 }] }
    const { state, events } = step(s, 1 / 60, seeded(1), none)
    expect(events.orb).toBe(1)
    expect(state.orbs).toBe(1)
    expect(state.score).toBeGreaterThanOrEqual(50)
  })
  it('loses a life on a block, then is protected for a moment', () => {
    const block = { kind: 'block' as const, x: W / 2, y: SHIP_Y, r: 20, spin: 0 }
    const { state } = step({ ...newDash(), wait: 99, things: [block, { ...block }] }, 1 / 60, seeded(1), none)
    expect(state.lives).toBe(2)
    expect(state.hurt).toBeGreaterThan(0)
  })
  it('ends the game at zero lives and then stops changing', () => {
    const block = { kind: 'block' as const, x: W / 2, y: SHIP_Y, r: 20, spin: 0 }
    const { state, events } = step({ ...newDash(), lives: 1, wait: 99, things: [block] }, 1 / 60, seeded(1), none)
    expect(events.over).toBe(true)
    expect(state.over).toBe(true)
    expect(step(state, 1, seeded(1), none).state).toBe(state)
    expect(finalScore(state)).toBeGreaterThanOrEqual(0)
  })
})
