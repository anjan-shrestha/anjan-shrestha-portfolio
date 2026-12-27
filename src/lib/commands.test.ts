import { afterEach, expect, it, vi } from 'vitest'
import { filterCommands, getCommands } from './commands'
import { setPrefs } from './preferences'
import { flash, toast } from './actions'

const ids = (q: string) => filterCommands(getCommands(), q).map((c) => c.id)
const run = (id: string) => getCommands().find((c) => c.id === id)!.run()
afterEach(() => { window.scrollTo = vi.fn(); setPrefs({ view: 'creative', motion: 'full', theme: 'dark' }) })
window.scrollTo = vi.fn()

it('hides secret commands until typed exactly', () => {
  expect(ids('')).not.toContain('lime')
  expect(ids('lim')).not.toContain('lime')
  expect(ids(' LIME ')).toEqual(['lime'])
  expect(ids('roast')).toEqual(['roast'])
})
it('matches keywords', () => expect(ids('mail')).toEqual(['copy']))
it('drops the lab from recruiter view and offers a way back', () => {
  setPrefs({ view: 'recruiter' })
  expect(ids('')).not.toContain('go-lab')
  run('view')
  expect(ids('')).toContain('go-lab')
})
it('swaps the lime sweep for a toast when motion is reduced', () => {
  const before = flash.get()
  setPrefs({ motion: 'reduce' }); run('lime')
  expect(flash.get()).toBe(before)
  expect(toast.get()?.text).toMatch(/lime/i)
  setPrefs({ motion: 'full' }); run('lime')
  expect(flash.get()).toBe(before + 1)
})
