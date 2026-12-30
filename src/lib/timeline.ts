export type Job = { role: string; company: string; dates: string }
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
type Point = { y: number; m: number }
export type Range = { start: Point; end: Point; current: boolean }
const idx = (p: Point) => p.y * 12 + p.m

/** Reads text such as "Apr 2025 to present" or "Aug 2023 to Apr 2025". Returns null when no year is found. */
export function parseDates(text: string, now: Date): Range | null {
  const found = [...text.matchAll(/(?:\b([A-Za-z]{3,9})\.?\s+)?\b((?:19|20)\d{2})\b/g)].map((x) => {
    const i = x[1] ? MONTHS.indexOf(x[1].slice(0, 3).toLowerCase()) : -1
    return { y: Number(x[2]), m: i < 0 ? 0 : i + 1, named: i >= 0 }
  })
  if (!found.length) return null
  const a = found[0]
  const start = { y: a.y, m: a.named ? a.m : 1 }
  if (/present|now|current|today/i.test(text) && found.length === 1) return { start, end: { y: now.getFullYear(), m: now.getMonth() + 1 }, current: true }
  const b = found[1] ?? a
  const end = { y: b.y, m: b.named ? b.m : 12 }
  return idx(end) < idx(start) ? { start, end: start, current: false } : { start, end, current: false }
}

const words = (months: number) => {
  const y = Math.floor(months / 12), m = months % 12
  return [y && `${y} ${y === 1 ? 'year' : 'years'}`, m && `${m} ${m === 1 ? 'month' : 'months'}`].filter(Boolean).join(' ')
}

/** How long one job lasted, counting both the first and the last month. */
export const duration = (dates: string, now: Date) => { const r = parseDates(dates, now); return r ? words(idx(r.end) - idx(r.start) + 1) : '' }

/** Total time worked. A month covered by two jobs is counted once. */
export function totalSpan(jobs: Job[], now: Date) {
  const used = new Set<number>()
  for (const j of jobs) { const r = parseDates(j.dates, now); if (r) for (let k = idx(r.start); k <= idx(r.end); k++) used.add(k) }
  return words(used.size)
}

/** The year each job started. */
export const startYear = (dates: string, now: Date) => parseDates(dates, now)?.start.y ?? null
export const isCurrent = (dates: string, now: Date) => !!parseDates(dates, now)?.current
