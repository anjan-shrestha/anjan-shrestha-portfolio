import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { data, effects, isPreview, route } from './content'
import { setPrefs, usePrefs, useReduced } from './lib/preferences'
import { applyDesign } from './lib/design'
import { flash, goTo, limeFlash } from './lib/actions'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Marquee } from './components/Marquee'
import { Story } from './components/Story'
import { Projects } from './components/Projects'
import { Lab } from './components/lab/Lab'
import { Bento } from './components/Bento'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'
import { RecruiterView } from './components/RecruiterView'
import { NotFound, PageView } from './components/PageView'
import { CommandPalette } from './components/CommandPalette'
import { Chat } from './components/Chat'
import { Toast } from './components/Toast'

const KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'

export default function App() {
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

  useEffect(() => { if (route.home && location.hash.length > 1) goTo(location.hash.slice(1)) }, [])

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
      <div className="ultra-field" aria-hidden />
      <Nav />
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        {route.page ? <PageView page={route.page} /> : !route.home ? <NotFound /> : view === 'recruiter' ? <RecruiterView /> : (
          <>
            <Hero />
            {effects.marquee && <Marquee />}
            {effects.story && <Story />}
            <Projects />
            {effects.lab && <Lab />}
            <Bento />
          </>
        )}
        {(view === 'creative' || !route.home) && <Contact />}
      </main>
      <Footer />
      <CommandPalette />
      {data.chat.enabled && <Chat />}
      <Toast />
      {flashes > 0 && !reduced && <div key={flashes} className="lime-flash" aria-hidden />}
    </MotionConfig>
  )
}
