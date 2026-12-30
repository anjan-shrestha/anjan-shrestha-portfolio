import { applyPreset, original, presets } from '../admin/presets'
import { afterEach, expect, it, vi } from 'vitest'
import raw from '../../content/site.json'
import { clean, themeNames, validate, withDefaults, type Site } from '../schema'
import { Conflict, extractUploads, publishToGitHub } from '../admin/publish'
import { set } from '../admin/fields'
import { contrast, designCss, onColor } from './design'

const site = raw as Site
const page = (slug: string) => ({ slug, title: 'Notes', intro: '', published: true, inNav: true, blocks: [] })
afterEach(() => vi.unstubAllGlobals())

it('blocks unsafe links, clashing addresses and bad colors', () => {
  const check = (s: Site) => validate(s).join()
  expect(check(set(site, ['projects', 0, 'live'], 'javascript:alert(1)'))).toContain('live link')
  expect(check(set(site, ['profile', 'github'], '//evil.test'))).toContain('GitHub link')
  expect(check({ ...site, pages: [page('admin')] })).toContain('used by the site')
  expect(check({ ...site, pages: [page('a'), page('a')] })).toContain('already uses')
  expect(check({ ...site, pages: [page('../x')] })).toContain('can use only')
  expect(check(set(site, ['design', 'colors', 'dark', 'page'], 'red;}'))).toContain('color is not valid')
  expect(validate({ ...site, pages: [page('notes')] })).toEqual([])
})
it('updates without changing the original', () => {
  const next = set(site, ['projects', 1, 'name'], 'X')
  expect(next.projects[1].name).toBe('X'); expect(site.projects[1].name).not.toBe('X'); expect(next.projects[0]).toBe(site.projects[0])
})
it('turns pasted files into upload paths once', () => {
  const img = 'data:image/webp;base64,AAAA'
  const out = extractUploads(set(set(site, ['projects', 0, 'image'], img), ['moreWork', 0, 'image'], img))
  expect(out.files).toHaveLength(1)
  expect(out.site.projects[0].image).toBe(`/uploads/${out.files[0].path}`)
})
it('keeps button text readable and writes theme colors', () => {
  expect(onColor('#84cc16')).toBe('#0e100f'); expect(onColor('#1d3a8a')).toBe('#ffffff')
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
  expect(designCss(site.design, site.effects)).toContain("[data-theme='dark']{--page:#000000")
})
it('commits everything at once, and refuses when the live file moved', async () => {
  const calls: [string, string, { force?: boolean }?][] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, o: RequestInit) => {
    const path = url.split('/me/site')[1]
    calls.push([o.method!, path, o.body ? JSON.parse(o.body as string) : undefined])
    return Response.json(path.startsWith('/git/ref/') ? { object: { sha: 'head' } } : path.startsWith('/git/commits/') ? { tree: { sha: 't' } } : { sha: 'live' })
  }))
  const c = { repo: 'me/site', branch: 'main', token: 'x' }
  await expect(publishToGitHub(c, site, [], 'older')).rejects.toBeInstanceOf(Conflict)
  expect(calls.some(([m]) => m !== 'GET')).toBe(false)
  await publishToGitHub(c, site, [{ path: 'a.webp', base64: 'AAAA' }], 'live')
  expect(calls.filter(([m]) => m === 'PATCH')).toHaveLength(1)
  expect(calls.at(-1)![2]!.force).toBe(false)
})

it('keeps every accent preset readable in every theme', () => {
  for (const p of presets) { const c = applyPreset(original, p); for (const t of themeNames) for (const bg of ['page', 'card'] as const) expect(contrast(c[t].accent, c[t][bg]), `${p.name} ${t} ${bg}`).toBeGreaterThan(4.5) }
})
it('opens drafts and backups made before newer settings existed', () => {
  const old = structuredClone(site) as unknown as { lab?: unknown; contact?: unknown; effects: Partial<Site['effects']> }
  delete old.lab; delete old.contact; delete old.effects.reveal; delete old.effects.volume
  const next = withDefaults(old as unknown as Site, site)
  expect(validate(clean(next))).toEqual([]); expect(next.effects.reveal).toBe(true); expect(next.lab.length).toBeGreaterThan(0)
})
it('flags a demo linked to a project that does not exist', () => {
  expect(validate(set(site, ['lab', 0, 'project'], 'Nope')).join()).toContain('no featured project')
})

it('turns an old three-theme draft into two themes, keeping the Ultra colors as dark', () => {
  const ultra = { ...site.design.colors.dark, page: '#010101' }
  const old = { ...site, design: { ...site.design, colors: { ...site.design.colors, dark: { ...site.design.colors.dark, page: '#222222' }, ultra } } }
  const next = withDefaults(old as unknown as Site, site)
  expect(Object.keys(next.design.colors).sort()).toEqual(['dark', 'light'])
  expect(next.design.colors.dark.page).toBe('#010101')
})
