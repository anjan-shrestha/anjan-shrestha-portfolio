'use client'
import Link from 'next/link'
import '../../v2.css'
import { site, type Route } from '../../content'
import { RouteContent } from '../../layouts/RouteContent'
import { LateExtras } from '../LateExtras'
import { CtaBlock } from './CtaBlock'
import { Faq } from './Faq'
import { Footer } from './Footer'
import { Hero } from './Hero'
import { Reasons } from './Reasons'
import { Work } from './Work'


/**
 * The airy, monochrome layout. Without a route it is the design preview at /portfolio-v2.
 * With one, it is the whole site, chosen in the editor under Layout.
 */
export default function PortfolioV2({ route }: { route?: Route }) {
  const home = !route || route.home
  const at = (id: string) => (route?.section === id ? 'page' : undefined)
  const links: [string, string, string][] = route
    ? [['Work', home ? '#work' : '/projects', 'projects'], ['Experience', '/experience', 'experience'], ['Contact', home ? '#contact' : '/contact', 'contact']]
    : [['Work', '#work', ''], ['FAQ', '#faq', ''], ['Contact', '#contact', '']]
  return (
    <div className="v2">
      <header className="fixed inset-x-0 top-3 z-40">
        <nav aria-label="Sections" className="glass mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full px-2 py-1.5 text-[0.92rem]">
          <a href={route ? '/' : '#top'} className="flex items-center gap-2 pr-2 pl-1 font-semibold text-ink">
            <img src="/images/nav-portrait.webp" alt="" width={28} height={28} className="size-7 rounded-full object-cover" />{site.name.split(' ')[0]}
          </a>
          {links.map(([l, h, id]) => <a key={l} href={h} aria-current={id ? at(id) : undefined} className="rounded-full px-3 py-1.5 hover:text-ink aria-[current]:bg-raise aria-[current]:text-ink max-sm:hidden">{l}</a>)}
          {route ? <a href={site.cv} download className="ml-1 rounded-full bg-ink px-3.5 py-1.5 text-on-fill">Resume</a> : <Link href="/" className="ml-1 rounded-full bg-ink px-3.5 py-1.5 text-on-fill">Classic site</Link>}
        </nav>
      </header>
      <main id="top">
        {home ? <>
          <Hero />
          <Reasons />
          <Work />
          <CtaBlock />
          <Faq />
        </> : <RouteContent route={route} />}
      </main>
      <Footer standalone={!route} anchor={home} />
      <LateExtras palette={false} />
    </div>
  )
}
