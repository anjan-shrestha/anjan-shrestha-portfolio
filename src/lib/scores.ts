export type GameId = 'logic' | 'rush' | 'memory' | 'dash' | 'strike' | 'code' | 'canyon' | 'arena' | 'run' | 'royale' | 'pagoda'
export type Score = { name: string; score: number; at: number }
const MAX = 10
const key = (g: GameId) => `scores:${g}`
const NAME = 'player'

/** Reads a leaderboard. Anything missing, broken or tampered with becomes an empty list. */
export function readBoard(game: GameId, store: Pick<Storage, 'getItem'> | null = safe()): Score[] {
  try {
    const raw = JSON.parse(store?.getItem(key(game)) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter((s) => s && typeof s.score === 'number' && Number.isFinite(s.score) && typeof s.name === 'string').slice(0, MAX)
      .map((s) => ({ name: s.name.slice(0, 16), score: Math.max(0, Math.round(s.score)), at: Number(s.at) || 0 })).sort((a, b) => b.score - a.score)
  } catch { return [] }
}

/** Adds a score, keeps the best ten, and says whether it is a new personal best. */
export function addScore(game: GameId, score: number, name: string, store: Pick<Storage, 'getItem' | 'setItem'> | null = safe(), at = Date.now()) {
  const before = readBoard(game, store)
  const clean = { name: name.trim().slice(0, 16) || 'Guest', score: Math.max(0, Math.round(score)), at }
  const board = [...before, clean].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, MAX)
  try { store?.setItem(key(game), JSON.stringify(board)) } catch { /* private mode or full */ }
  return { board, best: clean.score > 0 && clean.score > (before[0]?.score ?? 0) }
}

export const bestScore = (game: GameId, store?: Pick<Storage, 'getItem'> | null) => readBoard(game, store)[0]?.score ?? 0
export function playerName(store: Pick<Storage, 'getItem'> | null = safe()) { try { return store?.getItem(NAME) ?? '' } catch { return '' } }
export function savePlayerName(name: string, store: Pick<Storage, 'setItem'> | null = safe()) { try { store?.setItem(NAME, name.slice(0, 16)) } catch { /* ignore */ } }
function safe(): Storage | null { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }
