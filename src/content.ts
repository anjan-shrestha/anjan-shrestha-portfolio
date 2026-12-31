import raw from '../content/site.json'
import { sections, withDefaults, type Layout, type Section, type Site } from './schema'
export type { Project, FlowStep, Page, Block, LabDemo, Job } from './schema'

import { DRAFT_KEY } from './content-keys'
const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)

/** The CMS shows unpublished edits by loading this site in a frame with ?preview. */
function readDraft(): Site | null {
  if (!params.has('preview') || window.parent === window) return null
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null')?.data ?? null } catch { return null }
}
const draft = readDraft()
export const isPreview = params.has('preview')
export const data = draft ? withDefaults(draft, raw as Site) : (raw as Site)

export const { profile: site, hero, headings, facts, ticker, projects, moreWork, experience, stack, story, lab, contact, focus, education, design, effects } = data
export const pages = data.pages.filter((p) => p.published || isPreview)
/** The layout chosen in the editor. It changes the look of the whole site, not just the homepage. */
export const layout: Layout = data.design.layout ?? 'classic'
/** The layout that is live. The server always draws this one, so the editor's preview starts from it too. */
export const publishedLayout: Layout = (raw as Site).design.layout ?? 'classic'
/** Which page a visitor is on. The server passes the address; in the editor's preview it can also come from ?page=. */
const open = (s: string): s is Section => (sections as readonly string[]).includes(s) && (s !== 'playground' || effects.playground) && (s !== 'lab' || effects.lab)
/** A project page lives at /projects/<id>. */
const projectFor = (slug: string) => (slug.startsWith('projects/') ? projects.find((p) => p.id === slug.slice('projects/'.length)) : undefined)
export const routeFor = (slug: string) => ({ home: !slug, page: pages.find((p) => p.slug === slug), section: open(slug) ? slug : undefined, project: projectFor(slug) })
export type Route = ReturnType<typeof routeFor>
export const previewPage = params.get('page')
