import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { headings, moreWork, projects, type Project } from '../content'
import { play } from '../lib/sound'
import { breakdown } from '../lib/actions'
import { BreakdownDrawer } from './BreakdownDrawer'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Preview } from './Preview'
import { Reveal } from './Reveal'
import { SpotlightCard } from './SpotlightCard'

const filters = ['All', ...new Set(projects.map((p) => p.category).filter(Boolean))]
const hasBreakdown = (p: Project) => Object.values(p.breakdown).some(Boolean) || p.flow.length > 0 || !!p.tradeoff.title

export function Projects() {
  const [filter, setFilter] = useState('All')
  const openName = breakdown.use()
  const open = projects.find((p) => p.name === openName) ?? null
  const shown = projects.filter((p) => filter === 'All' || p.category === filter)
  return (
    <section id="projects" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left" className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <h2 className="title max-w-[17ch]">{headings.projects}</h2>
        {filters.length > 2 && <div className="seg flex-wrap" role="group" aria-label="Filter projects">
          {filters.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => { play('select'); setFilter(f) }}>{f}</button>)}
        </div>}
      </Reveal>
      <div className="grid gap-5 md:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p, i) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="grid">
              <Reveal side={i % 2 ? 'right' : 'left'} className="grid"><SpotlightCard className="flex flex-col">
                <Preview project={p} />
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-[1.45rem] leading-tight font-semibold tracking-[-0.02em]">{p.name}</h3>
                  <p className="mt-2">{p.summary}</p>
                  {p.role && <p className="mt-1 text-ink">{p.role}.</p>}
                  <ul className="mt-4 mb-6 flex flex-wrap gap-1.5" aria-label="Stack">{p.stack.map((s) => <li key={s} className="pill !inline-flex items-center gap-1.5"><Logo name={s} size={14} />{s}</li>)}</ul>
                  <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3">
                    {hasBreakdown(p) && <button type="button" className="btn" aria-label={`Engineering breakdown: ${p.name}`} onClick={() => { play('open'); breakdown.set(p.name) }}>Engineering breakdown</button>}
                    {p.live && <a className="link inline-flex items-center gap-1" href={p.live} target="_blank" rel="noreferrer">Live site<Icon name="arrow" size={16} /></a>}
                    {p.repo ? <a className="link" href={p.repo} target="_blank" rel="noreferrer">Code</a> : <span className="text-[0.92rem]">Private client code</span>}
                  </div>
                </div>
              </SpotlightCard></Reveal>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {moreWork.length > 0 && <><h3 className="mt-16 mb-4 text-[1.3rem] font-semibold tracking-tight">More work</h3>
      <ul className="border-t border-line">
        {moreWork.map((m) => (
          <li key={m.name} className="border-b border-line"><Reveal className="grid items-center gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_1.5fr_170px]">
            <span className="text-ink">{m.name}{m.live && <a className="link ml-3" href={m.live} target="_blank" rel="noreferrer" aria-label={`Visit ${m.name}`}>Visit</a>}</span>
            <span>{m.text}</span>
            {m.image && <img src={m.image} alt={`Homepage of ${m.name}`} width="1280" height="800" loading="lazy" className="w-[170px] rounded-lg border border-line" />}
          </Reveal></li>
        ))}
      </ul></>}
      <BreakdownDrawer project={open} onClose={() => { if (breakdown.get()) play('close'); breakdown.set('') }} />
    </section>
  )
}
