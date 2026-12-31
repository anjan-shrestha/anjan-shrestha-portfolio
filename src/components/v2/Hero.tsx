import { useEffect, useState } from 'react'
import { data, projects, site } from '../../content'
import { useReduced } from '../../lib/preferences'
import { Icon } from '../Icon'
import { Preview } from '../Preview'
import { step } from './helpers'

const pad = (n: number) => String(n).padStart(2, '0')

/** A browser window that slides through the projects. It pauses while hovered or focused, and stays still for visitors who reduce motion. */
function Slider() {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = useReduced()
  useEffect(() => {
    if (paused || reduced || projects.length < 2) return
    const t = setInterval(() => setI((n) => step(n, 1, projects.length)), 5200)
    return () => clearInterval(t)
  }, [paused, reduced])
  const p = projects[i]
  if (!p) return null
  return (
    <div className="v2-window mx-auto mt-14 w-full max-w-4xl" role="group" aria-roledescription="carousel" aria-label="Selected projects"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
      <div className="flex items-center gap-3 border-b border-line bg-raise/60 px-4 py-3">
        <span className="flex gap-1.5" aria-hidden><i className="size-2.5 rounded-full bg-[#d8d5da]" /><i className="size-2.5 rounded-full bg-[#d8d5da]" /><i className="size-2.5 rounded-full bg-[#d8d5da]" /></span>
        <span className="mx-auto w-full max-w-xs truncate rounded-full bg-card px-4 py-1 text-center font-mono text-[0.75rem]">{data.seo.url.replace(/^https?:\/\//, '').replace(/^www\./, '')}/projects/{p.id}</span>
        <span className="w-10 max-sm:hidden" aria-hidden />
      </div>
      <div key={p.id} className="v2-slide grid gap-0 text-left md:grid-cols-[1.35fr_1fr]" aria-live="polite">
        <div className="bg-raise"><Preview project={p} size="tall" /></div>
        <div className="flex flex-col justify-center p-6 sm:p-9">
          <p className="font-mono text-[0.75rem] tracking-[0.12em] uppercase">{p.category}</p>
          <h3 className="mt-2 text-[1.7rem] leading-tight">{p.name}</h3>
          <p className="mt-3">{p.summary}</p>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4 border-t border-line py-3">
        <button type="button" className="icon-btn border border-line" aria-label="Previous project" onClick={() => setI(step(i, -1, projects.length))}><Icon name="left" /></button>
        <span className="font-mono text-[0.85rem]"><span className="text-ink">{pad(i + 1)}</span> / {pad(projects.length)}</span>
        <button type="button" className="icon-btn border border-line" aria-label="Next project" onClick={() => setI(step(i, 1, projects.length))}><Icon name="right" /></button>
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="relative mx-auto w-[min(1120px,100%-2rem)] pt-32 pb-16 text-center" aria-labelledby="v2-title">
      <i className="v2-cloud top-10 -left-24 h-72 w-96 bg-[#b5c7cf]/50" aria-hidden />
      <i className="v2-cloud top-48 -right-28 h-64 w-96 bg-[#d7c3a5]/50" aria-hidden />
      <p className="mx-auto flex w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pr-4 pl-1 text-[0.9rem] text-ink">
        <img src="/images/avatar-cartoon-64.webp" width={32} height={32} alt="" className="size-8 rounded-full bg-raise object-cover object-top" />{site.status}
      </p>
      <h1 id="v2-title" className="mx-auto mt-7 max-w-4xl text-[clamp(2.4rem,6.2vw,4.8rem)] leading-[1.02] text-ink">
        Interfaces that make banking simple, <span className="text-body/60">built by a developer who ships.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-[1.1rem]">{site.name}, {site.role.toLowerCase()} in {site.location}. {site.tagline}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href={`mailto:${site.email}`} className="btn btn-fill">Let&apos;s work together <Icon name="arrow" size={16} /></a>
        <a href="#work" className="btn">See the work</a>
      </div>
      <Slider />
    </section>
  )
}
