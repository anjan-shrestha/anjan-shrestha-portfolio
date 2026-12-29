import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { headings, moreWork, projects, type Project } from '../content'
import { play } from '../lib/sound'
import { breakdown } from '../lib/actions'
import { imagesFor } from '../lib/projectImages'
import { BreakdownDrawer } from './BreakdownDrawer'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Preview } from './Preview'
import { ProjectModal } from './ProjectModal'
import { Reveal } from './Reveal'
import { SpotlightCard } from './SpotlightCard'

// Known categories come first, in this order. Any other category follows.
const order = ['Web Applications', 'Enterprise Applications', 'Banking Systems', 'AI Projects', 'Personal Projects']

/** How many of the six columns each card takes. Pairs add up to six, and a lone last card takes the full row. */
export function spans(count: number) {
  const pattern = [4, 2, 2, 4, 3, 3]
  return Array.from({ length: count }, (_, i) => (i === count - 1 && i % 2 === 0 ? 6 : pattern[i % pattern.length]))
}
const col = { 2: 'lg:col-span-2', 3: 'lg:col-span-3', 4: 'lg:col-span-4', 6: 'lg:col-span-6' } as Record<number, string>

function Card({ project: p, span, onOpen }: { project: Project; span: number; onOpen: () => void }) {
  const thumb = imagesFor(p.id, p.image)[0]?.src
  return (
    <SpotlightCard className={`glow-border group flex h-full flex-col overflow-hidden ${span >= 4 ? 'lg:min-h-[420px]' : ''}`}>
      <button type="button" className="flex h-full flex-1 flex-col text-left" aria-label={`Open ${p.name}`} onClick={onOpen}>
        <div className={`min-h-0 ${span >= 4 ? 'flex-1' : ''}`}><Preview project={p} image={thumb} size={span >= 4 ? 'fill' : 'card'} /></div>
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><p className="eyebrow">{p.category}</p><span className="icon-btn !size-8 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden><Icon name="arrow" size={17} /></span></div>
          <h3 className="mt-2 text-[1.4rem] leading-tight font-semibold tracking-[-0.02em]">{p.name}</h3>
          <p className="mt-2 text-[0.98rem]">{p.summary}</p>
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
            {p.stack.slice(0, 4).map((s) => <li key={s} className="pill !inline-flex items-center gap-1.5"><Logo name={s} size={14} />{s}</li>)}
            {p.stack.length > 4 && <li className="pill">+{p.stack.length - 4}</li>}
          </ul>
        </div>
      </button>
    </SpotlightCard>
  )
}

export function Projects() {
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState<Project | null>(null)
  const openName = breakdown.use()
  const open = projects.find((p) => p.name === openName) ?? null
  const categories = useMemo(() => {
    const present = [...new Set(projects.map((p) => p.category).filter(Boolean))]
    return ['All', ...present.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))]
  }, [])
  const shown = projects.filter((p) => filter === 'All' || p.category === filter)
  const sizes = spans(shown.length)
  return (
    <section id="projects" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left" className="mb-10">
        <p className="eyebrow mb-3">Selected Work</p>
        <h2 className="title max-w-[20ch]">{headings.projects}</h2>
        {headings.projectsIntro && <p className="mt-4 max-w-[60ch] text-[1.1rem]">{headings.projectsIntro}</p>}
        {categories.length > 2 && <div className="seg mt-7 flex-wrap" role="group" aria-label="Filter projects">
          {categories.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => { play('select'); setFilter(f) }}>{f}{f !== 'All' && <span className="ml-1.5 font-mono text-[0.78rem] opacity-70">{projects.filter((p) => p.category === f).length}</span>}</button>)}
        </div>}
      </Reveal>
      <div className="grid gap-5 lg:grid-cols-6">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p, i) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }} className={`grid ${col[sizes[i]]}`}>
              <Reveal side={i % 2 ? 'right' : 'left'} className="grid"><Card project={p} span={sizes[i]} onOpen={() => { play('open'); setSelected(p) }} /></Reveal>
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
      <ProjectModal project={selected} onClose={() => { if (selected) play('close'); setSelected(null) }} />
      <BreakdownDrawer project={open} onClose={() => { if (breakdown.get()) play('close'); breakdown.set('') }} />
    </section>
  )
}
