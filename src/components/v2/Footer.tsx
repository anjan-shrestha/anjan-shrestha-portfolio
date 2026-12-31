import Link from 'next/link'
import { contact, projects, site, stack } from '../../content'
import { useZoneTime } from '../../lib/clock'

/** Your local time, worked out in the visitor's browser so it is always current. */
function LocalTime() {
  const now = useZoneTime(contact.timeZone)
  return <span suppressHydrationWarning>{site.location}{now && ` · ${now.time} (${now.offset})`}</span>
}

export function Footer({ standalone = true, anchor = true }: { standalone?: boolean; anchor?: boolean }) {
  const links = [['GitHub', site.github], ...(site.linkedin ? [['LinkedIn', site.linkedin]] : []), ...(site.instagram ? [['Instagram', site.instagram]] : []), ['Email', `mailto:${site.email}`], ['Resume', site.cv]] as const
  const col = 'grid content-start gap-2 text-[0.92rem]'
  return (
    <footer id={anchor ? 'contact' : undefined} className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 pt-16 pb-10">
      <div className="grid gap-10 border-t border-line pt-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 text-[1.1rem] font-semibold text-ink"><img src="/images/avatar-cartoon-64.webp" width={32} height={32} alt="" className="size-8 rounded-full bg-raise object-cover object-top" />{site.name}</p>
          <p className="mt-3 max-w-xs">{site.role}. Your partner for banking and brokerage frontends.</p>
        </div>
        <ul className={col}><li className="text-ink">Recent work</li>{projects.slice(0, 5).map((p) => <li key={p.id}><Link href={`/projects/${p.id}`} className="hover:text-ink">{p.name}</Link></li>)}</ul>
        <ul className={col}><li className="text-ink">Skills</li>{stack.map((g) => <li key={g.group}>{g.group}</li>)}</ul>
        <ul className={col}><li className="text-ink">Find me</li>{links.map(([l, h]) => <li key={l}><a href={h} className="hover:text-ink" {...(h.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{l}</a></li>)}</ul>
      </div>
      <div className="mt-12 flex flex-wrap justify-between gap-3 text-[0.85rem]">
        <LocalTime />
        <span>© {new Date().getFullYear()} {site.name}.{standalone && <> <Link href="/" className="underline underline-offset-2 hover:text-ink">Classic site</Link></>}</span>
      </div>
    </footer>
  )
}
