import Link from 'next/link'
import { projects } from '../../content'
import { Icon } from '../Icon'
import { Preview } from '../Preview'

export function Work() {
  return (
    <section id="work" className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 py-16 text-center" aria-labelledby="v2-work">
      <h2 id="v2-work" className="text-[clamp(1.8rem,4vw,2.8rem)] leading-tight">Selected work, built for banks and brokers.</h2>
      <p className="mx-auto mt-3 max-w-xl">Products used by real customers and staff. Open one for the role, the features and the thinking behind it.</p>
      <ul className="mt-10 grid gap-5 text-left md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <li key={p.id}>
            <Link href={`/projects/${p.id}`} className="v2-tile group block h-full p-3">
              <div className="overflow-hidden rounded-[1.3rem] bg-card"><Preview project={p} size="card" /></div>
              <div className="flex items-end justify-between gap-3 px-2 pt-4 pb-2">
                <div className="min-w-0">
                  <h3 className="truncate text-[1.1rem] text-ink">{p.name}</h3>
                  <p className="mt-0.5 truncate text-[0.8rem]">{[p.category, p.stack[0]].filter(Boolean).join(' · ')}</p>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1 text-[0.8rem] text-ink">View details <Icon name="arrow" size={12} /></span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/projects" className="btn btn-fill mt-10">More projects +</Link>
    </section>
  )
}
