import type { Rng } from './puzzles'

export const sizes = [
  { id: 'small', label: '4 × 3', cols: 4, pairs: 6, par: 40 },
  { id: 'medium', label: '4 × 4', cols: 4, pairs: 8, par: 60 },
  { id: 'large', label: '6 × 4', cols: 6, pairs: 12, par: 100 },
] as const
export type SizeId = (typeof sizes)[number]['id']
export const symbols = ['🚀', '🧠', '⚡', '🔮', '🛰️', '🎯', '💎', '🧩', '🌌', '🔥', '🎧', '🪐']

export type MemoryState = { deck: string[]; open: number[]; matched: boolean[]; moves: number; misses: number; done: boolean }

export function newDeck(pairs: number, r: Rng = Math.random): MemoryState {
  const cards = symbols.slice(0, pairs).flatMap((s) => [s, s])
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]] }
  return { deck: cards, open: [], matched: cards.map(() => false), moves: 0, misses: 0, done: false }
}

/** Turns a card over. Two open cards that differ must be closed with `settle` before the next flip. */
export function flip(s: MemoryState, i: number): MemoryState {
  if (s.done || s.matched[i] || s.open.includes(i) || s.open.length >= 2) return s
  const open = [...s.open, i]
  if (open.length < 2) return { ...s, open }
  const same = s.deck[open[0]] === s.deck[open[1]]
  const matched = s.matched.map((m, k) => m || (same && open.includes(k)))
  return { ...s, open: same ? [] : open, matched, moves: s.moves + 1, misses: s.misses + (same ? 0 : 1), done: matched.every(Boolean) }
}
/** Closes a mismatched pair. */
export const settle = (s: MemoryState): MemoryState => (s.open.length === 2 ? { ...s, open: [] } : s)
export const isMismatch = (s: MemoryState) => s.open.length === 2

/** Score from speed and accuracy: perfect play with time to spare earns the most. */
export function memoryScore(o: { pairs: number; par: number; moves: number; seconds: number }) {
  const accuracy = o.moves ? Math.min(1, o.pairs / o.moves) : 0
  const speed = Math.max(0, o.par - o.seconds) * 6
  return Math.round(o.pairs * 100 * (0.4 + 0.6 * accuracy) + speed)
}
export const accuracyOf = (pairs: number, moves: number) => (moves ? Math.round((pairs / moves) * 100) : 0)
