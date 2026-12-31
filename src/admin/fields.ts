import { demoNames, mono, sans, themeNames, type Block, type Page, type Project, type Site } from '../schema'

export type Json = string | number | boolean | Json[] | { [k: string]: Json }
export type Field = { key: string; label: string; hint?: string; when?: (parent: Record<string, Json>) => boolean } & (
  | { kind: 'text' | 'area' | 'lines' | 'code' | 'bool' | 'color' | 'image' | 'pdf' | 'slug' }
  | { kind: 'select'; options: [value: string | number, label: string][] }
  | { kind: 'range'; min: number; max: number; step: number; unit?: string }
  | { kind: 'group'; fields: Field[]; fold?: boolean }
  | { kind: 'items'; fields: Field[]; one: string; title: string; make: () => unknown; extra?: { label: string; make: () => unknown }; copy?: (item: never) => unknown }
)
export type Section = { id: string; label: string; intro: string; fields: Field[] }

const t = (key: string, label: string, hint?: string): Field => ({ key, label, hint, kind: 'text' })
const area = (key: string, label: string, hint?: string): Field => ({ key, label, hint, kind: 'area' })
const lines = (key: string, label: string, hint = 'One per line'): Field => ({ key, label, hint, kind: 'lines' })
const bool = (key: string, label: string, hint?: string): Field => ({ key, label, hint, kind: 'bool' })
const opts = (a: string[]): [string, string][] => a.map((x) => [x, x])

export const newProject = (): Project => ({
  id: `project-${Math.random().toString(36).slice(2, 9)}`, name: '', client: '', category: '', summary: '', role: '', stack: [], live: '', repo: '', image: '', features: [], illustration: 'none',
  breakdown: { problem: '', architecture: '', challenge: '', impact: '' }, flow: [], tradeoff: { title: '', before: '', after: '', why: '' },
  dates: '', company: '', overview: '', contributions: [],
})
const newPage = (): Page => ({ slug: '', title: '', intro: '', published: false, inNav: true, blocks: [{ type: 'text', text: '', url: '' }] })
/** A case study with its headings in place, ready to fill in. */
const newCaseStudy = (): Page => ({ ...newPage(), title: 'Case study', slug: 'case-study', blocks: ['The problem', 'What I built', 'The result'].flatMap((text): Block[] => [{ type: 'heading', text, url: '' }, { type: 'text', text: '', url: '' }]) })
const isType = (...types: Block['type'][]) => (p: Record<string, Json>) => types.includes(p.type as Block['type'])

export const sections: Section[] = [
  { id: 'profile', label: 'Profile', intro: 'Who you are and how people reach you.', fields: [
    { key: 'profile', label: 'You', kind: 'group', fields: [
      t('name', 'Name'), t('role', 'Role'), area('headline', 'Headline', 'Follows your name at the top of the page, in the same size'), area('tagline', 'What you do, in one sentence', 'The line under the headline'), area('bio', 'Longer bio', 'Used by the chat assistant'), t('status', 'Availability line', 'Shown in the footer and Recruiter view'), t('location', 'Location'),
      t('email', 'Email'), t('github', 'GitHub link'), t('linkedin', 'LinkedIn link', 'Leave empty to hide it everywhere'), t('instagram', 'Instagram link', 'For example https://www.instagram.com/yourname. Leave empty to hide it'), { key: 'cv', label: 'Resume PDF', kind: 'pdf', hint: 'Everything in this file becomes public' },
    ] },
    { key: 'hero', label: 'Top of the page', kind: 'group', fold: true, fields: [t('greeting', 'Greeting'), t('subtitle', 'Roles line', 'Separate roles with |'), lines('phrases', 'Typed phrases', 'One per line. They type, pause, delete and rotate'), lines('keywords', 'Floating keywords'), t('primary', 'Main button'), t('secondary', 'Chat button')] },
    { key: 'focus', label: 'Current focus', kind: 'group', fields: [t('title', 'Title'), area('text', 'Text')] },
    { key: 'facts', label: 'Key facts in Recruiter view', kind: 'items', one: 'fact', title: 'label', make: () => ({ value: '', label: '' }), fields: [t('value', 'Value'), t('label', 'Label')] },
    { key: 'story', label: 'Scroll story', kind: 'group', fold: true, fields: [t('title', 'Title'), area('intro', 'What this is about', 'Say which real project the visitor is about to follow, and your part in it'), t('project', 'Linked project', 'Exact name of a featured project. Adds a button to its project page'), { key: 'steps', label: 'Steps', kind: 'items', one: 'step', title: 'title', make: () => ({ title: '', text: '', tech: [] }), fields: [t('title', 'Title'), area('text', 'Text', 'One sentence: what happens at this stage'), lines('tech', 'Built with', 'One per line. Logos appear by themselves')] }] },
    { key: 'headings', label: 'Section titles', kind: 'group', fold: true, fields: [t('projects', 'Projects title'), area('projectsIntro', 'Projects introduction'), t('playground', 'Playground title'), area('playgroundIntro', 'Playground introduction'), t('lab', 'Lab'), area('labIntro', 'Lab introduction'), t('experience', 'Experience'), t('contact', 'Contact')] },
    { key: 'seo', label: 'Search and sharing', kind: 'group', fold: true, fields: [t('title', 'Browser title', 'About 55 characters. Start with your name'), area('description', 'Description in search results', 'About 155 characters'), lines('keywords', 'Search keywords', 'Names and phrases people search for, one per line'), t('url', 'Website address', 'The main address, such as https://www.anjanshrestha1.com.np')] },
  ] },
  { id: 'projects', label: 'Projects', intro: 'The first projects get large cards. More work is the short list below them.', fields: [
    { key: 'projects', label: 'Featured projects', kind: 'items', one: 'project', title: 'name', make: newProject, copy: (p: Project) => ({ ...p, id: newProject().id, name: `${p.name} copy` }), fields: [
      t('name', 'Name'), t('id', 'Project id', 'Lowercase letters, numbers and dashes. Screenshots go in the folder public/projects/<this id>/'), t('client', 'Client'), t('category', 'Category', 'Becomes a filter button. Suggested: Web Applications, Enterprise Applications, Banking Systems, AI Projects, Personal Projects'), area('summary', 'One-sentence summary'), t('role', 'Your part', 'A short line, such as Led development'),
      t('dates', 'When', 'For example 2024, or Aug 2023 to Apr 2025. Puts the project under those years on the experience timeline'), t('company', 'Built at', 'The company name exactly as written in Experience. Lists the project under that job'),
      area('overview', 'Full description', 'Shown at the top of the project page. Say what it is, who uses it and why it matters. Leave a blank line between paragraphs'),
      lines('contributions', 'What I did', 'One per line. Shown as numbered steps on the project page and in the popup'), lines('features', 'Key features'), lines('stack', 'Tech stack'),
      { key: 'image', label: 'Screenshot', kind: 'image', hint: 'Replaces the illustration. For several screenshots, put files in public/projects/<project id>/ instead (see public/projects/README.md)' },
      { key: 'illustration', label: 'Illustration', kind: 'select', when: (p) => !p.image, options: [['none', 'None'], ['forms', 'Paper to form'], ['ims', 'Rising chart'], ['broker', 'One to many'], ['core', 'Record review']] },
      t('live', 'Live link'), t('repo', 'Code link', 'Empty shows "Private client code"'),
      { key: 'breakdown', label: 'Engineering breakdown', kind: 'group', fold: true, fields: [area('problem', 'The problem'), area('architecture', 'Architecture and stack'), area('challenge', 'Key technical challenge'), area('impact', 'Impact')] },
      { key: 'flow', label: 'System flow', kind: 'items', one: 'step', title: 'title', make: () => ({ title: '', detail: '' }), fields: [t('title', 'Step'), t('detail', 'Detail')] },
      { key: 'tradeoff', label: 'Trade-off', kind: 'group', fold: true, fields: [t('title', 'Title', 'Leave empty to hide this tab'), area('why', 'Explanation'), { key: 'before', label: 'Code before', kind: 'code' }, { key: 'after', label: 'Code after', kind: 'code' }] },
    ] },
    { key: 'moreWork', label: 'More work', kind: 'items', one: 'entry', title: 'name', make: () => ({ name: '', text: '', live: '', image: '' }), fields: [t('name', 'Name'), area('text', 'Description'), t('live', 'Link'), { key: 'image', label: 'Image', kind: 'image' }] },
  ] },
  { id: 'skills', label: 'Skills', intro: 'Your stack, and the logos that scroll under the hero.', fields: [
    { key: 'stack', label: 'Skill groups', kind: 'items', one: 'group', title: 'group', make: () => ({ group: '', items: [] }), fields: [t('group', 'Group name'), lines('items', 'Skills', 'One per line. Well-known names get their logo by themselves')] },
    lines('ticker', 'Scrolling logos', 'One technology per line. A name without a known logo shows as text'),
  ] },
  { id: 'experience', label: 'Experience', intro: 'Jobs, education and training.', fields: [
    { key: 'experience', label: 'Jobs', kind: 'items', one: 'job', title: 'role', make: () => ({ role: '', company: '', dates: '', location: '', summary: '', tech: [], points: [] }), fields: [t('role', 'Role'), t('company', 'Company'), t('location', 'Place', 'For example Kathmandu, Nepal'), t('dates', 'Dates', 'Write it like Apr 2025 to present. The year, length of time and the total on the site come from this'), area('summary', 'One-line summary', 'Shown above the list of what you did'), lines('points', 'What you did'), lines('tech', 'Technologies used', 'One per line. Logos appear by themselves')] },
    { key: 'education', label: 'Education and training', kind: 'items', one: 'entry', title: 'name', make: () => ({ name: '', place: '', dates: '' }), fields: [t('name', 'Name'), t('place', 'Place'), t('dates', 'Dates')] },
  ] },
  { id: 'lab', label: 'Lab', intro: 'Small working demos of your real projects. Choose a demo, link it to a project, and say what it proves about your work.', fields: [
    { key: 'lab', label: 'Demos', kind: 'items', one: 'demo', title: 'title', make: () => ({ demo: 'kyc', project: '', title: '', text: '', points: [] }), fields: [
      { key: 'demo', label: 'Demo', kind: 'select', options: Object.entries(demoNames) }, t('title', 'Title'), area('text', 'What to try', 'One or two sentences telling the visitor what to do'),
      t('project', 'Linked project', 'Exact name of a featured project'), lines('points', 'What it shows', 'One per line. What you built in the real project that works this way'),
    ] },
  ] },
  { id: 'contact', label: 'Contact', intro: 'The contact form. Messages arrive at the email in your profile.', fields: [
    { key: 'contact', label: 'Contact form', kind: 'group', fields: [area('intro', 'Introduction'), lines('topics', 'Reasons to choose from'), area('thanks', 'Message after sending'), t('timeZone', 'Your time zone', 'Shows your local time beside the form. For example: Asia/Kathmandu')] },
  ] },
  { id: 'pages', label: 'Pages', intro: 'Extra pages, such as a blog post or case study. Unpublished pages appear only in this preview.', fields: [
    { key: 'pages', label: 'Pages', kind: 'items', one: 'page', title: 'title', make: newPage, extra: { label: 'Add case study', make: newCaseStudy }, copy: (p: Page) => ({ ...p, title: `${p.title} copy`, slug: `${p.slug}-copy`, published: false }), fields: [
      t('title', 'Title'), { key: 'slug', label: 'Address', kind: 'slug' }, area('intro', 'Introduction'), bool('published', 'Published'), bool('inNav', 'Show in the top menu', 'The first three fit on desktop. All pages are linked in the footer'),
      { key: 'blocks', label: 'Content', kind: 'items', one: 'block', title: 'text', make: () => ({ type: 'text', text: '', url: '' }), fields: [
        { key: 'type', label: 'Type', kind: 'select', options: [['text', 'Text'], ['heading', 'Heading'], ['list', 'List'], ['image', 'Image'], ['quote', 'Quote'], ['code', 'Code'], ['button', 'Button']] },
        { ...area('text', 'Text', 'Leave a blank line between paragraphs'), when: isType('text') }, { ...t('text', 'Heading'), when: isType('heading') }, { ...area('text', 'List', 'One item per line'), when: isType('list') },
        { ...area('text', 'Quote'), when: isType('quote') }, { key: 'text', label: 'Code', kind: 'code', when: isType('code') }, { ...t('text', 'Button label'), when: isType('button') },
        { key: 'url', label: 'Image', kind: 'image', when: isType('image') }, { ...t('text', 'Image description', 'Read aloud to people who cannot see it'), when: isType('image') }, { ...t('url', 'Link'), when: isType('button') },
      ] },
    ] },
  ] },
  { id: 'layout', label: 'Layout', intro: 'Changes the look of the whole site at once: the homepage, project pages, experience and contact. Your content stays the same.', fields: [] },
  { id: 'design', label: 'Design', intro: 'Fonts, colors and corners. Visitors can still switch between the two themes.', fields: [
    { key: 'design', label: 'Fonts and shape', kind: 'group', fields: [
      { key: 'fonts', label: '', kind: 'group', fields: [
        { key: 'heading', label: 'Heading font', kind: 'select', options: opts(sans) }, { key: 'body', label: 'Text font', kind: 'select', options: opts(sans) }, { key: 'mono', label: 'Code font', kind: 'select', options: opts(mono) },
      ] },
      { key: 'headingWeight', label: 'Heading weight', kind: 'range', min: 400, max: 800, step: 50 }, { key: 'radius', label: 'Corner roundness', kind: 'range', min: 0, max: 32, step: 2, unit: 'px' },
      { key: 'defaultTheme', label: 'Theme for new visitors', kind: 'select', options: themeNames.map((n) => [n, n[0].toUpperCase() + n.slice(1)]) },
    ] },
  ] },
  { id: 'effects', label: 'Effects', intro: 'Animation and visual effects. Visitors who ask for reduced motion always get the calm version.', fields: [
    { key: 'effects', label: 'Animation', kind: 'group', fields: [
      { key: 'speed', label: 'Animation speed', kind: 'range', min: 0.5, max: 2, step: 0.1, unit: '×' }, bool('headline', 'Name and description animate in'), bool('reveal', 'Sections slide and fade in while scrolling'), bool('marquee', 'Scrolling logos'),
      { key: 'marqueeSeconds', label: 'Time for one full scroll', kind: 'range', min: 15, max: 120, step: 5, unit: 's', when: (p) => !!p.marquee },
      bool('avatar3d', '3D avatar', 'Off shows a still picture and loads faster'), { ...bool('avatarDock', 'Avatar follows in the corner'), when: (p) => !!p.avatar3d },
    ] },
    { key: 'effects', label: 'Visual effects', kind: 'group', fields: [
      { key: 'background', label: 'Background texture', kind: 'select', options: [['dots', 'Dots'], ['grid', 'Grid lines'], ['none', 'Plain']] }, { key: 'glow', label: 'Glow strength', kind: 'range', min: 0, max: 60, step: 2, unit: '%' },
      bool('navPalette', 'Ctrl K button in the menu bar', 'The shortcut itself always works'), bool('navRecruiter', 'Recruiter view button in the menu bar', 'You can always share it with /?view=recruiter'), bool('spotlight', 'Card borders light up under the cursor'), bool('glass', 'Glass effect on menu and messages'), bool('story', 'Scroll story'), bool('lab', 'Lab section'), bool('playground', 'Playground games section'),
    ] },
    { key: 'effects', label: 'Sound', kind: 'group', fields: [
      { key: 'soundStyle', label: 'Sound style', kind: 'select', hint: 'Visitors turn sound on themselves, with the speaker button', options: [['soft', 'Soft'], ['glass', 'Glass bells'], ['arcade', 'Arcade']] },
      { key: 'volume', label: 'Volume', kind: 'range', min: 0, max: 2, step: 0.1, unit: '×' },
    ] },
  ] },
  { id: 'chat', label: 'Chat assistant', intro: 'Answers visitor questions using the content of this site.', fields: [
    { key: 'chat', label: 'Assistant', kind: 'group', fields: [
      bool('enabled', 'Show the assistant'), t('title', 'Title'), area('greeting', 'First message'), lines('suggestions', 'Suggested questions'),
      area('notes', 'Extra facts it may share', 'These become public. For example: notice period, preferred work type, or time zone'),
    ] },
  ] },
]
export const get = (o: unknown, path: (string | number)[]) => path.reduce<unknown>((v, k) => (v as Record<string | number, unknown>)?.[k], o)
export function set<T>(o: T, [k, ...rest]: (string | number)[], value: unknown): T {
  if (k === undefined) return value as T
  const copy = (Array.isArray(o) ? [...o] : { ...o }) as Record<string | number, unknown>
  copy[k] = set(copy[k], rest, value)
  return copy as T
}
export type SiteData = Site
