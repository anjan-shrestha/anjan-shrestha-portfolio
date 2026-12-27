import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { story } from '../content'
import { useReduced } from '../lib/preferences'
import { Icon } from './Icon'

const Line = ({ w, on }: { w: string; on?: boolean }) => <span className="block h-2.5 rounded-full transition-colors duration-500" style={{ width: w, background: on ? 'var(--accent)' : 'var(--line)' }} />
const fields = ['Full name', 'Client code', 'Address']

/** One application record. Each stage adds to it, so nothing the customer did is lost. */
function Record({ stage }: { stage: number }) {
  const grow = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: 'auto' }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.4 } }
  return (
    <div className="card relative w-full overflow-hidden p-6 sm:p-7" role="img" aria-label="Illustration of one application moving through each stage">
      <div className="flex items-center justify-between"><span className="font-semibold text-ink">Account application</span><span className="pill">{['Draft', 'Documents', 'On a call', 'In review', 'Approved'][Math.min(stage, 4)]}</span></div>
      <div className="mt-5 grid gap-3">
        {fields.map((f, i) => (
          <div key={f} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 border-b border-line pb-3 text-[0.9rem]"><span>{f}</span>
            <span className="grid grid-flow-col gap-3"><Line w={['72%', '44%', '86%'][i]} />{stage === 3 && <motion.span initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}><Line w={['72%', '44%', '64%'][i]} on={i === 2} /></motion.span>}</span>
          </div>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {stage >= 1 && <motion.div key="docs" {...grow}><div className="flex gap-3 pt-4">{['Citizenship', 'Photo'].map((d) => <span key={d} className="flex flex-1 items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-[0.88rem] text-ink"><span className="text-accent"><Icon name="check" size={16} /></span>{d}</span>)}</div></motion.div>}
        {stage === 2 && <motion.div key="call" {...grow}><div className="flex gap-3 pt-4">{['Customer', 'Bank officer'].map((d, i) => <span key={d} className="grid h-28 flex-1 content-center justify-items-center gap-2 rounded-lg bg-raise text-[0.82rem]"><span className="block size-9 rounded-full" style={{ background: i ? 'var(--edge)' : 'var(--line)' }} />{d}</span>)}</div></motion.div>}
        {stage >= 3 && <motion.div key="stages" {...grow}><div className="grid gap-2 pt-5 text-[0.88rem]">{['Checked', 'Verified', 'Authorized'].map((s, i) => { const done = stage > 3 || i === 0; return <span key={s} className={`flex items-center gap-2.5 ${done ? 'text-ink' : ''}`}><span className={`grid size-5 place-items-center rounded-full transition-colors duration-500 ${done ? 'bg-fill text-on-fill' : 'border border-line'}`} style={{ transitionDelay: `${i * 160}ms` }}>{done && <Icon name="check" size={13} />}</span>{s}</span> })}</div></motion.div>}
      </AnimatePresence>
    </div>
  )
}

export function Story() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReduced()
  const [stage, setStage] = useState(0)
  const count = story.steps.length
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (p) => setStage(Math.min(count - 1, Math.max(0, Math.floor(p * count)))))
  if (!count) return null
  // The record always ends approved, even if steps are added or removed in the CMS.
  const shown = count === 1 ? 4 : Math.round((stage / (count - 1)) * 4)
  if (reduced) return (
    <section className="wrap grid gap-10 pt-24 lg:grid-cols-2">
      <div><h2 className="title">{story.title}</h2><ol className="mt-8 grid gap-6">{story.steps.map((s) => <li key={s.title}><h3 className="text-[1.25rem] font-semibold">{s.title}</h3><p className="mt-1">{s.text}</p></li>)}</ol></div>
      <div className="self-center"><Record stage={4} /></div>
    </section>
  )
  return (
    <section ref={ref} aria-label={story.title} style={{ height: `${count * 70 + 60}vh` }}>
      <div className="sticky top-0 flex min-h-dvh items-center pt-20 pb-6">
        <div className="wrap grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <h2 className="text-[1.15rem] !font-medium text-ink">{story.title}</h2>
            <ol className="mt-5 lg:mt-8">
              {story.steps.map((s, i) => (
                <li key={s.title} aria-current={i === stage ? 'step' : undefined}>
                  <h3 className={`text-[clamp(1.45rem,3.7vw,3rem)] leading-[1.15] font-semibold tracking-[-0.035em] transition-opacity duration-300 ${i === stage ? '' : 'opacity-25'}`}>{s.title}</h3>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-300 ${i === stage ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}><p className="max-w-[44ch] overflow-hidden text-[1.05rem]"><span className="block pt-1 pb-3">{s.text}</span></p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex min-h-[380px] items-center"><Record stage={shown} /></div>
        </div>
      </div>
    </section>
  )
}
