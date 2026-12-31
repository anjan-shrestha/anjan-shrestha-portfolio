import Link from 'next/link'
import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { effects, projects, story } from '../content'
import { useReduced } from '../lib/preferences'
import { play, playStep } from '../lib/sound'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Reveal } from './Reveal'
import { MotionPrefs } from './MotionPrefs'

const Line = ({ w, on }: { w: string; on?: boolean }) => <span className="block h-2.5 rounded-full transition-colors duration-500" style={{ width: w, background: on ? 'var(--accent)' : 'var(--line)' }} />
const fields = ['Full name', 'Client code', 'Address']

/** One application record. Each stage adds to it, so nothing the customer did is lost. */
function Record({ stage }: { stage: number }) {
  // Opens by grid row. Animating height to 'auto' makes Motion reset the scroll position, which stops smooth scrolling through this section.
  const grow = { style: { display: 'grid' }, initial: { opacity: 0, gridTemplateRows: '0fr', x: 40 }, animate: { opacity: 1, gridTemplateRows: '1fr', x: 0 }, exit: { opacity: 0, gridTemplateRows: '0fr', x: -40 }, transition: { duration: 0.45 / effects.speed } }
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
        {stage >= 1 && <motion.div key="docs" {...grow}><div className="min-h-0 overflow-hidden"><div className="flex gap-3 pt-4">{['Citizenship', 'Photo'].map((d) => <span key={d} className="flex flex-1 items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-[0.88rem] text-ink"><span className="text-accent"><Icon name="check" size={16} /></span>{d}</span>)}</div></div></motion.div>}
        {stage === 2 && <motion.div key="call" {...grow}><div className="min-h-0 overflow-hidden"><div className="flex gap-3 pt-4">{['Customer', 'Bank officer'].map((d, i) => <span key={d} className="grid h-28 flex-1 content-center justify-items-center gap-2 rounded-lg bg-raise text-[0.82rem]"><span className="block size-9 rounded-full" style={{ background: i ? 'var(--edge)' : 'var(--line)' }} />{d}</span>)}</div></div></motion.div>}
        {stage >= 3 && <motion.div key="stages" {...grow}><div className="min-h-0 overflow-hidden"><div className="grid gap-2 pt-5 text-[0.88rem]">{['Checked', 'Verified', 'Authorized'].map((s, i) => { const done = stage > 3 || i === 0; return <span key={s} className={`flex items-center gap-2.5 ${done ? 'text-ink' : ''}`}><span className={`grid size-5 place-items-center rounded-full transition-colors duration-500 ${done ? 'bg-fill text-on-fill' : 'border border-line'}`} style={{ transitionDelay: `${i * 160}ms` }}>{done && <Icon name="check" size={13} />}</span>{s}</span> })}</div></div></motion.div>}
      </AnimatePresence>
    </div>
  )
}

const Tech = ({ items }: { items: string[] }) => <span className="mt-3 flex flex-wrap gap-2">{items.map((t) => <span key={t} className="pill !inline-flex items-center gap-1.5 !text-ink"><Logo name={t} size={15} />{t}</span>)}</span>

function Intro() {
  const project = projects.find((p) => p.name === story.project)
  return (
    <Reveal side="left" className="wrap pt-24 lg:pt-32">
      <h2 className="title max-w-[18ch]">{story.title}</h2>
      {story.intro && <p className="mt-5 max-w-[60ch] text-[1.1rem]">{story.intro}</p>}
      {project && <Link href={`/projects/${project.id}`} className="btn mt-7" onClick={() => play('open')}>See how {project.name} is built</Link>}
    </Reveal>
  )
}

function StoryInner() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReduced()
  const [stage, setStage] = useState(0)
  const last = useRef(0)
  const count = story.steps.length
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    const next = Math.min(count - 1, Math.max(0, Math.floor(p * count)))
    if (next === last.current) return
    last.current = next; setStage(next); playStep(next)
  })
  // Tied to the scroll position: the steps and the record slide in from each side, then drift away together.
  const { scrollYProgress: enter } = useScroll({ target: ref, offset: ['start end', 'start start'] })
  const { scrollYProgress: leave } = useScroll({ target: ref, offset: ['end end', 'end start'] })
  const seen = useTransform(enter, [0.3, 0.9], [0, 1])
  const fromLeft = useTransform(enter, [0.3, 1], [-110, 0]), fromRight = useTransform(enter, [0.3, 1], [150, 0]), turn = useTransform(enter, [0.3, 1], [5, 0])
  const gone = useTransform(leave, [0.05, 0.6], [1, 0]), lift = useTransform(leave, [0, 0.7], [0, -90]), shrink = useTransform(leave, [0, 0.7], [1, 0.93])
  const move = effects.reveal
  if (!count) return null
  // The record always ends approved, even if steps are added or removed in the CMS.
  const shown = count === 1 ? 4 : Math.round((stage / (count - 1)) * 4)
  if (reduced) return (
    <>
      <Intro />
      <section className="wrap grid gap-10 pt-12 lg:grid-cols-2">
        <ol className="grid gap-7">{story.steps.map((s) => <li key={s.title}><h3 className="text-[1.25rem] font-semibold">{s.title}</h3><p className="mt-1">{s.text}</p><Tech items={s.tech} /></li>)}</ol>
        <div className="self-center"><Record stage={4} /></div>
      </section>
    </>
  )
  return (
    <>
      <Intro />
      <section ref={ref} aria-label={story.title} style={{ height: `${count * 70 + 60}vh` }}>
        <div className="sticky top-0 flex min-h-dvh items-center pt-20 pb-6">
          <motion.div className="wrap grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16" style={move ? { opacity: gone, y: lift, scale: shrink } : undefined}>
            <motion.div className="relative pl-7 lg:pl-10" style={move ? { x: fromLeft, opacity: seen } : undefined}>
              <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-line" aria-hidden><motion.span className="block h-full origin-top rounded-full bg-accent" style={{ scaleY: scrollYProgress }} /></span>
              <ol>
                {story.steps.map((s, i) => (
                  <motion.li key={s.title} aria-current={i === stage ? 'step' : undefined} initial={false} animate={{ x: i === stage ? 0 : -8, opacity: i === stage ? 1 : 0.38 }} transition={{ duration: 0.4 / effects.speed }}>
                    <h3 className="text-[clamp(1.35rem,3.4vw,2.75rem)] leading-[1.2] font-semibold tracking-[-0.035em]">{s.title}</h3>
                    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ${i === stage ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}><div className="max-w-[46ch] overflow-hidden text-[1.05rem]"><p className="pt-1">{s.text}</p><Tech items={s.tech} /><span className="block h-4" /></div></div>
                  </motion.li>
                ))}
              </ol>
            </motion.div>
            <motion.div className="flex min-h-[380px] items-center" style={move ? { x: fromRight, rotate: turn, opacity: seen } : undefined}><Record stage={shown} /></motion.div>
          </motion.div>
        </div>
      </section>
    </>
  )
}

/** Wrapped so its animations respect visitors who reduce motion. */
export function Story() {
  return <MotionPrefs><StoryInner /></MotionPrefs>
}
