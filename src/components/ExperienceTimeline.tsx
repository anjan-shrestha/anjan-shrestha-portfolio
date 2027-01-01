import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { motion, useScroll, useSpring } from 'motion/react'
import { effects, experience, type Job } from '../content'
import { useReduced } from '../lib/preferences'
import { duration, groupByCompany, isCurrent, yearRows, type Group } from '../lib/timeline'
import { Logo } from './Logo'

const ease = [0.2, 0.75, 0.2, 1] as const

/**
 * True once the element's top has passed 60% of the way down the screen, which is where the line's tip is.
 * Years above the screen count too, so jumping down the page or reloading halfway leaves nothing unlit behind.
 */
function useReached(ref: RefObject<HTMLElement | null>) {
  const [hit, setHit] = useState(false)
  useEffect(() => {
    if (hit) return
    const check = () => { const el = ref.current; if (el && el.getBoundingClientRect().top < innerHeight * 0.6) setHit(true) }
    check()
    window.addEventListener('scroll', check, { passive: true }); window.addEventListener('resize', check)
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check) }
  }, [hit, ref])
  return hit
}

/** The dot for one year on the line. It lights up when the line reaches it; this year's dot keeps a soft pulse. */
function Dot({ on, now, still }: { on: boolean; now: boolean; still: boolean }) {
  return (
    <span className="tl-dot" data-on={on || still || undefined} data-now={now || undefined} aria-hidden>
      <motion.span className="tl-dot-core" initial={false} animate={still ? undefined : { scale: on ? 1 : 0.55 }} transition={{ duration: 0.5, ease }} />
    </span>
  )
}

/** Slides in once its year is reached. Without motion it simply shows. */
function Enter({ show, still, delay = 0, children, className }: { show: boolean; still: boolean; delay?: number; children: ReactNode; className?: string }) {
  if (still) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 26 }} animate={show ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.7 / effects.speed, delay: delay / effects.speed, ease }}>{children}</motion.div>
  )
}

/** The full details of a company, shown in its most recent year. */
function Details({ g, now, show, still }: { g: Group<Job>; now: Date; show: boolean; still: boolean }) {
  const first = g.items[0]
  const many = g.items.length > 1
  const len = duration(g.dates, now)
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
      <Enter show={show} still={still} delay={0.1}>
        <h3 className="text-[1.4rem] leading-tight font-semibold tracking-tight">{g.company}</h3>
        {!many && <p className="mt-1 text-ink">{first.role}</p>}
        {first.location && <p className="text-[0.95rem]">{first.location}</p>}
        <p className="mt-1 font-mono text-[0.84rem]">{g.dates}</p>
        <p className="mt-2 flex flex-wrap gap-2 text-[0.8rem]">
          {len && <span className="rounded-full border border-line px-2.5 py-0.5 font-mono">{len}</span>}
          {isCurrent(g.dates, now) && <span className="rounded-full bg-badge px-2.5 py-0.5 font-mono text-on-badge">Now</span>}
        </p>
      </Enter>
      <div className="mt-5 grid gap-9 lg:mt-0">
        {g.items.map((e, k) => (
          <Enter key={e.role} show={show} still={still} delay={0.2 + k * 0.12}>
            {many && <h4 className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 text-[1.1rem] font-semibold tracking-tight text-ink">{e.role}<span className="font-mono text-[0.84rem] font-normal text-body">{e.dates}</span></h4>}
            {e.summary && <p className="text-[1.08rem] text-ink">{e.summary}</p>}
            <ul className={`grid list-disc gap-2 pl-5 marker:text-edge ${e.summary ? 'mt-4' : ''}`}>
              {e.points.map((p, n) => still ? <li key={p}>{p}</li> : (
                <motion.li key={p} initial={{ opacity: 0, x: -12 }} animate={show ? { opacity: 1, x: 0 } : undefined} transition={{ duration: 0.5 / effects.speed, delay: (0.35 + k * 0.12 + n * 0.07) / effects.speed, ease }}>{p}</motion.li>
              ))}
            </ul>
            {!!e.tech?.length && <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies used">{e.tech.map((t) => <li key={t} className="skill !w-auto !px-3 !py-1.5"><Logo name={t} size={18} generic /><span>{t}</span></li>)}</ul>}
          </Enter>
        ))}
      </div>
    </div>
  )
}

/** One calendar year: its number, its dot on the line, and the work done in it. */
function Year({ row, first, groups, now, still }: { row: ReturnType<typeof yearRows>[number]; first: boolean; groups: Group<Job>[]; now: Date; still: boolean }) {
  const ref = useRef<HTMLLIElement>(null)
  const reached = useReached(ref)
  const on = still || reached
  return (
    <li ref={ref} className="tl-year relative border-t border-line py-9 pl-10 first:border-t-0 sm:pl-14 md:grid md:grid-cols-[8.5rem_1fr] md:gap-10">
      {/* The dot sits with the year, so it rides down the line while the year stays pinned. */}
      <div className="relative md:sticky md:top-28 md:self-start">
        <Dot on={on} now={first} still={still} />
        <p className={`tl-num font-mono text-[2.4rem] leading-none tracking-tight md:text-[3.4rem] ${first ? 'text-accent' : 'text-ink'}`} data-on={on || undefined}>{row.year}</p>
      </div>
      <ul className="mt-5 grid gap-10 md:mt-0">
        {row.entries.length === 0 && <li className="text-[0.95rem]">No role recorded</li>}
        {row.entries.map((en, k) => {
          const g = groups[en.job]
          if (!en.last) return (
            <li key={g.company}><Enter show={on} still={still} delay={0.1 + k * 0.1} className="flex flex-wrap items-baseline justify-between gap-x-6 rounded-xl border border-line px-5 py-3">
              <p><span className="font-semibold text-ink">{g.company}</span>, {g.items.map((i) => i.role).join(' and ')}</p>
              <p className="font-mono text-[0.84rem]">{en.months}{en.started ? ' · started' : ' · continued'}</p>
            </Enter></li>
          )
          return <li key={g.company}><Details g={g} now={now} show={on} still={still} /></li>
        })}
      </ul>
    </li>
  )
}

/**
 * Work history, one row per calendar year, newest first. A company's full details sit in its most recent year.
 * A line runs down the left and draws itself as the visitor scrolls; each year's dot lights up as the line reaches it
 * and the work in that year slides in. Visitors who reduce motion get the finished timeline at once.
 */
export function ExperienceTimeline() {
  const now = new Date()
  const groups = groupByCompany(experience, now)
  const rows = yearRows(groups.map((g) => ({ role: '', company: g.company, dates: g.dates })), now)
  const reduced = useReduced()
  // The server cannot know a visitor's motion setting, so the first draw is always the animated version, matching the
  // server's HTML. Right after, visitors who reduce motion (or when scroll effects are off) get the still timeline.
  // Switching before that point left the server's hidden styles in place, and the entries stayed invisible.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const still = mounted && (reduced || !effects.reveal)
  const wrap = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start 60%', 'end 60%'] })
  const grow = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  return (
    <div ref={wrap} className="relative">
      <span className="tl-rail" aria-hidden />
      <motion.span className="tl-fill" style={still ? undefined : { scaleY: grow }} aria-hidden />
      <ol suppressHydrationWarning>
        {rows.map((row, ri) => <Year key={row.year} row={row} first={ri === 0} groups={groups} now={now} still={still} />)}
      </ol>
    </div>
  )
}
