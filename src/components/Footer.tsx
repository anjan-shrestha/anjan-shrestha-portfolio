import type { ReactNode } from 'react'
import { effects, pages, projects, route, site } from '../content'
import { breakdown, copyEmail, goTo, paletteOpen } from '../lib/actions'
import { reducedNow, usePrefs } from '../lib/preferences'
import { play } from '../lib/sound'
import { LocalTime } from './Contact'
import { Icon } from './Icon'
import { Reveal } from './Reveal'

const item = 'inline-flex min-h-9 items-center gap-1.5 text-left hover:text-accent'
const Column = ({ title, children }: { title: string; children: ReactNode }) => <div><h2 className="mb-3 text-[1rem]">{title}</h2><ul className="grid justify-items-start">{children}</ul></div>

export function Footer() {
  const { view } = usePrefs()
  const full = route.home && view === 'creative'
  const jump = (id: string) => (e: { preventDefault: () => void }) => { if (!route.home) return; e.preventDefault(); play('tap'); goTo(id) }
  const sections = ['Projects', ...(effects.lab && view === 'creative' ? ['Lab'] : []), 'Experience', 'Contact']
  const out = (href: string, label: string) => <li><a className={item} href={href} target="_blank" rel="noreferrer">{label}<Icon name="arrow" size={15} /></a></li>
  return (
    <footer className="no-print border-t border-line bg-card">
      <Reveal className="wrap grid grid-cols-2 gap-x-6 gap-y-10 pt-14 pb-12 sm:gap-x-10 lg:grid-cols-[1.7fr_1fr_1.3fr_1fr] lg:pt-20">
        <div className="max-lg:col-span-2">
          <p className="text-[1.7rem] leading-tight font-semibold tracking-[-0.03em] text-ink">{site.name}</p>
          <p className="mt-1">{site.role}</p>
          <p className="mt-5 flex items-center gap-3 text-ink"><span className="live-dot ml-1" />{site.status}</p>
          <a className="btn mt-6" href={site.cv} download><Icon name="file" />Download resume</a>
        </div>
        <Column title="Explore">
          {sections.map((s) => <li key={s}><a className={item} href={`/#${s.toLowerCase()}`} onClick={jump(s.toLowerCase())}>{s}</a></li>)}
          {pages.map((p) => <li key={p.slug}><a className={item} href={`/${p.slug}/`}>{p.title}</a></li>)}
        </Column>
        <Column title="Projects">
          {projects.map((p) => <li key={p.id}>{full ? <button type="button" className={item} onClick={() => { play('open'); breakdown.set(p.name) }}>{p.name}</button> : <a className={item} href="/#projects" onClick={jump('projects')}>{p.name}</a>}</li>)}
        </Column>
        <Column title="Connect">
          <li><button type="button" className={item} onClick={() => void copyEmail()}>Copy email</button></li>
          {out(site.github, 'GitHub')}
          {site.linkedin && out(site.linkedin, 'LinkedIn')}
          <li><button type="button" className={item} onClick={() => paletteOpen.set(true)}>Command palette</button></li>
        </Column>
      </Reveal>
      <div className="border-t border-line"><div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-5 text-[0.93rem] max-sm:pb-20 sm:pr-32 min-[1500px]:pr-0">
        <p>© {new Date().getFullYear()} {site.name}</p>
        <p>{site.location}, <LocalTime /></p>
        <button type="button" className={item} onClick={() => { play('tap'); window.scrollTo({ top: 0, behavior: reducedNow() ? 'auto' : 'smooth' }) }}><Icon name="up" size={17} />Back to top</button>
      </div></div>
    </footer>
  )
}
