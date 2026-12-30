import { expect, it } from 'vitest'
import { buildFaq, step } from './helpers'

it('answers every question from the site content', () => {
  const f = buildFaq()
  expect(f.length).toBeGreaterThanOrEqual(5)
  expect(f.every((x) => x.q.endsWith('?') && x.a.length > 20)).toBe(true)
  expect(f.find((x) => x.q.startsWith('Where'))?.a).toContain('Bhaktapur')
  expect(f.find((x) => x.q.startsWith('Are you open'))?.a).toContain('Full-Stack')
})

it('wraps the slider in both directions', () => {
  expect(step(0, -1, 6)).toBe(5)
  expect(step(5, 1, 6)).toBe(0)
  expect(step(2, 1, 6)).toBe(3)
  expect(step(0, 1, 0)).toBe(0)
})
