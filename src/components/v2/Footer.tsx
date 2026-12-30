import Link from 'next/link'
import { useEffect, useState } from 'react'
import { projects, site, stack } from '../../content'

/** Kathmandu time, filled in by the browser so the server and the page agree on first paint. */
function LocalTime() {
  const [t, setT] = useState('')
  useEffect(() => {
    const tick = () => setT(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kathmandu' }).format(new Date()))
    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [])
  return <span suppressHydrationWarning>{site.location}{t && ` · ${t}`}</span>
}

export function Footer() {
  const links = [['GitHub', site.github], ...(site.linkedin ? [['LinkedIn', site.linkedin]] : []), ['Email', `mailto:${site.email}`], ['Resume', site.cv]] as const
  const col = 'grid content-start gap-2 text-[0.92rem]'
  return (
    <footer id="contact" className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 pt-16 pb-10">
      <div className="grid gap-10 border-t border-line pt-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 text-[1.1rem] font-semibold text-ink"><img src="/images/avatar-cartoon.png" alt="" className="size-8 rounded-full bg-raise object-cover object-top" />{site.name}</p>
          <p className="mt-3 max-w-xs">{site.role}. Your partner for banking and brokerage frontends.</p>
        </div>
        <ul className={col}><li className="text-ink">Recent work</li>{projects.slice(0, 5).map((p) => <li key={p.id}><Link href="/projects" className="hover:text-ink">{p.name}</Link></li>)}</ul>
        <ul className={col}><li className="text-ink">Skills</li>{stack.map((g) => <li key={g.group}>{g.group}</li>)}</ul>
        <ul className={col}><li className="text-ink">Find me</li>{links.map(([l, h]) => <li key={l}><a href={h} className="hover:text-ink" {...(h.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{l}</a></li>)}</ul>
      </div>
      <div className="mt-12 flex flex-wrap justify-between gap-3 text-[0.85rem]">
        <LocalTime />
        <span>© {new Date().getFullYear()} {site.name}. <Link href="/" className="underline underline-offset-2 hover:text-ink">Classic site</Link></span>
      </div>
    </footer>
  )
}
