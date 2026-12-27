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
it('admits what it cannot answer', () => expect(ask('What is the weather?')).toContain('For anything else'))
