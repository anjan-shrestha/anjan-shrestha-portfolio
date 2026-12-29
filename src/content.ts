import raw from '../content/site.json'
import { sections, withDefaults, type Section, type Site } from './schema'
export type { Project, FlowStep, Page, Block, LabDemo } from './schema'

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
/** Which page a visitor is on. The server passes the address; in the editor's preview it can also come from ?page=. */
const open = (s: string): s is Section => (sections as readonly string[]).includes(s) && (s !== 'playground' || effects.playground) && (s !== 'lab' || effects.lab)
export const routeFor = (slug: string) => ({ home: !slug, page: pages.find((p) => p.slug === slug), section: open(slug) ? slug : undefined })
export type Route = ReturnType<typeof routeFor>
export const previewPage = params.get('page')
