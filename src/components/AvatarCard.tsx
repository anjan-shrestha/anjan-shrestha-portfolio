import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { effects, site } from '../content'
import { mood } from '../lib/avatarMood'
import { useReduced } from '../lib/preferences'
import { Icon } from './Icon'

const AvatarScene = lazy(() => import('./AvatarScene'))

const Flat = () => <img src="/images/avatar-cartoon.png" alt={`Cartoon portrait of ${site.name}`} className="absolute inset-0 h-full w-full object-contain object-bottom" />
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

  // Text first: the 3D code is requested only once the browser is idle.
  useEffect(() => {
    const start = () => setReady(true)
    if ('requestIdleCallback' in window) { const id = requestIdleCallback(start, { timeout: 1500 }); return () => cancelIdleCallback(id) }
    const id = setTimeout(start, 300)
    return () => clearTimeout(id)
  }, [])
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
  const skeleton = <div className="skeleton absolute inset-0 rounded-[inherit]" role="img" aria-label="Loading avatar"><img src="/images/avatar-cartoon.png" alt="" className="h-full w-full object-contain object-bottom opacity-60" /></div>
  return (
    <div ref={slot} className="card relative mx-auto aspect-[1/1.08] w-full max-w-[480px]" style={{ backgroundImage: 'radial-gradient(circle at 50% 55%, var(--glow), transparent 68%)' }}>
      <div className="stage no-print" data-docked={docked} data-large={reading}>
        {!webgl ? <Flat /> : (
          <Fallback>
            <Suspense fallback={skeleton}>
              {ready && !loaded && skeleton}
              {ready ? <AvatarScene onLoad={() => setLoaded(true)} active={inView || docked} reduced={reduced} tracking={wide && !reduced} /> : skeleton}
            </Suspense>
          </Fallback>
        )}
        {docked && <button type="button" className="absolute top-1 right-1 grid size-6 place-items-center rounded-lg bg-raise text-ink" aria-label="Hide avatar" onClick={() => setDismissed(true)}><Icon name="close" size={14} /></button>}
      </div>
      {webgl && wide && !reduced && !docked && (
        <p className="glass pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.84rem] whitespace-nowrap text-ink">
          <span className="live-dot" />Interactive 3D. Move cursor to look
        </p>
      )}
    </div>
  )
}
