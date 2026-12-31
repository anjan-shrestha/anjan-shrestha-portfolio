import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { effects, site } from '../content'
import { mood, wave } from '../lib/avatarMood'
import { useReduced } from '../lib/preferences'
import { Icon } from './Icon'

const AvatarScene = lazy(() => import('./AvatarScene'))
let greeted = false
/** The avatar says hello once per visit, a moment after it appears. */
const greet = () => { if (greeted) return; greeted = true; setTimeout(wave, 700) }

/** The still portrait. It is also what the server sends, so it shows at once, before any script runs. */
export const AVATAR = { src: '/images/avatar-cartoon.webp', width: 717, height: 777 }
const Flat = () => <img {...AVATAR} alt={`Cartoon portrait of ${site.name}`} fetchPriority="high" className="absolute inset-0 h-full w-full object-contain object-bottom" />
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <Flat /> : this.props.children }
}

function hasWebGL() {
  if (!effects.avatar3d) return false
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export function AvatarCard() {
  const slot = useRef<HTMLDivElement>(null)
  const reduced = useReduced()
  const [ready, setReady] = useState(false)
  const [webgl] = useState(hasWebGL)
  const [inView, setInView] = useState(true)
  const [wide, setWide] = useState(() => matchMedia('(min-width: 900px)').matches)
  const [gutter, setGutter] = useState(() => innerWidth >= 1380)
  const [dismissed, setDismissed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const reading = mood.use() === 'focused'

  // The 3D code is large, so the page loads without it. It is fetched on the visitor's first move, scroll, tap or key,
  // when the page is already showing. Until then the still portrait stands in, so nothing on screen changes.
  useEffect(() => {
    if (!webgl) return
    const kinds = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const
    const start = () => { stop(); setReady(true) }
    const stop = () => kinds.forEach((k) => window.removeEventListener(k, start))
    kinds.forEach((k) => window.addEventListener(k, start, { passive: true, once: true }))
    return stop
  }, [webgl])
  useEffect(() => {
    const mq = matchMedia('(min-width: 900px)')
    const on = () => { setWide(mq.matches); setGutter(innerWidth >= 1380) }
    window.addEventListener('resize', on)
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.12 })
    io.observe(slot.current!)
    return () => { window.removeEventListener('resize', on); io.disconnect() }
  }, [])

  // Docks only where the page margin has room, or while a breakdown covers the page.
  const docked = !inView && wide && !dismissed && effects.avatarDock && effects.avatar3d && (gutter || reading)
  const skeleton = <div className="skeleton absolute inset-0 rounded-[inherit]" role="img" aria-label="Loading avatar"><img {...AVATAR} alt="" fetchPriority="high" className="h-full w-full object-contain object-bottom" /></div>
  return (
    <div ref={slot} className="card relative mx-auto aspect-[1/1.08] w-full max-w-[480px]" style={{ backgroundImage: 'radial-gradient(circle at 50% 55%, var(--glow), transparent 68%)' }}>
      <div className="stage no-print" data-docked={docked} data-large={reading}>
        {!webgl ? <Flat /> : (
          <Fallback>
            <Suspense fallback={skeleton}>
              {ready && !loaded && skeleton}
              {ready ? <AvatarScene onLoad={() => { setLoaded(true); greet() }} active={inView || docked} reduced={reduced} tracking={wide && !reduced} /> : <Flat />}
            </Suspense>
          </Fallback>
        )}
        {docked && <button type="button" className="absolute top-1 right-1 grid size-6 place-items-center rounded-lg bg-raise text-ink" aria-label="Hide avatar" onClick={() => setDismissed(true)}><Icon name="close" size={14} /></button>}
      </div>
    </div>
  )
}
