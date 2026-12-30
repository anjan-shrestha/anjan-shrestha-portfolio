import { parseDates } from '../../lib/timeline'

export type Chapter = { id: string; year: string; kind: 'Study' | 'Work'; title: string; place: string; dates: string; text: string }
type Edu = { name: string; place: string; dates: string }
type Job = { role: string; company: string; dates: string; summary?: string; points: string[] }

/** Study and work as one story, oldest first. The year comes from the dates text. */
export function buildChapters(education: Edu[], experience: Job[], now = new Date()): Chapter[] {
  const key = (dates: string) => { const r = parseDates(dates, now); return r ? r.start.y * 12 + r.start.m : Infinity }
  const study = education.map((e, i): Chapter & { at: number; n: number } => ({ id: `study-${i}`, year: yearOf(e.dates), kind: 'Study', title: e.name, place: e.place, dates: e.dates, text: `Studied at ${e.place}.`, at: key(e.dates), n: i }))
  const work = experience.map((j, i): Chapter & { at: number; n: number } => ({ id: `work-${i}`, year: yearOf(j.dates), kind: 'Work', title: j.role, place: j.company, dates: j.dates, text: j.summary || j.points[0] || '', at: key(j.dates), n: 100 + i }))
  return [...study, ...work].sort((a, b) => a.at - b.at || b.n - a.n).map(({ id, year, kind, title, place, dates, text }): Chapter => ({ id, year, kind, title, place, dates, text }))
}
const yearOf = (dates: string) => dates.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? ''
