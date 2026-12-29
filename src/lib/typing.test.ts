import { expect, it } from 'vitest'
import { typingStart, typingStep, type Typing } from './typing'

const run = (phrases: string[], steps: number) => {
  let s: Typing = typingStart
  const seen: string[] = []
  for (let i = 0; i < steps; i++) { s = typingStep(s, phrases).next; seen.push(s.text) }
  return seen
}

it('types a phrase one letter at a time, deletes it, then moves to the next', () => {
  expect(run(['ab', 'cd'], 8)).toEqual(['a', 'ab', 'a', '', 'c', 'cd', 'c', ''])
})
it('waits longest on a finished phrase', () => {
  const done = typingStep({ text: 'a', phase: 'type', index: 0 }, ['ab'])
  expect(done.next.phase).toBe('delete')
  expect(done.wait).toBeGreaterThan(1000)
})
it('survives an empty list', () => { expect(typingStep(typingStart, []).next).toEqual(typingStart) })
