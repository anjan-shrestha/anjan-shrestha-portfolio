import type { Rng } from './puzzles'

export const levels = [
  { id: 'rookie', label: 'Rookie', colors: 4, slots: 3, tries: 8 },
  { id: 'agent', label: 'Agent', colors: 5, slots: 4, tries: 10 },
  { id: 'master', label: 'Master', colors: 6, slots: 5, tries: 10 },
] as const
export type CodeLevel = (typeof levels)[number]['id']
export const palette = ['#22d3ee', '#8b5cf6', '#ff3d8b', '#facc15', '#34d399', '#fb923c']
export const names = ['Cyan', 'Violet', 'Pink', 'Yellow', 'Green', 'Orange']

/** A secret code: each slot holds a colour number, and colours may repeat. */
export const newCode = (slots: number, colors: number, r: Rng = Math.random) => Array.from({ length: slots }, () => Math.floor(r() * colors))

/** exact = right colour in the right place; near = right colour in the wrong place. Every peg counts once. */
export function grade(code: number[], guess: number[]) {
  let exact = 0
  const left = new Map<number, number>()
  const rest: number[] = []
  code.forEach((c, i) => { if (guess[i] === c) exact++; else left.set(c, (left.get(c) ?? 0) + 1) })
  guess.forEach((g, i) => { if (code[i] !== g) rest.push(g) })
  let near = 0
  for (const g of rest) { const n = left.get(g) ?? 0; if (n > 0) { near++; left.set(g, n - 1) } }
  return { exact, near }
}

/** 100 for solving, 60 for every try left unused, plus up to 120 for speed. Level multiplies it. */
export function codeScore(level: CodeLevel, triesUsed: number, seconds: number) {
  const cfg = levels.find((l) => l.id === level)!
  const mult = { rookie: 1, agent: 2, master: 3 }[level]
  return Math.round((100 + (cfg.tries - triesUsed) * 60 + Math.max(0, 120 - seconds)) * mult)
}
