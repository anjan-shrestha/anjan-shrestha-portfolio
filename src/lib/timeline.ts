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

export type YearEntry = { job: number; months: string; started: boolean; last: boolean }
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const span = (a: number, b: number) => (a === 1 && b === 12 ? 'All year' : a === b ? NAMES[a - 1] : `${NAMES[a - 1]} to ${NAMES[b - 1]}`)

/** Every calendar year from the current one back to the first job, with the jobs held in it. `last` marks the job's most recent year. */
export function yearRows(jobs: Job[], now: Date): { year: number; entries: YearEntry[] }[] {
  const parsed = jobs.map((j, job) => ({ job, r: parseDates(j.dates, now) })).filter((x): x is { job: number; r: Range } => !!x.r)
  if (!parsed.length) return []
  const top = Math.max(now.getFullYear(), ...parsed.map((x) => x.r.end.y))
  const bottom = Math.min(...parsed.map((x) => x.r.start.y))
  const rows: { year: number; entries: YearEntry[] }[] = []
  for (let year = top; year >= bottom; year--) {
    const entries = parsed
      .filter(({ r }) => r.start.y <= year && year <= r.end.y)
      .sort((a, b) => idx(b.r.start) - idx(a.r.start))
      .map(({ job, r }) => ({ job, months: span(r.start.y === year ? r.start.m : 1, r.end.y === year ? r.end.m : 12), started: r.start.y === year, last: r.end.y === year }))
    rows.push({ year, entries })
  }
  return rows
}

export type Group<T extends Job> = { company: string; items: T[]; dates: string }
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const at = (p: { y: number; m: number }) => `${SHORT[p.m - 1]} ${p.y}`

/** Puts jobs at the same company into one group, spanning from the first start to the last end. */
export function groupByCompany<T extends Job>(jobs: T[], now: Date): Group<T>[] {
  const out: Group<T>[] = []
  for (const j of jobs) {
    const g = out.find((x) => x.company.trim().toLowerCase() === j.company.trim().toLowerCase())
    if (g) g.items.push(j); else out.push({ company: j.company, items: [j], dates: '' })
  }
  for (const g of out) {
    const rs = g.items.map((j) => parseDates(j.dates, now)).filter((r): r is Range => !!r)
    if (g.items.length === 1 || !rs.length) { g.dates = g.items[0].dates; continue }
    const start = rs.reduce((a, r) => (idx(r.start) < idx(a) ? r.start : a), rs[0].start)
    const end = rs.reduce((a, r) => (idx(r.end) > idx(a) ? r.end : a), rs[0].end)
    g.dates = `${at(start)} to ${rs.some((r) => r.current) ? 'present' : at(end)}`
  }
  return out
}
