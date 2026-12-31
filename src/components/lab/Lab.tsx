import Link from 'next/link'
import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import { headings, lab, projects, type LabDemo } from '../../content'
import { setMoodSource } from '../../lib/avatarMood'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'
import { Reveal } from '../Reveal'
import { CacheRace } from './CacheRace'
import { FormBuilder } from './FormBuilder'
import { FormMapping } from './FormMapping'
import { KycFlow } from './KycFlow'
import { Valuation } from './Valuation'
import { MotionPrefs } from '../MotionPrefs'

const demos: Record<LabDemo['demo'], ComponentType> = { kyc: KycFlow, mapping: FormMapping, valuation: Valuation, builder: FormBuilder, cache: CacheRace }

function LabInner() {
  const ref = useRef<HTMLElement>(null)
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setMoodSource({ lab: e.isIntersecting }), { rootMargin: '-35% 0px -35% 0px' })
    if (ref.current) io.observe(ref.current)
    return () => { io.disconnect(); setMoodSource({ lab: false }) }
  }, [])
  const at = Math.min(index, lab.length - 1), item = lab[at]
  if (!item) return null
  const Demo = demos[item.demo] ?? KycFlow
  const project = projects.find((p) => p.name === item.project)
  const pick = (i: number) => { if (i !== at) play('select'); setIndex(i) }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const next = (at + step + lab.length) % lab.length
    pick(next); (e.currentTarget.children[next] as HTMLElement).focus()
  }
  return (
    <section id="lab" ref={ref} tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left"><h2 className="title">{headings.lab}</h2><p className="mt-4 mb-8 max-w-[60ch] text-[1.1rem]">{headings.labIntro}</p></Reveal>
      <Reveal side="grow">
        {lab.length > 1 && <div className="tabs" role="tablist" aria-label="Demos" onKeyDown={onKey}>
          {lab.map((d, i) => <button key={i} type="button" role="tab" id={`demo-${i}`} aria-controls="demo-panel" aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => pick(i)}>{d.title}</button>)}
        </div>}
        <motion.div key={at} role={lab.length > 1 ? 'tabpanel' : undefined} id="demo-panel" aria-labelledby={lab.length > 1 ? `demo-${at}` : undefined} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}
          className="card grid lg:grid-cols-[1fr_330px]">
          <div className="min-w-0 p-5 sm:p-8"><h3 className="text-[1.45rem] font-semibold tracking-tight">{item.title}</h3><p className="mt-1 mb-7 max-w-[60ch]">{item.text}</p><Demo /></div>
          <aside className="border-line bg-raise p-6 max-lg:rounded-b-[inherit] max-lg:border-t sm:p-8 lg:rounded-r-[inherit] lg:border-l">
            {item.project && <h4 className="text-[1.15rem] font-semibold text-ink">In {item.project}</h4>}
            {project && <p className="mt-1">{project.summary}</p>}
            <ul className="mt-6 grid gap-4">{item.points.map((p) => <li key={p} className="flex gap-3 text-ink"><span className="mt-0.5 text-accent"><Icon name="check" size={18} /></span>{p}</li>)}</ul>
            {project && <Link href={`/projects/${project.id}`} className="btn mt-7" onClick={() => play('open')}>How it was built</Link>}
          </aside>
        </motion.div>
      </Reveal>
    </section>
  )
}

/** Wrapped so its animations respect visitors who reduce motion. */
export function Lab() {
  return <MotionPrefs><LabInner /></MotionPrefs>
}
