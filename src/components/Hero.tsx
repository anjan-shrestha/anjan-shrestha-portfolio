import type { CSSProperties } from 'react'
import { site } from '../content'
import { copyEmail, goTo } from '../lib/actions'
import { AvatarCard } from './AvatarCard'
import { Icon } from './Icon'

export function Hero() {
  return (
    <section className="wrap grid items-center gap-10 pt-28 pb-14 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pt-24">
      <div>
        {/* Name, headline and description share one typeface and arrive in reading order. */}
        <h1 className="text-[clamp(2.1rem,4.9vw,4rem)] leading-[1.06] font-semibold tracking-[-0.045em]">
          <span className="sr-only">{site.name}. {site.headline}</span>
          <span aria-hidden className="name block w-fit text-accent">{site.name.split(' ').map((w, i, all) => <span key={i}><span className="inline-block whitespace-nowrap">{[...w].map((c, j) => { const n = all.slice(0, i).join('').length + j; return <span key={j} className="letter" style={{ '--i': n } as CSSProperties}>{c}</span> })}</span> </span>)}</span>
          <span aria-hidden className="block">{site.headline.split(' ').map((w, i) => <span key={i}><span className="rise inline-block" style={{ animationDelay: `${420 + i * 70}ms` }}>{w}</span> </span>)}</span>
        </h1>
        {site.tagline && <p className="mt-6 max-w-[44ch] text-[1.25rem] leading-[1.5] tracking-[-0.01em]">{site.tagline.split(' ').map((w, i) => <span key={i}><span className="word" style={{ animationDelay: `${760 + i * 45}ms` }}>{w}</span> </span>)}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#projects" className="btn btn-fill" onClick={(e) => { e.preventDefault(); goTo('projects') }}>View projects</a>
          <button type="button" className="btn" onClick={() => void copyEmail()}><Icon name="copy" />Copy email</button>
        </div>
      </div>
      <AvatarCard />
    </section>
  )
}
