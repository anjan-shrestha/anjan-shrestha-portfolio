import { describe, expect, it } from 'vitest'
import { levels, makeGame, QUESTIONS, scoreAnswer, seeded } from './puzzles'

describe('puzzle generator', () => {
  for (const { id } of levels) {
    it(`makes valid ${id} puzzles every time`, () => {
      for (let seed = 1; seed <= 150; seed++) {
        const game = makeGame(id, seeded(seed))
        expect(game).toHaveLength(QUESTIONS)
        for (const p of game) {
          expect(p.options.length).toBeGreaterThanOrEqual(3)
          expect(new Set(p.options).size).toBe(p.options.length)
          expect(p.answer).toBeGreaterThanOrEqual(0)
          expect(p.options[p.answer]).toBeTruthy()
          expect(p.hint && p.explain && p.prompt).toBeTruthy()
          if (p.kind === 'Number sequence') {
            expect(p.shown!.at(-1)).toBe('?')
            expect(p.options.every((o) => /^\d+$/.test(o))).toBe(true)
          }
        }
      }
    })
  }
  it('repeats exactly for the same seed', () => {
    expect(makeGame('medium', seeded(7))).toEqual(makeGame('medium', seeded(7)))
  })
  it('does not repeat a reasoning question inside one game', () => {
    const fixed = makeGame('hard', seeded(3)).filter((p) => p.kind === 'Logic' && !p.prompt.includes(' than ') && !p.prompt.includes('Who is'))
    expect(new Set(fixed.map((p) => p.prompt)).size).toBe(fixed.length)
  })
})

describe('scoring', () => {
  const base = { level: 'easy' as const, correct: true, secondsLeft: 10, hinted: false, streak: 0 }
  it('gives nothing for a wrong answer', () => { expect(scoreAnswer({ ...base, correct: false })).toBe(0) })
  it('rewards speed, streaks and harder levels', () => {
    expect(scoreAnswer({ ...base, secondsLeft: 20 })).toBeGreaterThan(scoreAnswer(base))
    expect(scoreAnswer({ ...base, streak: 3 })).toBeGreaterThan(scoreAnswer(base))
    expect(scoreAnswer({ ...base, level: 'hard' })).toBe(scoreAnswer(base) * 2)
  })
  it('charges for a hint but never goes below 10', () => {
    expect(scoreAnswer({ ...base, hinted: true })).toBe(scoreAnswer(base) - 30)
    expect(scoreAnswer({ ...base, secondsLeft: -5, hinted: true })).toBeGreaterThanOrEqual(10)
  })
})
