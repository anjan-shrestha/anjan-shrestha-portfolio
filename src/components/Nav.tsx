import Link from 'next/link'
import { useEffect, useState } from 'react'
import { effects, pages, site } from '../content'
import { useRoute } from '../route'
import { setPrefs, usePrefs } from '../lib/preferences'
import { paletteOpen } from '../lib/actions'
import { play } from '../lib/sound'
import { Icon } from './Icon'
import { ResumeButton } from './ResumeButton'
import { DisplayMenu, DisplayOptions, MuteButton } from './DisplayMenu'

const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgent)

function ViewToggle() {
  const recruiter = usePrefs().view === 'recruiter'
  // Visitors who arrive in Recruiter view always get a way back.
  if (!effects.navRecruiter && !recruiter) return null
  return (
    <button type="button" className="icon-btn !flex !w-auto items-center gap-2 px-2.5 text-[0.92rem]" aria-pressed={recruiter}
      onClick={() => { play('select'); setPrefs({ view: recruiter ? 'creative' : 'recruiter' }) }}><Icon name="recruiter" />Recruiter view</button>
  )
}

export function Nav() {
  const route = useRoute()
  const { view } = usePrefs()
  const [open, setOpen] = useState(false)
  const links = ['Projects', ...(view === 'creative' && effects.playground ? ['Playground'] : []), ...(view === 'creative' && effects.lab ? ['Lab'] : []), 'Experience', 'Contact']

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])

  const pageLinks = pages.filter((p) => p.inNav).map((p) => <a key={p.slug} href={`/${p.slug}`} aria-current={route.page === p ? 'page' : undefined} className="rounded-lg px-2.5 py-2 text-[0.94rem] whitespace-nowrap hover:text-ink aria-[current]:text-accent">{p.title}</a>)
  const linkList = links.map((l) => {
    const id = l.toLowerCase()
    return <Link key={l} href={`/${id}`} aria-current={route.section === id ? 'page' : undefined} className="rounded-lg px-2.5 py-2 text-[0.94rem] hover:text-ink aria-[current]:text-accent" onClick={() => { setOpen(false); play('tap') }}>{l}</Link>
  })
  return (
    <header className="no-print fixed inset-x-0 top-3 z-40">
      <div className="glass mx-auto w-[min(540px,100%-2rem)] rounded-2xl min-[1180px]:w-fit">
        <div className="flex h-14 items-center gap-1 pr-2 pl-4">
          <a href="/" className="nav-name relative mr-auto flex items-center gap-2.5 font-semibold tracking-tight min-[1180px]:mr-6 whitespace-nowrap text-ink" onClick={(e) => { if (!route.home) return; e.preventDefault(); window.scrollTo({ top: 0 }) }}><span className="nav-face"><img src="/images/nav-portrait.webp" alt="" width={36} height={36} draggable={false} className="nav-dot size-9 shrink-0 rounded-full border border-line object-cover" /><span className="nav-peek" aria-hidden="true"><img src="/images/nav-peek.webp" alt="" width={112} height={112} draggable={false} /></span></span>{site.name}</a>
          <nav aria-label="Sections" className="mr-3 hidden min-[1180px]:flex">{linkList}{pageLinks.slice(0, 3)}</nav>
          {effects.navPalette && <button type="button" className="mx-1 hidden h-9 items-center rounded-lg border border-line px-2.5 font-mono text-[0.78rem] whitespace-nowrap hover:border-edge hover:text-ink sm:flex"
            aria-label="Open command palette" onClick={() => paletteOpen.set(true)}>{isMac ? '⌘ K' : 'Ctrl K'}</button>}
          <div className="hidden items-center min-[1180px]:flex"><ViewToggle /><DisplayMenu /></div>
          <MuteButton />
          <ResumeButton className="ml-1" />
          <button type="button" className="icon-btn min-[1180px]:!hidden" aria-label="Menu" aria-expanded={open} aria-controls="menu" onClick={() => { play(open ? 'close' : 'open'); setOpen(!open) }}><Icon name={open ? 'close' : 'menu'} /></button>
        </div>
        {open && (
          <div id="menu" className="border-t border-line p-3 min-[1180px]:hidden">
            <nav aria-label="Sections" className="grid text-ink">{linkList}{pageLinks}</nav>
            <div className="mt-2 border-t border-line px-2.5 pt-2"><DisplayOptions withSound /><div className="-ml-2.5"><ViewToggle /></div></div>
          </div>
        )}
      </div>
    </header>
  )
}
