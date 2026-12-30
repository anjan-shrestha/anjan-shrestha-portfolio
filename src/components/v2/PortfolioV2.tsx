'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import '../../v2.css'
import { site } from '../../content'
import { Icon } from '../Icon'
import { Chapters } from './Chapters'
import { Hero } from './Hero'
import { Intro } from './Intro'
import { NotesBoard } from './NotesBoard'
import { Work } from './Work'

const SEEN = 'v2-intro-seen'

export default function PortfolioV2() {
  // The intro is in the first render so there is no flash of the page behind it. It stays out of the way after the first visit.
  const [intro, setIntro] = useState(true)
  useEffect(() => {
    let seen = false, reduce = false
    try { seen = !!sessionStorage.getItem(SEEN) } catch { /* private mode */ }
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches } catch { /* old browser */ }
    if (seen || reduce) setIntro(false)
  }, [])
  const done = () => { setIntro(false); try { sessionStorage.setItem(SEEN, '1') } catch { /* private mode */ } }
  return (
    <div className="v2">
      {intro && <Intro onDone={done} />}
      <header className="fixed inset-x-0 top-3 z-40">
        <nav aria-label="Sections" className="glass mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full px-2 py-1.5 text-[0.92rem]">
          <a href="#top" className="px-3 font-semibold text-ink">{site.name.split(' ')[0]}</a>
          {[['Work', '#work'], ['About', '#about'], ['Path', '#path'], ['Contact', '#contact']].map(([l, h]) => <a key={h} href={h} className="rounded-full px-3 py-1.5 hover:text-ink max-sm:hidden">{l}</a>)}
          <Link href="/" className="ml-1 rounded-full bg-raise px-3 py-1.5 text-ink">Classic site</Link>
        </nav>
      </header>
      <main id="top">
        <Hero />
        <Work />
        <section id="about" className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 py-20" aria-labelledby="v2-about">
          <p className="eyebrow">Off the screen</p>
          <h2 id="v2-about" className="mt-3 mb-8 text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.05] font-semibold">A few little things about me.</h2>
          <NotesBoard />
        </section>
        <section id="path" className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 py-20" aria-labelledby="v2-path">
          <p className="eyebrow">Study and work</p>
          <h2 id="v2-path" className="mt-3 mb-8 text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.05] font-semibold">The path so far.</h2>
          <Chapters />
        </section>
        <section id="contact" className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 py-24 text-center" aria-labelledby="v2-contact">
          <h2 id="v2-contact" className="text-[clamp(2.2rem,6vw,4.4rem)] leading-[1.02] font-semibold">Let&apos;s build something clear.</h2>
          <p className="mx-auto mt-4 max-w-xl">Hiring, planning a project, or have a question about my work? Say hello.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a className="btn btn-fill" href={`mailto:${site.email}`}><Icon name="mail" size={18} />{site.email}</a>
            <a className="btn" href={site.github} target="_blank" rel="noreferrer"><Icon name="github" size={18} />GitHub</a>
            <a className="btn" href={site.cv} download><Icon name="file" size={18} />Resume</a>
          </div>
        </section>
      </main>
      <footer className="pb-10 text-center text-[0.9rem]">© {new Date().getFullYear()} {site.name}. <Link href="/" className="link">Classic site</Link></footer>
    </div>
  )
}
