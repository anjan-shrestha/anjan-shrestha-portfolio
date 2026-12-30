import { expect, it } from 'vitest'
import { duration, isCurrent, parseDates, startYear, totalSpan, yearRows, groupByCompany } from './timeline'

const now = new Date(2026, 11, 30)
const jobs = [
  { role: 'Mid-Level React Developer', company: 'Ureka Systems', dates: 'Apr 2025 to present' },
  { role: 'React Developer', company: 'Mango Software Solution', dates: 'Aug 2023 to Apr 2025' },
  { role: 'Frontend Intern', company: 'Mango Software Solution', dates: 'May 2023 to Jul 2023' },
]

it('reads open and closed date ranges', () => {
  expect(parseDates('Apr 2025 to present', now)).toEqual({ start: { y: 2025, m: 4 }, end: { y: 2026, m: 12 }, current: true })
  expect(parseDates('Aug 2023 to Apr 2025', now)).toMatchObject({ start: { y: 2023, m: 8 }, end: { y: 2025, m: 4 }, current: false })
  expect(parseDates('2019 to 2021', now)).toMatchObject({ start: { y: 2019, m: 1 }, end: { y: 2021, m: 12 } })
  expect(parseDates('soon', now)).toBeNull()
})

it('works out how long each job lasted', () => {
  expect(duration('Apr 2025 to present', now)).toBe('1 year 9 months')
  expect(duration('Aug 2023 to Apr 2025', now)).toBe('1 year 9 months')
  expect(duration('May 2023 to Jul 2023', now)).toBe('3 months')
  expect(duration('', now)).toBe('')
})

it('counts each month once even when jobs overlap', () => {
  expect(totalSpan(jobs, now)).toBe('3 years 8 months')
  expect(totalSpan([{ role: 'a', company: 'x', dates: 'Jan 2024 to Dec 2024' }, { role: 'b', company: 'y', dates: 'Jun 2024 to Dec 2024' }], now)).toBe('1 year')
  expect(totalSpan([{ role: 'a', company: 'x', dates: '' }], now)).toBe('')
})

it('gives the start year and whether the job is current', () => {
  expect(startYear('Aug 2023 to Apr 2025', now)).toBe(2023)
  expect(isCurrent('Apr 2025 to present', now)).toBe(true)
  expect(isCurrent('Aug 2023 to Apr 2025', now)).toBe(false)
})

it('lists every year from now back to the first job, with full details in the latest year of each job', () => {
  const rows = yearRows(jobs, now)
  expect(rows.map((r) => r.year)).toEqual([2026, 2025, 2024, 2023])
  expect(rows[0].entries).toEqual([{ job: 0, months: 'All year', started: false, last: true }])
  expect(rows[1].entries.map((e) => [e.job, e.months, e.started, e.last])).toEqual([[0, 'Apr to Dec', true, false], [1, 'Jan to Apr', false, true]])
  expect(rows[2].entries).toEqual([{ job: 1, months: 'All year', started: false, last: false }])
  expect(rows[3].entries.map((e) => [e.job, e.months])).toEqual([[1, 'Aug to Dec'], [2, 'May to Jul']])
  expect(yearRows([{ role: 'a', company: 'x', dates: '' }], now)).toEqual([])
})

it('merges roles at the same company into one span', () => {
  const g = groupByCompany(jobs, now)
  expect(g.map((x) => [x.company, x.items.length, x.dates])).toEqual([['Ureka Systems', 1, 'Apr 2025 to present'], ['Mango Software Solution', 2, 'May 2023 to Apr 2025']])
  expect(duration(g[1].dates, now)).toBe('2 years')
})
