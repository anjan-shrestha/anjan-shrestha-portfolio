import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { findLogo } from '../components/Logo'
import { stack } from '../content'

it('has an official logo for every listed skill that has one', () => {
  const sprite = readFileSync('public/logos.svg', 'utf8')
  const missing = stack.flatMap((g) => g.items).filter((i) => { const l = findLogo(i); return !l || !sprite.includes(`id="${l[0]}"`) })
  expect(missing).toEqual(['Zustand', 'Yup', 'CI/CD'])
})
