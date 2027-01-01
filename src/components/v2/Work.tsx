import Link from 'next/link'
import { motion } from 'motion/react'
import { moreWork, projects, type Project } from '../../content'
import { imagesFor } from '../../lib/projectImages'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'
import { Logo } from '../Logo'
import { Preview } from '../Preview'
import { Item, Rise, SectionHead, Stagger, ease } from './motion'

const pad = (n: number) => String(n).padStart(2, '0')

/** One project as an editorial spread: the picture on one side, the story on the other, alternating down the page. */
function Spread({ p, i }: { p: Project; i: number }) {
  const shot = imagesFor(p.id, p.image)[0]?.src
  const flip = i % 2 === 1
  return (
    <article className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16" aria-labelledby={`v2-p-${p.id}`}>
      <motion.div className={`v2-shot group ${flip ? 'lg:order-2' : ''}`} initial={{ clipPath: 'inset(12% 12% 12% 12% round 1.6rem)', opacity: 0 }}
        whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 1.6rem)', opacity: 1 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease }}>
        <Link href={`/projects/${p.id}`} className="block" aria-label={`Read about ${p.name}`} tabIndex={-1} onClick={() => play('open')}>
          <div className="transition-transform duration-700 ease-out group-hover:scale-[1.035]"><Preview project={p} image={shot} size="tall" /></div>
        </Link>
      </motion.div>
      <Stagger className={flip ? 'lg:order-1' : ''}>
        <Item><p className="flex items-center gap-3 font-mono text-[0.78rem] tracking-[0.14em] uppercase"><span className="text-ink">{pad(i + 1)}</span><span className="h-px w-8 bg-line" />{[p.category, p.dates].filter(Boolean).join(' · ')}</p></Item>
        <Item><h3 id={`v2-p-${p.id}`} className="mt-4 text-[clamp(1.7rem,3vw,2.4rem)] leading-tight">{p.name}</h3></Item>
        <Item><p className="mt-3 text-[1.08rem] text-ink">{p.summary}</p></Item>
        {p.role && <Item><p className="mt-2 text-[0.96rem]">My part: {p.role}{p.company ? ` at ${p.company}` : ''}.</p></Item>}
        {p.features.length > 0 && <Item><ul className="mt-5 grid gap-2">{p.features.slice(0, 3).map((f) => <li key={f} className="flex gap-2.5 text-[0.98rem]"><span className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-ink" />{f}</li>)}</ul></Item>}
        <Item><ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Technologies">{p.stack.slice(0, 6).map((s) => <li key={s} className="v2-badge"><Logo name={s} size={14} />{s}</li>)}</ul></Item>
        <Item>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href={`/projects/${p.id}`} className="btn btn-fill" onClick={() => play('open')}>Read the case study<Icon name="arrow" size={16} /></Link>
            {p.live && <a href={p.live} target="_blank" rel="noreferrer" className="v2-link">Live demo<Icon name="arrow" size={14} /></a>}
            {p.repo ? <a href={p.repo} target="_blank" rel="noreferrer" className="v2-link"><Icon name="github" size={15} />GitHub</a> : <span className="text-[0.9rem]">Private client code</span>}
          </div>
        </Item>
      </Stagger>
    </article>
  )
}

export function Work() {
  return (
    <section id="work" className="v2-wrap scroll-mt-24 py-20 lg:py-28" aria-labelledby="v2-work">
      <SectionHead id="v2-work" label="Selected work" title="Products used by real customers and bank staff." intro="Each one opens a full case study: the problem, what I built, how it works and what it changed." />
      <div className="grid gap-24 lg:gap-32">
        {projects.map((p, i) => <Spread key={p.id} p={p} i={i} />)}
      </div>
      {moreWork.length > 0 && (
        <Rise className="mt-28">
          <h3 className="text-[1.5rem]">More work</h3>
          <ul className="mt-5 border-t border-line">
            {moreWork.map((m) => (
              <li key={m.name} className="v2-row grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[1fr_1.6fr_auto] md:items-center">
                <span className="text-[1.08rem] text-ink">{m.name}</span>
                <span className="text-[0.98rem]">{m.text}</span>
                {m.live ? <a className="v2-link" href={m.live} target="_blank" rel="noreferrer">Visit<Icon name="arrow" size={14} /></a> : <span />}
              </li>
            ))}
          </ul>
        </Rise>
      )}
    </section>
  )
}
