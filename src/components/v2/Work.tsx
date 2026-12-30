import Link from 'next/link'
import { projects } from '../../content'
import { Logo } from '../Logo'
import { Preview } from '../Preview'

export function Work() {
  return (
    <section id="work" className="mx-auto w-[min(1120px,100%-2rem)] scroll-mt-24 py-20" aria-labelledby="v2-work">
      <p className="eyebrow">Selected work</p>
      <h2 id="v2-work" className="mt-3 text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.05] font-semibold">Projects for banks, brokers and investors.</h2>
      <p className="mt-4 max-w-2xl">A selection of the products I have built. Open one to see the screens and the thinking behind it.</p>
      <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <li key={p.id}>
            <Link href="/projects" className="card group block h-full overflow-hidden transition-transform duration-300 hover:-translate-y-1">
              <Preview project={p} size="card" />
              <div className="p-5">
                <p className="font-mono text-[0.75rem] tracking-[0.12em] text-accent uppercase">{p.category}</p>
                <h3 className="mt-1.5 text-[1.3rem] leading-tight font-semibold">{p.name}</h3>
                <p className="mt-2">{p.summary}</p>
                <ul className="mt-4 flex flex-wrap gap-2">{p.stack.slice(0, 3).map((s) => <li key={s} className="skill !min-h-0 !px-2.5 !py-1 !text-[0.8rem]"><Logo name={s} size={14} />{s}</li>)}</ul>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8"><Link href="/projects" className="link">View all projects</Link></p>
    </section>
  )
}
