'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import '../../v2.css'
import { site, type Route } from '../../content'
import { RouteContent } from '../../layouts/RouteContent'
import { play } from '../../lib/sound'
import { LateExtras } from '../LateExtras'
import { MotionPrefs } from '../MotionPrefs'
import { ResumeButton } from '../ResumeButton'
import { About } from './About'
import { Backdrop } from './Backdrop'
import { CtaBlock } from './CtaBlock'
import { Faq } from './Faq'
import { Footer } from './Footer'
import { Hero } from './Hero'
import { Journey } from './Journey'
import { PageEnter, ScrollProgress } from './motion'
import { Reach } from './Reach'
import { Skills } from './Skills'
import { Work } from './Work'

const parts = [['about', 'About'], ['work', 'Work'], ['experience', 'Experience'], ['skills', 'Skills'], ['contact', 'Contact']] as const
type Part = (typeof parts)[number][0]

/** Which homepage section is being read, for the nav highlight. */
function useCurrent(on: boolean) {
  const [id, setId] = useState<Part | ''>('')
  useEffect(() => {
    if (!on) return
    const seen = new Map<string, boolean>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting)
      setId((parts.map(([p]) => p).filter((p) => seen.get(p)).at(-1) as Part | undefined) ?? '')
    }, { rootMargin: '-45% 0px -50% 0px' })
    parts.forEach(([p]) => { const el = document.getElementById(p); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [on])
  return id
}

/** True once the page has scrolled a little, so the bar can gain its frosted background. */
function useScrolled() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const check = () => setOn(window.scrollY > 24)
    check(); window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])
  return on
}

/**
 * A full-width top bar: the name on the left, the sections in the middle with a thin line that slides under the one
 * being read, and the resume on the right. It is clear over the hero and frosts over once the page scrolls.
 */
function Nav({ route }: { route?: Route }) {
  const home = !route || route.home
  const current = useCurrent(home)
  const scrolled = useScrolled()
  const active = (id: Part) => (home ? current === id : (id === 'work' && (route?.section === 'projects' || !!route?.project)) || route?.section === id)
  const href = (id: Part) => (home ? `#${id}` : id === 'work' ? '/projects' : id === 'experience' || id === 'contact' ? `/${id}` : `/#${id}`)
  return (
    <header className="v2-bar fixed inset-x-0 top-0 z-40" data-scrolled={scrolled || undefined}>
      <nav aria-label="Sections" className="v2-wrap flex h-16 items-center gap-6">
        <a href={route ? '/' : '#top'} className="flex items-center gap-2.5 font-semibold whitespace-nowrap text-ink" onClick={() => play('tap')}>
          <span className="grid size-8 place-items-center rounded-full border border-ink font-mono text-[0.72rem] tracking-tight">{site.name.split(' ').map((w) => w[0]).join('')}</span>
          <span className="max-sm:hidden">{site.name}</span>
        </a>
        <ul className="mx-auto flex items-center gap-1 max-md:hidden">
          {parts.map(([id, label]) => (
            <li key={id}>
              <a href={href(id)} aria-current={active(id) ? 'true' : undefined} onClick={() => play('tap')}
                className="relative block px-3 py-2 text-[0.92rem] transition-colors hover:text-ink aria-[current]:text-ink">
                {label}
                {/* The line glides from link to link as the visitor scrolls or clicks. */}
                {active(id) && <motion.span layoutId="v2-nav-line" className="absolute inset-x-3 -bottom-px h-[1.5px] rounded-full bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {route ? <ResumeButton plain /> : <Link href="/" className="btn !min-h-10 !px-4">Classic site</Link>}
        </div>
      </nav>
    </header>
  )
}

/**
 * The classic, minimal layout. Without a route it is the design preview at /portfolio-v2.
 * With one, it is the whole site, chosen in the editor under Layout.
 * Home tells the whole story from the CV: who I am, what I built, where I worked, what I use, and how to reach me.
 */
export default function PortfolioV2({ route }: { route?: Route }) {
  const home = !route || route.home
  const key = route ? route.project?.id ?? route.section ?? route.page?.slug ?? 'home' : 'preview'
  return (
    <MotionPrefs>
      <div className="v2">
        <a href="#main" className="btn btn-fill fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
        <Backdrop />
        <ScrollProgress />
        <Nav route={route} />
        <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
          <PageEnter id={key}>
            {home ? <>
              <Hero />
              <About />
              <Work />
              <Journey />
              <Skills />
              <CtaBlock />
              <Faq />
              <Reach />
            </> : <RouteContent route={route} />}
          </PageEnter>
        </main>
        <Footer standalone={!route} anchor={false} />
        <LateExtras palette={false} />
      </div>
    </MotionPrefs>
  )
}
