import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fallback, fromBuild, fromEvents, loadPulse, type Pulse } from './pulse'

const build = { commit: 'abcdef1234', message: 'Add lab', time: '2026-12-27T00:00:00Z', tests: { passed: 3, total: 3 } }
const json = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response
const load = async (repo: string) => { let last: Pulse = fallback; await loadPulse(repo, (p) => { last = p }); return last }
beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

it('shows the fallback when nothing can be fetched', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  expect(await load('me/site')).toEqual(fallback)
})
it('keeps build data when GitHub is rate-limited', async () => {
  vi.stubGlobal('fetch', vi.fn(async (u: string) => (u === '/pulse.json' ? json(build) : json({}, false))))
  expect(await load('me/site')).toEqual(fromBuild(build))
})
it('makes no GitHub request without a repo, and one per hour with it', async () => {
  const f = vi.fn(async (u: string) => json(u === '/pulse.json' ? build : []))
  vi.stubGlobal('fetch', f)
  await load(''); expect(f).toHaveBeenCalledTimes(1)
  await load('me/site'); await load('me/site')
  expect(f.mock.calls.filter(([u]) => u.includes('api.github.com'))).toHaveLength(1)
})
it('prefers a merged pull request over a push and ignores unmerged ones', () => {
  const at = '2026-12-27T00:00:00Z'
  const push = { type: 'PushEvent', created_at: at, payload: { head: '1234567890' } }
  const pr = (merged: boolean) => ({ type: 'PullRequestEvent', created_at: at, payload: { action: 'closed', pull_request: { title: 'Better forms', merged } } })
  expect(fromEvents([push, pr(true)], fallback).title).toBe('Better forms')
  expect(fromEvents([push, pr(false)], fallback).detail).toBe('Last push 1234567')
})
