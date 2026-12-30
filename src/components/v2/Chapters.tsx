import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { education, experience } from '../../content'
import { useReduced } from '../../lib/preferences'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'
import { buildChapters } from './story'

const pad = (n: number) => String(n).padStart(2, '0')

/** The path so far, one chapter at a time. Buttons, dots and the arrow keys all move it. */
export function Chapters() {
  const chapters = buildChapters(education, experience)
  const [at, setAt] = useState(chapters.length - 1)
  const reduced = useReduced()
  if (!chapters.length) return null
  const c = chapters[at]
  const go = (n: number) => { const next = Math.min(chapters.length - 1, Math.max(0, n)); if (next !== at) play(next > at ? 'next' : 'back'); setAt(next) }
  return (
    <div role="group" aria-roledescription="carousel" aria-label="The path so far" tabIndex={0} className="card p-6 sm:p-10"
      onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1) } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1) } }}>
      <div className="flex items-center justify-between font-mono text-[0.8rem] tracking-[0.14em] uppercase">
        <span>Chapter</span><span className="text-ink">{pad(at + 1)}/{pad(chapters.length)}</span>
      </div>
      <div className="mt-6 min-h-[13rem] sm:min-h-[11rem]" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={c.id} initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <p className="font-mono text-[clamp(2.4rem,7vw,4.4rem)] leading-none text-accent">{c.year}</p>
            <h3 className="mt-4 text-[clamp(1.6rem,3.6vw,2.4rem)] leading-tight font-semibold">{c.title}</h3>
            <p className="mt-2 text-ink">{c.place} <span className="ml-2 rounded-full bg-badge px-2.5 py-0.5 font-mono text-[0.75rem] text-on-badge">{c.kind}</span></p>
            <p className="mt-1 font-mono text-[0.85rem]">{c.dates}</p>
            {c.text && <p className="mt-4 max-w-2xl text-[1.05rem]">{c.text}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-8 flex items-center justify-between gap-4">
        <ol className="flex flex-wrap gap-2" aria-label="Chapters">
          {chapters.map((x, i) => <li key={x.id}><button type="button" onClick={() => go(i)} aria-label={`Chapter ${i + 1}: ${x.title}, ${x.year}`} aria-current={i === at} className={`h-2.5 rounded-full transition-all ${i === at ? 'w-8 bg-accent' : 'w-2.5 bg-line hover:bg-edge'}`} /></li>)}
        </ol>
        <div className="flex gap-2">
          <button type="button" className="icon-btn border border-line" aria-label="Previous chapter" disabled={at === 0} onClick={() => go(at - 1)}><Icon name="left" /></button>
          <button type="button" className="icon-btn border border-line" aria-label="Next chapter" disabled={at === chapters.length - 1} onClick={() => go(at + 1)}><Icon name="right" /></button>
        </div>
      </div>
    </div>
  )
}
