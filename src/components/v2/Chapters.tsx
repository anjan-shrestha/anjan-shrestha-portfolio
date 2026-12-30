import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { education, experience } from '../../content'
import { useReduced } from '../../lib/preferences'
import { play } from '../../lib/sound'
import { buildChapters } from './story'

/** The path so far as a vertical list of years. Click one, or use the arrow keys, to read it. */
export function Chapters() {
  const chapters = buildChapters(education, experience)
  const [at, setAt] = useState(chapters.length - 1)
  const reduced = useReduced()
  if (!chapters.length) return null
  const c = chapters[at]
  const go = (n: number) => { const next = Math.min(chapters.length - 1, Math.max(0, n)); if (next !== at) play(next > at ? 'next' : 'back'); setAt(next) }
  return (
    <div role="group" aria-label="The path so far" className="grid gap-6 md:grid-cols-[17rem_1fr]"
      onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(at + 1) } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1) } }}>
      <ol className="relative grid content-start gap-1 border-l border-line pl-1" aria-label="Chapters">
        {chapters.map((x, i) => (
          <li key={x.id}>
            <button type="button" onClick={() => go(i)} aria-current={i === at}
              className={`relative flex w-full items-baseline gap-3 rounded-xl py-2.5 pr-3 pl-5 text-left transition-colors ${i === at ? 'bg-badge text-on-badge' : 'hover:bg-raise'}`}>
              <span className={`absolute top-1/2 -left-[0.45rem] size-2.5 -translate-y-1/2 rounded-full border-2 ${i === at ? 'border-accent bg-accent' : 'border-edge bg-card'}`} aria-hidden />
              <span className="font-mono text-[0.95rem]">{x.year}</span>
              <span className={`min-w-0 truncate ${i === at ? 'font-semibold' : ''}`}>{x.title}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="card min-h-[16rem] p-6 sm:p-10" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={c.id} initial={reduced ? false : { opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? undefined : { opacity: 0, x: -12 }} transition={{ duration: 0.25 }}>
            <p className="font-mono text-[0.8rem] tracking-[0.14em] uppercase">Chapter {at + 1} of {chapters.length} · {c.kind}</p>
            <p className="mt-4 bg-gradient-to-r from-accent to-edge bg-clip-text font-mono text-[clamp(2.6rem,7vw,4.6rem)] leading-none text-transparent">{c.year}</p>
            <h3 className="mt-4 text-[clamp(1.6rem,3.6vw,2.4rem)] leading-tight font-semibold">{c.title}</h3>
            <p className="mt-2 text-ink">{c.place}</p>
            <p className="mt-1 font-mono text-[0.85rem]">{c.dates}</p>
            {c.text && <p className="mt-4 max-w-2xl text-[1.05rem]">{c.text}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
