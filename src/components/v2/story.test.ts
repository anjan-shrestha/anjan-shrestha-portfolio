import { expect, it } from 'vitest'
import { buildChapters } from './story'

const now = new Date(2026, 11, 30)
const education = [
  { name: 'BCS (Hons)', place: 'Sunway College', dates: '2021 to 2024' },
  { name: 'MERN Stack course', place: 'Broadway Infosys', dates: '2022' },
  { name: 'Web Page Designing', place: 'Cambridge Infotech', dates: '2018' },
]
const jobs = [
  { role: 'Mid-Level React Developer', company: 'Ureka Systems', dates: 'Apr 2025 to present', summary: 'Shell and modules.', points: ['a'] },
  { role: 'Frontend Intern', company: 'Mango', dates: 'May 2023 to Jul 2023', points: ['Learned React.'] },
]

it('puts study and work in one story, oldest first', () => {
  const c = buildChapters(education, jobs, now)
  expect(c.map((x) => x.title)).toEqual(['Web Page Designing', 'BCS (Hons)', 'MERN Stack course', 'Frontend Intern', 'Mid-Level React Developer'])
  expect(c.map((x) => x.year)).toEqual(['2018', '2021', '2022', '2023', '2025'])
})

it('uses the summary, then the first bullet, for work and a plain line for study', () => {
  const c = buildChapters(education, jobs, now)
  expect(c.find((x) => x.kind === 'Work' && x.place === 'Ureka Systems')?.text).toBe('Shell and modules.')
  expect(c.find((x) => x.title === 'Frontend Intern')?.text).toBe('Learned React.')
  expect(c[0].text).toBe('Studied at Cambridge Infotech.')
})

it('copes with empty lists', () => { expect(buildChapters([], [], now)).toEqual([]) })
