import { expect, it } from 'vitest'
import { addScore, bestScore, readBoard } from './scores'

const memory = (init: Record<string, string> = {}) => { const m = { ...init }; return { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v } } }

it('keeps the best ten, highest first', () => {
  const s = memory()
  for (let i = 1; i <= 12; i++) addScore('rush', i * 10, 'A', s, i)
  const board = readBoard('rush', s)
  expect(board).toHaveLength(10)
  expect(board[0].score).toBe(120)
  expect(board.at(-1)?.score).toBe(30)
})
it('reports a personal best only when the score beats the old one', () => {
  const s = memory()
  expect(addScore('logic', 50, 'Me', s).best).toBe(true)
  expect(addScore('logic', 40, 'Me', s).best).toBe(false)
  expect(addScore('logic', 90, 'Me', s).best).toBe(true)
  expect(bestScore('logic', s)).toBe(90)
})
it('ignores a zero score as a best and tolerates broken storage', () => {
  expect(addScore('dash', 0, '', memory()).best).toBe(false)
  expect(readBoard('dash', memory({ 'scores:dash': '{oops' }))).toEqual([])
  expect(readBoard('dash', memory({ 'scores:dash': '[{"name":1,"score":"x"},{"name":"ok","score":5}]' }))).toEqual([{ name: 'ok', score: 5, at: 0 }])
  expect(readBoard('dash', null)).toEqual([])
})
it('trims names and defaults to Guest', () => {
  const s = memory()
  expect(addScore('memory', 10, '   ', s).board[0].name).toBe('Guest')
  expect(addScore('memory', 20, 'A very long player name indeed', s).board[0].name).toHaveLength(16)
})
