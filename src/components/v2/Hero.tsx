import { motion, useScroll, useTransform } from 'motion/react'
import { facts, hero, site } from '../../content'
import { chatOpen } from '../../lib/actions'
import { useReduced } from '../../lib/preferences'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'
import { LookingPortrait } from './LookingPortrait'
import { Cycle, Magnetic, Words, ease } from './motion'

const roles = () => [...new Set([site.role, ...hero.subtitle.split('|').map((s) => s.trim())].filter(Boolean))]

function Fact({ f, align, delay }: { f: { value: string; label: string }; align: 'left' | 'right'; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, x: align === 'left' ? -16 : 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay, ease }}
      className={`border-t border-line pt-4 ${align === 'right' ? 'lg:text-right' : ''}`}>
      <p className="text-[2.2rem] leading-none font-semibold tracking-tight text-ink">{f.value}</p>
      <p className="mt-2 text-[0.92rem]">{f.label}</p>
    </motion.div>
  )
}

/**
 * A centred opening, like the cover of a magazine: the name large across the page, the role changing beneath it,
 * and the portrait that follows the pointer on a stage in the middle, with the key facts either side.
 */
export function Hero() {
  const reduced = useReduced()
  const { scrollY } = useScroll()
  // Gentle depth: the stage sinks a little as the page scrolls.
  const stageY = useTransform(scrollY, [0, 700], [0, reduced ? 0 : 60])
  const left = facts.slice(0, 2), right = facts.slice(2, 4)
  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-16 text-center sm:pt-40" aria-labelledby="v2-title">
      <div className="v2-wrap">
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}
          className="mx-auto flex w-fit items-center gap-2 rounded-full border border-line bg-card/80 py-1 pr-4 pl-1.5 text-[0.88rem] text-ink backdrop-blur">
          <span className="grid size-6 place-items-center rounded-full bg-[#e7f6ec]"><span className="size-2 rounded-full bg-[#1f9d55]" /></span>{site.status}
        </motion.p>
        <h1 id="v2-title" className="mt-9 text-ink">
          <span className="sr-only">I&apos;m {site.name}</span>
          <span aria-hidden className="block">
            <Words text="I'm" className="block text-[clamp(1.25rem,2.2vw,1.6rem)] font-normal tracking-normal text-body" />
            <Words text={site.name} delay={0.12} className="mt-2 block text-[clamp(3rem,10.5vw,8.6rem)] leading-[0.9]" />
          </span>
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.5 }}
          className="mx-auto mt-7 flex w-fit flex-wrap items-baseline justify-center gap-x-2 text-[clamp(1.1rem,2vw,1.4rem)] text-ink">
          <Cycle items={roles()} className="font-medium" /><span className="text-body">· {site.location}</span>
        </motion.p>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.6, ease }} className="mx-auto mt-4 max-w-[50ch] text-[1.08rem]">{site.tagline}</motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.72, ease }} className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Magnetic><a href="#work" className="btn btn-fill" onClick={() => play('select')}>{hero.primary}<Icon name="arrow" size={16} /></a></Magnetic>
          <Magnetic><button type="button" className="btn" onClick={() => { play('open'); chatOpen.set(true) }}><Icon name="chat" size={17} />{hero.secondary}</button></Magnetic>
        </motion.div>
        <div className="mt-16 grid items-end gap-10 text-left lg:grid-cols-[1fr_minmax(0,420px)_1fr] lg:gap-14">
          <div className="grid grid-cols-2 gap-6 max-lg:order-2 lg:grid-cols-1 lg:gap-10">{left.map((f, i) => <Fact key={f.label} f={f} align="left" delay={0.9 + i * 0.1} />)}</div>
          <motion.div style={{ y: stageY }} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.3, ease }} className="relative">
            <LookingPortrait />
          </motion.div>
          <div className="grid grid-cols-2 gap-6 max-lg:order-3 lg:grid-cols-1 lg:gap-10">{right.map((f, i) => <Fact key={f.label} f={f} align="right" delay={1 + i * 0.1} />)}</div>
        </div>
      </div>
    </section>
  )
}
