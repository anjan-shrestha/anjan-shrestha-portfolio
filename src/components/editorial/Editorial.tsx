'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import '../../editorial.css'
import { contact, education, facts, focus, moreWork, projects, site, stack, type Route } from '../../content'
import { RouteContent } from '../../layouts/RouteContent'
import { LateExtras } from '../LateExtras'
import { useZoneTime } from '../../lib/clock'
import { copyEmail } from '../../lib/actions'
import { play } from '../../lib/sound'
import { ContactForm, channels } from '../Contact'
import { ExperienceTimeline } from '../ExperienceTimeline'
import { Icon } from '../Icon'
import { Logo } from '../Logo'
import { Presence } from '../Presence'
import { Preview } from '../Preview'
import { ThemeSwitch } from '../ThemeSwitch'
import { imagesFor } from '../../lib/projectImages'


const parts = [['about', 'About'], ['experience', 'Experience'], ['work', 'Work'], ['skills', 'Skills'], ['contact', 'Contact']] as const

/** Which part of the homepage is in view, for the sidebar. */
function useInView(on: boolean) {
  const [id, setId] = useState<string>('about')
  useEffect(() => {
    if (!on) return
    const seen = new Map<string, number>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0)
      const best = parts.map(([p]) => p).find((p) => (seen.get(p) ?? 0) > 0)
      if (best) setId(best)
    }, { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.01] })
    parts.forEach(([p]) => { const el = document.getElementById(p); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [on])
  return id
}

function Clock() {
  const now = useZoneTime(contact.timeZone)
  return <p className="font-mono text-[0.8rem]" suppressHydrationWarning>{site.location}{now && ` · ${now.time}`}</p>
}

function Sidebar({ route }: { route: Route }) {
  const current = useInView(route.home)
  const href = (id: string) => (route.home ? `#${id}` : id === 'experience' || id === 'contact' ? `/${id}` : id === 'work' ? '/projects' : `/#${id}`)
  const here = (id: string) => (route.home ? current === id : (id === 'work' && (route.section === 'projects' || !!route.project)) || route.section === id)
  const links = channels().filter((c) => !c.download)
  // The name is the page heading on the homepage. Other pages have their own.
  const Name = route.home ? 'h1' : 'p'
  return (
    <aside className="flex flex-col gap-8 px-5 pt-10 pb-6 sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:py-14 lg:pr-6 lg:pl-12">
      <div className="ed-rise">
        <a href="/" className="relative inline-block" aria-label={`${site.name}, home`}>
          <img src="/images/nav-portrait.webp" alt="" width={72} height={72} className="size-[4.5rem] rounded-2xl border border-line object-cover" />
          <Presence className="!size-4 !border-[3px]" />
        </a>
        <Name className="mt-5 font-[family-name:var(--font-head)] text-[clamp(2.2rem,4vw,2.9rem)] leading-[1] font-semibold tracking-[-0.03em] text-ink">{site.name}</Name>
        <p className="mt-2 text-[1.1rem] text-ink">{site.role}</p>
        <p className="mt-4 max-w-[34ch]">{site.tagline}</p>
      </div>
      <nav aria-label="Sections" className="ed-nav ed-rise max-lg:hidden" style={{ animationDelay: '0.08s' }}>
        <ul>{parts.map(([id, label]) => <li key={id}><a href={href(id)} aria-current={here(id) ? 'true' : undefined} className="text-[0.82rem] font-semibold tracking-[0.16em] uppercase">{label}</a></li>)}</ul>
      </nav>
      <div className="ed-rise mt-auto grid gap-4" style={{ animationDelay: '0.16s' }}>
        <p className="inline-flex w-fit items-center gap-2 rounded-full border border-line px-3 py-1 text-[0.86rem] text-ink"><span className="live-dot !bg-[#22c55e]" />{site.status}</p>
        <div className="flex flex-wrap items-center gap-1">
          {links.map((c) => <a key={c.label} href={c.href} target="_blank" rel="noreferrer" className="icon-btn" aria-label={c.label}><Icon name={c.icon} /></a>)}
          <ThemeSwitch />
          <a href={site.cv} download className="btn btn-fill ml-1 !min-h-10 !px-4">Resume</a>
        </div>
        <Clock />
      </div>
    </aside>
  )
}

/** On phones the sidebar menu becomes a bar that stays at the top. */
function PhoneBar({ route }: { route: Route }) {
  const href = (id: string) => (route.home ? `#${id}` : id === 'work' ? '/projects' : id === 'about' ? '/' : `/${id}`)
  return (
    <nav aria-label="Sections" className="glass sticky top-0 z-30 flex gap-1 overflow-x-auto border-b border-line px-4 py-2 lg:hidden">
      {parts.map(([id, label]) => <a key={id} href={href(id)} className="rounded-full px-3 py-1.5 text-[0.9rem] whitespace-nowrap hover:bg-raise hover:text-ink">{label}</a>)}
    </nav>
  )
}

function Title({ n, children, id }: { n: number; id: string; children: React.ReactNode }) {
  return <h2 id={`${id}-title`} className="mb-8 flex items-baseline gap-3 text-[clamp(1.6rem,3vw,2.1rem)] leading-tight font-semibold"><span className="ed-num">{String(n).padStart(2, '0')}</span>{children}</h2>
}

function Home() {
  const links = channels()
  return (
    <div className="grid gap-24 px-5 pt-6 pb-20 sm:px-10 lg:py-16 lg:pr-12">
      <section id="about" aria-labelledby="about-title" className="scroll-mt-16">
        <Title n={1} id="about">About</Title>
        <div className="grid max-w-[64ch] gap-4 text-[1.1rem]">
          <p className="text-[1.3rem] leading-snug text-ink">{site.headline}</p>
          <p>{site.bio}</p>
          {focus.text && <p><span className="font-semibold text-ink">{focus.title}.</span> {focus.text}</p>}
        </div>
        {facts.length > 0 && <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
          {facts.slice(0, 4).map((f) => <div key={f.label} className="flex flex-col-reverse justify-end gap-2 bg-card p-5"><dt className="text-[0.88rem]">{f.label}</dt><dd className="font-[family-name:var(--font-head)] text-[1.9rem] leading-none font-semibold text-ink">{f.value}</dd></div>)}
        </dl>}
      </section>

      <section id="experience" aria-labelledby="experience-title" className="scroll-mt-16">
        <Title n={2} id="experience">Experience</Title>
        <ExperienceTimeline />
      </section>

      <section id="work" aria-labelledby="work-title" className="scroll-mt-16">
        <Title n={3} id="work">Selected work</Title>
        <ul className="-mx-4 grid gap-2">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`} className="ed-row group grid gap-5 rounded-2xl border border-transparent p-4 sm:grid-cols-[11rem_1fr]">
                <div className="overflow-hidden rounded-xl border border-line bg-raise max-sm:hidden"><Preview project={p} image={imagesFor(p.id, p.image)[0]?.src} size="card" /></div>
                <div className="min-w-0">
                  <p className="font-mono text-[0.78rem] tracking-wider uppercase">{[p.category, p.dates].filter(Boolean).join(' · ')}</p>
                  <h3 className="mt-1 flex items-center gap-2 text-[1.3rem] leading-tight font-semibold group-hover:text-accent">{p.name}<span className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"><Icon name="arrow" size={17} /></span></h3>
                  <p className="mt-2">{p.summary}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">{p.stack.slice(0, 5).map((s) => <li key={s} className="rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-2.5 py-0.5 text-[0.8rem] text-accent">{s}</li>)}</ul>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {moreWork.length > 0 && <>
          <h3 className="mt-12 mb-3 text-[1.1rem] font-semibold">Also built</h3>
          <ul className="border-t border-line">{moreWork.map((m) => (
            <li key={m.name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-4">
              <span className="text-ink">{m.name}</span><span className="max-w-[50ch] flex-1 text-[0.95rem]">{m.text}</span>
              {m.live && <a className="link text-[0.9rem]" href={m.live} target="_blank" rel="noreferrer">Visit</a>}
            </li>
          ))}</ul>
        </>}
      </section>

      <section id="skills" aria-labelledby="skills-title" className="scroll-mt-16">
        <Title n={4} id="skills">Skills</Title>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {stack.map((g) => <div key={g.group}><dt className="mb-3 font-semibold text-ink">{g.group}</dt><dd><ul className="flex flex-wrap gap-2">{g.items.map((i) => <li key={i} className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-[0.9rem] text-ink"><Logo name={i} size={16} />{i}</li>)}</ul></dd></div>)}
        </dl>
        {education.length > 0 && <>
          <h3 className="mt-14 mb-4 text-[1.2rem] font-semibold">Education and training</h3>
          <ol className="border-t border-line">{education.map((e) => (
            <li key={e.name} className="grid gap-x-6 border-b border-line py-4 sm:grid-cols-[9rem_1fr]"><span className="font-mono text-[0.85rem]">{e.dates}</span><span><span className="font-semibold text-ink">{e.name}</span>, {e.place}</span></li>
          ))}</ol>
        </>}
      </section>

      <section id="contact" aria-labelledby="contact-title" className="scroll-mt-16">
        <Title n={5} id="contact">Contact</Title>
        <p className="max-w-[52ch] text-[1.25rem] leading-snug text-ink">{contact.intro}</p>
        <div className="mt-8 flex flex-wrap gap-2">
          <a className="btn btn-fill" href={`mailto:${site.email}`}><Icon name="mail" size={17} />{site.email}</a>
          <button type="button" className="btn" onClick={() => void copyEmail()} aria-label={`Copy email address ${site.email}`}><Icon name="copy" size={17} />Copy</button>
          {links.map((c) => <a key={c.label} className="btn" href={c.href} onClick={() => play('tap')} {...(c.download ? { download: true } : { target: '_blank', rel: 'noreferrer' })}><Icon name={c.icon} size={17} />{c.label}</a>)}
        </div>
        <div className="card mt-10 p-6 sm:p-8"><ContactForm /></div>
      </section>

      <footer className="flex flex-wrap justify-between gap-3 border-t border-line pt-6 text-[0.88rem]">
        <span>© {new Date().getFullYear()} {site.name}</span>
        <a href="#about" className="hover:text-ink">Back to top</a>
      </footer>
    </div>
  )
}

/** The Editorial layout: a fixed profile column on the left, and the content reading down on the right. */
export default function Editorial({ route }: { route: Route }) {
  return (
    <div className="ed">
      <a href="#main" className="btn btn-fill fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="mx-auto grid max-w-[1320px] lg:grid-cols-[minmax(19rem,25rem)_1fr]">
        <Sidebar route={route} />
        <div className="min-w-0 lg:border-l lg:border-line">
          <PhoneBar route={route} />
          <main id="main" tabIndex={-1} className="outline-none">
            {route.home ? <Home /> : <RouteContent route={route} pad="pt-10 pb-16 lg:pt-16" />}
          </main>
        </div>
      </div>
      <LateExtras palette={false} />
    </div>
  )
}
