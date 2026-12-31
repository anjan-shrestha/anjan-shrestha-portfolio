import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { effects, site } from './content'
import type { Section } from './schema'
import { sectionInfo } from './seo'
import { useRoute } from './route'
import { usePrefs, useReduced } from './lib/preferences'
import { flash, goTo, limeFlash } from './lib/actions'
import { Nav } from './components/Nav'
import { Footer } from './components/Footer'
import { LateExtras } from './components/LateExtras'

// These need the browser (storage, canvas, dialogs), and nothing in them is needed by search engines.
const Lab = dynamic(() => import('./components/lab/Lab').then((m) => m.Lab), { ssr: false })
const Playground = dynamic(() => import('./components/playground/Playground').then((m) => m.Playground), { ssr: false })
// Each page loads only the sections it shows. These are still drawn on the server, so search engines and the first
// paint get the full page; the split only keeps one page's code out of another's download.
const Hero = dynamic(() => import('./components/Hero').then((m) => m.Hero))
const Marquee = dynamic(() => import('./components/Marquee').then((m) => m.Marquee))
const Story = dynamic(() => import('./components/Story').then((m) => m.Story))
const Explore = dynamic(() => import('./components/Explore').then((m) => m.Explore))
const Projects = dynamic(() => import('./components/Projects').then((m) => m.Projects))
const Bento = dynamic(() => import('./components/Bento').then((m) => m.Bento))
const Contact = dynamic(() => import('./components/Contact').then((m) => m.Contact))
const RecruiterView = dynamic(() => import('./components/RecruiterView').then((m) => m.RecruiterView))
const PageView = dynamic(() => import('./components/PageView').then((m) => m.PageView))
const NotFound = dynamic(() => import('./components/PageView').then((m) => m.NotFound))
const ProjectDetail = dynamic(() => import('./components/ProjectDetail').then((m) => m.ProjectDetail))

/** One main page: the same sections as before, each now on its own address. The hidden heading gives the page a proper H1. */
function SectionView({ section }: { section: Section }) {
  return (
    <>
      <h1 className="sr-only">{sectionInfo[section].title} | {site.name}</h1>
      {section === 'projects' && <Projects />}
      {section === 'playground' && <Playground />}
      {section === 'lab' && <Lab />}
      {section === 'experience' && <Bento />}
      {section === 'contact' && <Contact />}
    </>
  )
}

const KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'

export default function App() {
  const route = useRoute()
  const { view } = usePrefs()
  const reduced = useReduced()
  const flashes = flash.use()

  useEffect(() => {
    let keys: string[] = []
    const onKey = (e: KeyboardEvent) => {
      keys = [...keys, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-10)
      if (keys.join(' ') === KONAMI) limeFlash()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => { if (location.hash.length > 1) goTo(location.hash.slice(1)) }, [route.home, route.section])
  useEffect(() => { if (route.project) window.scrollTo({ top: 0 }) }, [route.project])

  useEffect(() => {
    if (reduced) return
    const root = document.documentElement
    let calm = 0
    // The background glow trails the pointer, wakes up while it moves and settles a moment after it stops.
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      root.style.setProperty('--px', `${e.clientX}px`)
      root.style.setProperty('--py', `${e.clientY}px`)
      root.dataset.hover = 'on'
      clearTimeout(calm); calm = window.setTimeout(() => { delete root.dataset.hover }, 1100)
    }
    const leave = (e: MouseEvent) => { if (!e.relatedTarget) { clearTimeout(calm); delete root.dataset.hover } }
    window.addEventListener('pointermove', move, { passive: true }); document.addEventListener('mouseout', leave)
    return () => { clearTimeout(calm); delete root.dataset.hover; window.removeEventListener('pointermove', move); document.removeEventListener('mouseout', leave) }
  }, [reduced])

  return (
    <>
      <a href="#main" className="btn btn-fill no-print fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="aurora no-print" aria-hidden />
      <div className="ultra-field" aria-hidden />
      <Nav />
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        {route.page ? <PageView page={route.page} /> : route.project ? <ProjectDetail project={route.project} /> : route.section ? <SectionView section={route.section} /> : !route.home ? <NotFound /> : view === 'recruiter' ? <RecruiterView /> : (
          <>
            <Hero />
            {effects.marquee && <Marquee />}
            {effects.story && <Story />}
            <Explore />
          </>
        )}
        {(route.page || (!route.home && !route.section && !route.project)) && <Contact />}
      </main>
      <Footer />
      <LateExtras />
      {flashes > 0 && !reduced && <div key={flashes} className="lime-flash" aria-hidden />}
    </>
  )
}
