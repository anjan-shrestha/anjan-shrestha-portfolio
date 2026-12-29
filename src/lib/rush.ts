export const ROUND_SECONDS = 30

/** How hard the round is after `elapsed` seconds: targets come faster, stay shorter, and more of them are traps. */
export function rushPace(elapsed: number) {
  const k = Math.min(1, Math.max(0, elapsed) / ROUND_SECONDS)
  return { spawnMs: Math.round(900 - 520 * k), lifeMs: Math.round(1700 - 900 * k), trap: 0.22 + 0.2 * k }
}

export const MAX_MULTIPLIER = 5
export const multiplierFor = (combo: number) => Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / 4))
export const HIT = 10
export const TRAP_PENALTY = 25

export type RushState = { score: number; combo: number; bestCombo: number; hits: number; traps: number; misses: number }
export const rushStart: RushState = { score: 0, combo: 0, bestCombo: 0, hits: 0, traps: 0, misses: 0 }

export function hitGood(s: RushState): RushState {
  const combo = s.combo + 1
  return { ...s, combo, bestCombo: Math.max(s.bestCombo, combo), hits: s.hits + 1, score: s.score + HIT * multiplierFor(s.combo) }
}
export const hitTrap = (s: RushState): RushState => ({ ...s, combo: 0, traps: s.traps + 1, score: Math.max(0, s.score - TRAP_PENALTY) })
export const missGood = (s: RushState): RushState => ({ ...s, combo: 0, misses: s.misses + 1 })
export const accuracy = (s: RushState) => { const n = s.hits + s.traps + s.misses; return n ? Math.round((s.hits / n) * 100) : 0 }
