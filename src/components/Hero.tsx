import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { hero, site } from '../content'
import { chatOpen, goTo } from '../lib/actions'
import { handshake } from '../lib/avatarMood'
import { useReduced } from '../lib/preferences'
import { play } from '../lib/sound'
import { typingStart, typingStep, type Typing } from '../lib/typing'
import dynamic from 'next/dynamic'
import { Icon } from './Icon'

// The card needs the browser (WebGL, sizes), so it is drawn there. Until it is, the server sends the same card with the
// still portrait in it, so the largest image on the page arrives with the HTML and nothing moves when the card takes over.
const AvatarCard = dynamic(() => import('./AvatarCard').then((m) => m.AvatarCard), {
  ssr: false,
  loading: () => (
    <div className="card relative mx-auto aspect-[1/1.08] w-full max-w-[480px]" style={{ backgroundImage: 'radial-gradient(circle at 50% 55%, var(--glow), transparent 68%)' }}>
      <img src="/images/avatar-cartoon.webp" width={717} height={777} alt={`Cartoon portrait of ${site.name}`} fetchPriority="high" className="absolute inset-0 h-full w-full object-contain object-bottom" />
    </div>
  ),
})

/** Types, pauses, deletes and moves on. With reduced motion it simply swaps phrases. */
function useTyping(phrases: string[], reduced: boolean) {
  const [state, setState] = useState<Typing>(reduced ? { ...typingStart, text: phrases[0] ?? '' } : typingStart)
  useEffect(() => {
    if (reduced) {
      let i = 0
      setState({ ...typingStart, text: phrases[0] ?? '' })
      const id = setInterval(() => setState({ ...typingStart, text: phrases[++i % phrases.length] ?? '' }), 4200)
      return () => clearInterval(id)
    }
    let live = true
    let id: ReturnType<typeof setTimeout>
    let current = typingStart
    const tick = () => {
      const { next, wait } = typingStep(current, phrases)
      current = next
      setState(next)
      if (live) id = setTimeout(tick, wait)
    }
    id = setTimeout(tick, 1100)
    return () => { live = false; clearTimeout(id) }
  }, [phrases, reduced])
  return state.text
}

// Where each floating keyword sits (percent of the hero) and how far the pointer pushes it.
const spots = [['3%', '14%', 16], ['41%', '7%', -12], ['30%', '86%', 20], ['2%', '66%', -18], ['47%', '58%', 12], ['21%', '3%', -9], ['52%', '90%', 14], ['9%', '88%', -14]] as const

export function Hero() {
  const reduced = useReduced()
  const root = useRef<HTMLElement>(null)
  const typed = useTyping(hero.phrases, reduced)
  const name = site.name.toUpperCase()
  const letters = name.replace(/\s/g, '').length
  const roles = hero.subtitle.split('|').map((r) => r.trim()).filter(Boolean)

  // Moves the keywords with the pointer. It writes two CSS variables and never re-renders.
  const parallax = (e: PointerEvent) => {
    if (reduced || e.pointerType !== 'mouse' || !root.current) return
    const box = root.current.getBoundingClientRect()
    root.current.style.setProperty('--hx', String((e.clientX - box.left) / box.width - 0.5))
    root.current.style.setProperty('--hy', String((e.clientY - box.top) / box.height - 0.5))
  }
  let count = 0
  return (
    <section ref={root} onPointerMove={parallax} className="wrap relative grid items-center gap-10 pt-28 pb-14 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pt-24">
      <div className="float-words max-lg:hidden" aria-hidden>
        {hero.keywords.slice(0, spots.length).map((k, i) => (
          <span key={k} className="float-word" style={{ left: spots[i][0], top: spots[i][1], '--d': spots[i][2], '--n': i } as CSSProperties}><span>{k}</span></span>
        ))}
      </div>
      <div className="relative z-10">
        {/* Hovering or tapping the introduction makes the avatar reach out for a handshake. */}
        <div onPointerEnter={(e) => { if (e.pointerType === 'mouse') handshake() }} onClick={() => { play('tap'); handshake() }} className="w-fit max-w-full cursor-default">
          <p aria-hidden className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-line bg-card/70 py-1.5 pr-4 pl-3 text-[0.95rem] text-ink backdrop-blur">
            <span className="live-dot" />
            <span>{hero.greeting.split(' ').map((w, i) => <span key={i}><span className="word" style={{ animationDelay: `${200 + i * 70}ms` }}>{w}</span> </span>)}</span>
          </p>
          <h1 className="text-[clamp(2.7rem,7.2vw,5.9rem)] leading-[0.98] font-bold tracking-[-0.045em]">
            <span className="sr-only">{hero.greeting} {site.name}. {hero.subtitle}</span>
            <span aria-hidden className="name block w-fit">{name.split(' ').map((w, i) => (
              <span key={i} className="block"><span className="inline-block whitespace-nowrap">{[...w].map((c, j) => {
                const at = count++
                return <span key={j} className="letter grad-letter" style={{ '--i': at, '--t': (at / Math.max(1, letters - 1)) * 100 } as CSSProperties}>{c}</span>
              })}</span></span>
            ))}</span>
          </h1>
          <ul aria-hidden className="mt-6 flex flex-wrap items-center gap-y-2 text-[1.02rem] text-ink">
            {roles.map((r, i) => <li key={r} className="rise flex items-center" style={{ animationDelay: `${700 + i * 110}ms` }}>{i > 0 && <span className="mx-3 h-4 w-px bg-edge/60" />}{r}</li>)}
          </ul>
        </div>
        <p className="mt-7 min-h-[2.2em] text-[clamp(1.2rem,2.4vw,1.7rem)] leading-tight font-medium tracking-[-0.02em]">
          <span className="sr-only">{hero.phrases.join(' ')}</span>
          <span aria-hidden><span className="grad-text">{typed}</span><span className="caret" /></span>
        </p>
        {site.tagline && <p className="mt-3 max-w-[48ch] text-[1.08rem]">{site.tagline}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#projects" className="btn btn-fill btn-glow" onClick={(e) => { e.preventDefault(); play('select'); goTo('projects') }}>{hero.primary}<Icon name="arrow" /></a>
          <button type="button" className="btn btn-ghost" onClick={() => { play('open'); chatOpen.set(true) }}><Icon name="chat" />{hero.secondary}</button>
        </div>
      </div>
      <div className="relative z-10"><AvatarCard /></div>
    </section>
  )
}
