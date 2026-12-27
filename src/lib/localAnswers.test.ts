import { expect, it } from 'vitest'
import raw from '../../content/site.json'
import { clean, validate, type Site } from '../schema'
import { localAnswer } from './localAnswers'

const site = raw as Site
const ask = (q: string) => localAnswer(site, q)
it('has valid published content', () => expect(validate(clean(site))).toEqual([]))
it('answers from the content', () => {
  expect(ask('How do I get in touch?')).toContain(site.profile.email)
  expect(ask('Tell me about Broker 360')).toContain('Mero Share')
  expect(ask('Does Anjan know Next.js?')).toMatch(/^Yes, Next\.js/)
  expect(ask('What has Anjan built?')).toContain('Core Banking eService')
})
it('matches whole words only', () => {
  expect(ask("What's Anjan's GitHub?")).toContain('github.com')
  expect(ask('Can you invite Anjan to an interview?')).not.toContain('Vite')
  expect(ask('What is next?')).not.toContain('Next.js')
})
it('answers common recruiter questions', () => {
  expect(ask('Who is Anjan?')).toContain(site.profile.role)
  expect(ask('Can I see the resume?')).toContain('Resume button')
  expect(ask('Does Anjan know CSS?')).toMatch(/^Yes, CSS3/)
  expect(ask('Can Anjan do back-end?')).toContain('Node.js')
  expect(ask('Has Anjan done video KYC?')).toContain('KYC')
  expect(ask('Does Anjan know Vue?')).toContain("isn't listed")
  expect(ask('What is the salary expectation?')).toContain("don't have that")
})
it('admits what it cannot answer', () => expect(ask('What is the weather?')).toContain('For anything else'))
