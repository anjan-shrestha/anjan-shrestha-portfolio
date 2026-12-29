import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { MotionConfig } from 'motion/react'
import { data, effects, isPreview, site } from './content'
import type { Section } from './schema'
import { sectionInfo } from './seo'
import { useRoute } from './route'
import { setPrefs, usePrefs, useReduced } from './lib/preferences'
import { applyDesign } from './lib/design'
import { flash, goTo, limeFlash } from './lib/actions'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Marquee } from './components/Marquee'
import { Story } from './components/Story'
import { Explore } from './components/Explore'
import { Projects } from './components/Projects'
import { Bento } from './components/Bento'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'
import { RecruiterView } from './components/RecruiterView'
import { NotFound, PageView } from './components/PageView'

// These need the browser (storage, canvas, dialogs), and nothing in them is needed by search engines.
const Lab = dynamic(() => import('./components/lab/Lab').then((m) => m.Lab), { ssr: false })
const Playground = dynamic(() => import('./components/playground/Playground').then((m) => m.Playground), { ssr: false })
const CommandPalette = dynamic(() => import('./components/CommandPalette').then((m) => m.CommandPalette), { ssr: false })
const Chat = dynamic(() => import('./components/Chat').then((m) => m.Chat), { ssr: false })
const Toast = dynamic(() => import('./components/Toast').then((m) => m.Toast), { ssr: false })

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
  const { view, theme } = usePrefs()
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

  // The CMS sends design changes here so they show without a reload.
  useEffect(() => {
    if (!isPreview || window.parent === window) return
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== 'cms-design') return
      applyDesign(e.data.design, e.data.effects)
      setPrefs({ theme: e.data.theme })
    }
    window.addEventListener('message', onMessage)
    // Keep links inside the preview, so drafts of other pages open too.
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.('a')?.getAttribute('href')
      if (e.defaultPrevented || !href?.startsWith('/') || href.includes('.')) return
      e.preventDefault()
      const slug = href.split('#')[0].replace(/\//g, '')
      location.assign(`/?preview=1${slug ? `&page=${slug}` : ''}${href.includes('#') ? `#${href.split('#')[1]}` : ''}`)
    }
    document.addEventListener('click', onClick)
    window.parent.postMessage({ type: 'cms-ready' }, location.origin)
    return () => { window.removeEventListener('message', onMessage); document.removeEventListener('click', onClick) }
  }, [])

  useEffect(() => {
    if (theme !== 'ultra' || reduced) return
    const move = (e: PointerEvent) => {
      document.documentElement.style.setProperty('--px', `${e.clientX}px`)
      document.documentElement.style.setProperty('--py', `${e.clientY}px`)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [theme, reduced])

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <a href="#main" className="btn btn-fill no-print fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
      <div className="aurora no-print" aria-hidden />
      <div className="ultra-field" aria-hidden />
      <Nav />
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        {route.page ? <PageView page={route.page} /> : route.section ? <SectionView section={route.section} /> : !route.home ? <NotFound /> : view === 'recruiter' ? <RecruiterView /> : (
          <>
            <Hero />
            {effects.marquee && <Marquee />}
            {effects.story && <Story />}
            <Explore />
          </>
        )}
        {(route.page || (!route.home && !route.section)) && <Contact />}
      </main>
      <Footer />
      <CommandPalette />
      {data.chat.enabled && <Chat />}
      <Toast />
      {flashes > 0 && !reduced && <div key={flashes} className="lime-flash" aria-hidden />}
    </MotionConfig>
  )
}
