export type Job = { role: string; company: string; dates: string }
export type YearItem = { role: string; company: string; months: string; current: boolean }
export type YearRow = { year: number; items: YearItem[] }
export type Timeline = { rows: YearRow[]; span: string; since: number | null }

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
type Point = { y: number; m: number }
export type Range = { start: Point; end: Point; current: boolean }

/** Reads text such as "Apr 2025 to present" or "Aug 2023 to Apr 2025". Returns null when no year is found. */
export function parseDates(text: string, now: Date): Range | null {
  const found = [...text.matchAll(/(?:\b([A-Za-z]{3,9})\.?\s+)?\b((?:19|20)\d{2})\b/g)].map((x) => {
    const i = x[1] ? MONTHS.indexOf(x[1].slice(0, 3).toLowerCase()) : -1
    return { y: Number(x[2]), m: i < 0 ? 0 : i + 1, named: i >= 0 }
  })
  if (!found.length) return null
  const open = /present|now|current|today/i.test(text)
  const a = found[0]
  const nowPoint = { y: now.getFullYear(), m: now.getMonth() + 1 }
  const start = { y: a.y, m: a.named ? a.m : 1 }
  if (open && found.length === 1) return { start, end: nowPoint, current: true }
  const b = found[1] ?? a
  const end = { y: b.y, m: b.named ? b.m : 12 }
  return end.y * 12 + end.m < start.y * 12 + start.m ? { start, end: start, current: false } : { start, end, current: false }
}

const label = (from: number, to: number) => (from === 1 && to === 12 ? 'All year' : from === to ? NAMES[from - 1] : `${NAMES[from - 1]} to ${NAMES[to - 1]}`)

/** Turns the job list into one row per calendar year, newest first, plus the total time worked. */
export function buildTimeline(jobs: Job[], now: Date): Timeline {
  const parsed = jobs.map((j) => ({ j, r: parseDates(j.dates, now) })).filter((x): x is { j: Job; r: Range } => !!x.r)
  if (!parsed.length) return { rows: [], span: '', since: null }
  const first = Math.min(...parsed.map((x) => x.r.start.y))
  const last = Math.max(...parsed.map((x) => x.r.end.y))
  const rows: YearRow[] = []
  for (let year = last; year >= first; year--) {
    const items = parsed
      .filter(({ r }) => r.start.y <= year && year <= r.end.y)
      .sort((a, b) => a.r.start.y * 12 + a.r.start.m - (b.r.start.y * 12 + b.r.start.m))
      .map(({ j, r }) => ({ role: j.role, company: j.company, months: label(r.start.y === year ? r.start.m : 1, r.end.y === year ? r.end.m : 12), current: r.current && r.end.y === year }))
    rows.push({ year, items })
  }
  const used = new Set<number>()
  parsed.forEach(({ r }) => { for (let k = r.start.y * 12 + r.start.m; k <= r.end.y * 12 + r.end.m; k++) used.add(k) })
  const y = Math.floor(used.size / 12), m = used.size % 12
  const span = [y && `${y} ${y === 1 ? 'year' : 'years'}`, m && `${m} ${m === 1 ? 'month' : 'months'}`].filter(Boolean).join(' ')
  return { rows, span, since: first }
}
