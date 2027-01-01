import { useRef } from 'react'
import { motion, useScroll, useSpring } from 'motion/react'
import { education, experience } from '../../content'
import { duration, isCurrent } from '../../lib/timeline'
import { Logo } from '../Logo'
import { Item, SectionHead, Stagger, ease } from './motion'

const range = (dates: string) => dates.replace(/\s+to\s+/i, ' — ')

/**
 * Work history on a centre line, newest first. Roles alternate left and right of the line with their dates on the
 * other side, and the line draws itself as the visitor scrolls. On phones it is one column beside the line.
 */
function Timeline() {
  const wrap = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start 70%', 'end 60%'] })
  const grow = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  const now = new Date()
  return (
    <div ref={wrap} className="relative">
      <span className="v2-line" aria-hidden />
      <motion.span className="v2-line v2-line-fill" style={{ scaleY: grow }} aria-hidden />
      {/* On wide screens each role overlaps the one before, as cards sit on alternate sides of the line. */}
      <ol className="grid gap-14 lg:gap-0 lg:[&>li+li]:-mt-40" suppressHydrationWarning>
        {experience.map((j, i) => {
          const left = i % 2 === 0
          const current = isCurrent(j.dates, now)
          return (
            <li key={`${j.company}-${j.role}`} className="relative grid gap-4 pl-12 lg:grid-cols-[1fr_4rem_1fr] lg:gap-0 lg:pl-0">
              <motion.span className="v2-node" data-now={current || undefined} initial={{ scale: 0.4, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true, margin: '0px 0px -35% 0px' }} transition={{ duration: 0.5, ease }} aria-hidden />
              <motion.div className={`lg:pt-1 ${left ? 'lg:order-3 lg:pl-4' : 'lg:order-1 lg:pr-4 lg:text-right'}`}
                initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, delay: 0.15 }}>
                <p className="font-mono text-[0.82rem] tracking-[0.08em] uppercase" suppressHydrationWarning>{range(j.dates)}</p>
                <p className="mt-1 text-[0.95rem]" suppressHydrationWarning>{duration(j.dates, now)}{current && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[0.72rem] text-on-fill">Now</span>}</p>
              </motion.div>
              <motion.article className={`v2-card p-7 ${left ? 'lg:order-1' : 'lg:order-3'}`}
                initial={{ opacity: 0, x: left ? -40 : 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8, ease }}>
                <h3 className="text-[1.3rem] leading-tight text-ink">{j.role}</h3>
                <p className="mt-1 text-[0.98rem]"><span className="text-ink">{j.company}</span>{j.location && ` · ${j.location}`}</p>
                {j.summary && <p className="mt-4 text-[1.02rem] text-ink">{j.summary}</p>}
                {j.points.length > 0 && <ul className="mt-4 grid gap-2">{j.points.map((p) => <li key={p} className="flex gap-2.5 text-[0.96rem]"><span className="mt-[0.6em] size-1 shrink-0 rounded-full bg-ink" />{p}</li>)}</ul>}
                {!!j.tech?.length && <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Technologies">{j.tech.map((t) => <li key={t} className="v2-badge"><Logo name={t} size={13} />{t}</li>)}</ul>}
              </motion.article>
              <span className="max-lg:hidden lg:order-2" />
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** The professional journey, then the learning journey. */
export function Journey() {
  return (
    <section id="experience" className="v2-wrap scroll-mt-24 py-20 lg:py-28" aria-labelledby="v2-experience">
      <SectionHead id="v2-experience" label="Experience" title="The journey so far." center />
      <Timeline />
      {education.length > 0 && (
        <div className="mx-auto mt-24 max-w-3xl">
          <h3 className="text-center text-[1.5rem]">Education and training</h3>
          <Stagger as="ol" className="mt-8 border-t border-line">
            {education.map((e) => (
              <Item as="li" key={e.name} className="v2-row grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_1fr]">
                <span className="font-mono text-[0.84rem]">{e.dates}</span>
                <span><span className="text-[1.05rem] text-ink">{e.name}</span>, {e.place}</span>
              </Item>
            ))}
          </Stagger>
        </div>
      )}
    </section>
  )
}
