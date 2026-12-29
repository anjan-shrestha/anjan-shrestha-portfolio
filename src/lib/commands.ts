import { effects, pages, site } from '../content'
import { copyEmail, goTo, limeFlash, printResume, showToast } from './actions'
import { getPrefs, reducedNow, setPrefs, themes, type Theme } from './preferences'

export type Command = { id: string; label: string; group: string; keywords?: string; hidden?: boolean; run: () => void }

const open = (url: string) => window.open(url, '_blank', 'noopener')
const roasts = [
  'This site ships a 3D head to say "hire me". A PDF was right there.',
  'Three themes, and you will still pick dark.',
  'A command palette on a one-page site. Scrolling was too easy.',
]
let roast = 0

export function getCommands(): Command[] {
  const { view, sound, theme } = getPrefs()
  const recruiter = view === 'recruiter'
  const jump = (id: string, label: string): Command => ({ id: `go-${id}`, label, group: 'Go to', run: () => goTo(id) })
  return [
    jump('projects', 'Projects'),
    ...(recruiter || !effects.playground ? [] : [jump('playground', 'Playground')]),
    ...(recruiter || !effects.lab ? [] : [jump('lab', 'Lab')]),
    jump('experience', 'Experience'),
    jump('contact', 'Contact'),
    ...pages.map((p): Command => ({ id: `page-${p.slug}`, label: p.title, group: 'Pages', run: () => location.assign(`/${p.slug}`) })),
    { id: 'copy', label: 'Copy email', group: 'Actions', keywords: 'contact mail', run: () => void copyEmail() },
    { id: 'github', label: 'Open GitHub', group: 'Actions', keywords: 'code', run: () => open(site.github) },
    ...(site.linkedin ? [{ id: 'linkedin', label: 'Open LinkedIn', group: 'Actions', run: () => open(site.linkedin) }] : []),
    { id: 'cv', label: 'Open resume PDF', group: 'Actions', keywords: 'cv download', run: () => open(site.cv) },
    { id: 'print', label: 'Print resume view', group: 'Actions', keywords: 'cv paper', run: printResume },
    { id: 'view', label: recruiter ? 'Switch to Creative view' : 'Switch to Recruiter view', group: 'Settings', keywords: 'lens mode', run: () => setPrefs({ view: recruiter ? 'creative' : 'recruiter' }) },
    ...themes.filter((t) => t !== theme).map((t: Theme): Command => ({ id: `theme-${t}`, label: `Use ${t} theme`, group: 'Settings', keywords: 'color mode', run: () => setPrefs({ theme: t }) })),
    { id: 'motion', label: reducedNow() ? 'Turn motion on' : 'Reduce motion', group: 'Settings', keywords: 'animation accessibility', run: () => setPrefs({ motion: reducedNow() ? 'full' : 'reduce' }) },
    { id: 'sound', label: sound ? 'Turn sound off' : 'Turn sound on', group: 'Settings', keywords: 'audio mute', run: () => setPrefs({ sound: !sound }) },
    { id: 'lime', label: 'lime', group: 'Secret', hidden: true, run: limeFlash },
    { id: 'roast', label: 'roast', group: 'Secret', hidden: true, run: () => showToast(roasts[roast++ % roasts.length]) },
    { id: 'stack', label: 'stack', group: 'Secret', hidden: true, run: () => open(site.repo ? `https://github.com/${site.repo}` : site.github) },
  ]
}

export function filterCommands(commands: Command[], query: string) {
  const q = query.trim().toLowerCase()
  return commands.filter((c) => (c.hidden ? q === c.id : !q || `${c.label} ${c.keywords ?? ''}`.toLowerCase().includes(q)))
}

