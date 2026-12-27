import { beforeEach, expect, it } from 'vitest'
import { getPrefs, isReduced, parsePrefs, setPrefs } from './preferences'

beforeEach(() => localStorage.clear())

it('falls back to defaults for missing, damaged or invalid storage', () => {
  const defaults = { theme: 'dark', view: 'creative', motion: 'system', sound: false }
  expect(parsePrefs(null)).toEqual(defaults)
  expect(parsePrefs('{oops')).toEqual(defaults)
  expect(parsePrefs('null')).toEqual(defaults)
  expect(parsePrefs('{"theme":"pink","sound":"yes"}')).toEqual(defaults)
})
it('lets the shared link choose the view', () => {
  expect(parsePrefs('{"view":"creative"}', '?view=recruiter').view).toBe('recruiter')
  expect(parsePrefs('{"view":"recruiter"}', '?view=creative').view).toBe('creative')
})
it('follows the system for motion unless overridden', () => {
  expect(isReduced('system', true)).toBe(true)
  expect(isReduced('full', true)).toBe(false)
  expect(isReduced('reduce', false)).toBe(true)
})
it('saves a change and applies the theme', () => {
  setPrefs({ theme: 'ultra' })
  expect(getPrefs().theme).toBe('ultra')
  expect(document.documentElement.dataset.theme).toBe('ultra')
  expect(JSON.parse(localStorage.getItem('prefs')!).theme).toBe('ultra')
})
