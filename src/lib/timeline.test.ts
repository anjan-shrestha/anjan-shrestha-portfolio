import { expect, it } from 'vitest'
import { buildTimeline, parseDates } from './timeline'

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

it('builds one row per year, newest first, with months worked', () => {
  const t = buildTimeline(jobs, now)
  expect(t.rows.map((r) => r.year)).toEqual([2026, 2025, 2024, 2023])
  expect(t.rows[0].items).toEqual([{ role: 'Mid-Level React Developer', company: 'Ureka Systems', months: 'All year', current: true }])
  expect(t.rows[1].items.map((i) => [i.company, i.months])).toEqual([['Mango Software Solution', 'Jan to Apr'], ['Ureka Systems', 'Apr to Dec']])
  expect(t.rows[2].items[0].months).toBe('All year')
  expect(t.rows[3].items.map((i) => i.months)).toEqual(['May to Jul', 'Aug to Dec'])
  expect(t.since).toBe(2023)
})

it('counts each month once even when jobs overlap', () => {
  expect(buildTimeline(jobs, now).span).toBe('3 years 8 months')
  expect(buildTimeline([{ role: 'a', company: 'x', dates: 'Jan 2024 to Dec 2024' }, { role: 'b', company: 'y', dates: 'Jun 2024 to Dec 2024' }], now).span).toBe('1 year')
})

it('copes with no readable dates', () => {
  expect(buildTimeline([{ role: 'a', company: 'x', dates: '' }], now)).toEqual({ rows: [], span: '', since: null })
})
