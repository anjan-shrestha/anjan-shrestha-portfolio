export type ThemeName = 'dark' | 'light'
export type Palette = { page: string; card: string; line: string; ink: string; body: string; accent: string; edge: string; fill: string }
export type FlowStep = { title: string; detail: string }
export type Project = {
  id: string; name: string; client: string; category: string; summary: string; role: string; stack: string[]
  live: string; repo: string; image: string; features: string[]; illustration: 'forms' | 'ims' | 'broker' | 'core' | 'none'
  breakdown: { problem: string; architecture: string; challenge: string; impact: string }
  flow: FlowStep[]
  tradeoff: { title: string; before: string; after: string; why: string }
  /** When it was built, e.g. "2024" or "Aug 2023 to Apr 2025". */
  dates: string
  /** The company it was built at, matching a company in Experience. Links the project to that job on the timeline. */
  company: string
  /** The full description at the top of the project page. Blank lines separate paragraphs. */
  overview: string
  /** What you did on it, one item each. */
  contributions: string[]
}
export type Block = { type: 'heading' | 'text' | 'list' | 'image' | 'quote' | 'code' | 'button'; text: string; url: string }
export type Page = { slug: string; title: string; intro: string; published: boolean; inNav: boolean; blocks: Block[] }
/** How the whole site is laid out. Each one uses the same content. */
export const layouts = ['classic', 'v2', 'editorial'] as const
export type Layout = (typeof layouts)[number]
export const layoutNames: Record<Layout, string> = { classic: 'Classic', v2: 'Portfolio v2', editorial: 'Editorial' }
export type Design = { layout: Layout; defaultTheme: ThemeName; colors: Record<ThemeName, Palette>; fonts: { heading: string; body: string; mono: string }; headingWeight: number; radius: number }
export type Effects = {
  background: 'dots' | 'grid' | 'none'; glow: number; speed: number; headline: boolean; spotlight: boolean; marquee: boolean
  marqueeSeconds: number; playground: boolean; avatar3d: boolean; avatarDock: boolean; story: boolean; lab: boolean; glass: boolean
  reveal: boolean; soundStyle: 'soft' | 'glass' | 'arcade'; volume: number
  navPalette: boolean; navRecruiter: boolean
}
export const demoNames = { kyc: 'Account opening flow', mapping: 'One form, several accounts', valuation: 'Live portfolio', builder: 'Form built from a list', cache: 'Shared cache' } as const
export type LabDemo = { demo: keyof typeof demoNames; project: string; title: string; text: string; points: string[] }
/** One job. */
export type Job = { role: string; company: string; dates: string; location?: string; summary?: string; tech?: string[]; points: string[] }
export type Hero = { greeting: string; subtitle: string; phrases: string[]; keywords: string[]; primary: string; secondary: string }
export type Site = {
  profile: { name: string; role: string; location: string; email: string; github: string; linkedin: string; instagram: string; repo: string; cv: string; status: string; headline: string; tagline: string; bio: string }
  seo: { title: string; description: string; keywords: string[]; url: string }
  hero: Hero
  headings: { projects: string; projectsIntro: string; playground: string; playgroundIntro: string; lab: string; labIntro: string; experience: string; contact: string }
  facts: { value: string; label: string }[]
  ticker: string[]
  projects: Project[]
  moreWork: { name: string; text: string; live: string; image: string }[]
  experience: Job[]
  stack: { group: string; items: string[] }[]
  focus: { title: string; text: string }
  education: { name: string; place: string; dates: string }[]
  pages: Page[]
  story: { title: string; intro: string; project: string; steps: { title: string; text: string; tech: string[] }[] }
  lab: LabDemo[]
  contact: { intro: string; topics: string[]; thanks: string; timeZone: string }
  chat: { enabled: boolean; title: string; greeting: string; suggestions: string[]; notes: string }
  design: Design
  effects: Effects
}

export const themeNames: ThemeName[] = ['dark', 'light']
export const sans = ['Geist', 'Bricolage Grotesque', 'Instrument Sans', 'Manrope', 'Onest', 'Sora', 'Space Grotesk', 'Unbounded']
export const mono = ['Geist Mono', 'JetBrains Mono']
/** The main pages of the site. Each one has its own address, e.g. /projects. */
export const sections = ['projects', 'playground', 'lab', 'experience', 'contact'] as const
export type Section = (typeof sections)[number]
const reserved = [...sections, 'admin', 'assets', 'images', 'models', 'uploads', '404', 'index']

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
/** Only link types that cannot run code. */
export const safeUrl = (u: string) => /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(u.trim())
export const isUpload = (u: string) => /^data:(image\/(webp|png|jpeg)|application\/pdf);base64,/.test(u)

/** Older drafts and backups had a third, Ultra theme. Its colors are now the dark theme. */
const legacyDesign = (d: Site['design']): Site['design'] => {
  const { ultra, ...colors } = d.colors as Site['design']['colors'] & { ultra?: Palette }
  return { ...d, layout: (layouts as readonly string[]).includes(d.layout) ? d.layout : 'classic', colors: ultra ? { ...colors, dark: ultra } : colors }
}

/** Fills in settings added after a draft or backup was made. */
export const withDefaults = (s: Site, base: Site): Site => ({
  ...base, ...s, design: legacyDesign(s.design ?? base.design), profile: { ...base.profile, ...s.profile }, effects: { ...base.effects, ...s.effects }, hero: { ...base.hero, ...s.hero }, seo: { ...base.seo, ...s.seo }, projects: (s.projects ?? base.projects).map((p) => ({ ...p, features: p.features ?? [], contributions: p.contributions ?? [], dates: p.dates ?? '', company: p.company ?? '', overview: p.overview ?? '' })), headings: { ...base.headings, ...s.headings }, story: { ...base.story, ...s.story }, contact: { ...base.contact, ...s.contact },
})
const zoneOk = (z: string) => { try { new Intl.DateTimeFormat('en', { timeZone: z }); return !!z } catch { return false } }

/** Drops blank lines and empty list entries before saving. */
export function clean(site: Site): Site {
  const lines = (a: string[]) => a.map((x) => x.trim()).filter(Boolean)
  return {
    ...site, ticker: lines(site.ticker), seo: { ...site.seo, keywords: lines(site.seo.keywords ?? []) }, hero: { ...site.hero, phrases: lines(site.hero.phrases), keywords: lines(site.hero.keywords) }, chat: { ...site.chat, suggestions: lines(site.chat.suggestions) },
    projects: site.projects.map((p) => ({ ...p, stack: lines(p.stack), features: lines(p.features ?? []), contributions: lines(p.contributions ?? []) })),
    experience: site.experience.map((e) => ({ ...e, tech: lines(e.tech ?? []), points: lines(e.points) })),
    stack: site.stack.map((g) => ({ ...g, items: lines(g.items) })),
    story: { ...site.story, steps: site.story.steps.map((s) => ({ ...s, tech: lines(s.tech ?? []) })) },
    lab: site.lab.map((d) => ({ ...d, points: lines(d.points) })), contact: { ...site.contact, topics: lines(site.contact.topics) },
  }
}

/** Returns problems that would break the site. An empty list means it is safe to publish. */
export function validate(s: Site): string[] {
  const out: string[] = []
  const need = (v: unknown, label: string) => { if (typeof v !== 'string' || !v.trim()) out.push(`${label} is empty`) }
  const link = (v: string, label: string) => { if (v && !safeUrl(v)) out.push(`${label} must start with https://, mailto: or /`) }
  const file = (v: string, label: string) => { if (v && !isUpload(v) && !safeUrl(v)) out.push(`${label} is not a valid file or link`) }
  need(s.profile.name, 'Your name'); if (s.seo.url && !/^https:\/\/[^\s/]+\.[^\s/]+\/?$/.test(s.seo.url)) out.push('Site address must look like https://www.example.com'); need(s.profile.headline, 'Headline'); need(s.seo.title, 'Browser title')
  if (!/^\S+@\S+\.\S+$/.test(s.profile.email)) out.push('Email address is not valid')
  link(s.profile.github, 'GitHub link'); link(s.profile.linkedin, 'LinkedIn link'); link(s.profile.instagram ?? '', 'Instagram link'); file(s.profile.cv, 'Resume')
  if (s.profile.repo && !/^[\w.-]+\/[\w.-]+$/.test(s.profile.repo)) out.push('Repository must look like owner/name')
  s.projects.forEach((p, i) => {
    const n = p.name || `Project ${i + 1}`
    need(p.name, `Project ${i + 1} name`); link(p.live, `${n}: live link`); link(p.repo, `${n}: code link`); file(p.image, `${n}: image`)
  })
  const ids = new Set<string>()
  s.projects.forEach((p, i) => {
    const n = p.name || `Project ${i + 1}`
    if (!p.id || slugify(p.id) !== p.id) out.push(`${n}: the project id can use only lowercase letters, numbers and dashes`)
    else if (ids.has(p.id)) out.push(`${n}: another project already uses the id "${p.id}"`)
    ids.add(p.id)
  })
  s.moreWork.forEach((m, i) => { need(m.name, `More work ${i + 1} name`); link(m.live, `${m.name}: live link`); file(m.image, `${m.name}: image`) })
  s.experience.forEach((e, i) => need(e.role, `Experience ${i + 1} role`))
  if (!(layouts as readonly string[]).includes(s.design.layout ?? 'classic')) out.push('Choose a layout')
  s.stack.forEach((g, i) => need(g.group, `Skill group ${i + 1} name`))
  const known = (name: string, label: string) => { if (name && !s.projects.some((p) => p.name === name)) out.push(`${label}: there is no featured project called "${name}"`) }
  known(s.story.project, 'Scroll story')
  s.lab.forEach((d, i) => { need(d.title, `Lab demo ${i + 1} title`); known(d.project, d.title || `Lab demo ${i + 1}`); if (!(d.demo in demoNames)) out.push(`Lab demo ${i + 1}: choose a demo`) })
  if (!zoneOk(s.contact.timeZone)) out.push('Time zone must look like Asia/Kathmandu')
  const seen = new Set<string>()
  s.pages.forEach((p, i) => {
    const n = p.title || `Page ${i + 1}`
    need(p.title, `Page ${i + 1} title`)
    if (!p.slug || slugify(p.slug) !== p.slug) out.push(`${n}: address can use only lowercase letters, numbers and dashes`)
    else if (reserved.includes(p.slug)) out.push(`${n}: the address "${p.slug}" is used by the site`)
    else if (seen.has(p.slug)) out.push(`${n}: another page already uses the address "${p.slug}"`)
    seen.add(p.slug)
    p.blocks.forEach((b) => {
      if (b.type === 'button') { need(b.text, `${n}: button label`); need(b.url, `${n}: button link`); link(b.url, `${n}: button link`) }
      if (b.type === 'image') { need(b.url, `${n}: image`); file(b.url, `${n}: image`) }
    })
  })
  for (const t of themeNames) for (const [k, v] of Object.entries(s.design.colors[t])) if (!/^#[0-9a-f]{6}$/i.test(v)) out.push(`${t} theme: ${k} color is not valid`)
  for (const f of ['heading', 'body'] as const) if (!sans.includes(s.design.fonts[f])) out.push(`Unknown ${f} font`)
  if (!mono.includes(s.design.fonts.mono)) out.push('Unknown code font')
  return out
}
