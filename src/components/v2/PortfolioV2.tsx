'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import '../../v2.css'
import { site } from '../../content'
import { CtaBlock } from './CtaBlock'
import { Faq } from './Faq'
import { Footer } from './Footer'
import { Hero } from './Hero'
import { Reasons } from './Reasons'
import { Work } from './Work'

const Chat = dynamic(() => import('../Chat').then((m) => m.Chat), { ssr: false })

export default function PortfolioV2() {
  return (
    <div className="v2">
      <header className="fixed inset-x-0 top-3 z-40">
        <nav aria-label="Sections" className="glass mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full px-2 py-1.5 text-[0.92rem]">
          <a href="#top" className="px-3 font-semibold text-ink">{site.name.split(' ')[0]}</a>
          {[['Work', '#work'], ['FAQ', '#faq'], ['Contact', '#contact']].map(([l, h]) => <a key={h} href={h} className="rounded-full px-3 py-1.5 hover:text-ink max-sm:hidden">{l}</a>)}
          <Link href="/" className="ml-1 rounded-full bg-ink px-3.5 py-1.5 text-on-fill">Classic site</Link>
        </nav>
      </header>
      <main id="top">
        <Hero />
        <Reasons />
        <Work />
        <CtaBlock />
        <Faq />
      </main>
      <Footer />
      <Chat />
    </div>
  )
}
