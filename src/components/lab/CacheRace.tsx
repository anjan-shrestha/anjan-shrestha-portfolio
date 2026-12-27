import { useState } from 'react'
import { motion } from 'motion/react'
import { useReduced } from '../../lib/preferences'
import { tick } from '../../lib/sound'

const screens = ['Client profile', 'KYC form', 'Documents', 'Review']
const FETCH = 420, HIT = 6

export function CacheRace() {
  const reduced = useReduced()
  const [run, setRun] = useState({ cached: false, id: 0 })
  const times = screens.map((_, i) => (run.cached && i ? HIT : FETCH))
  const total = times.reduce((a, b) => a + b, 0)
  const full = FETCH * screens.length
  const start = (cached: boolean) => { tick(); setRun((r) => ({ cached, id: r.id + 1 })) }
  return (
    <div className="p-6">
      <h3 className="text-[1.15rem] font-semibold">Four screens, one client record</h3>
      <p className="mt-1">See what a shared cache does to waiting time. Timings are simulated.</p>
      <div className="mt-5 grid gap-2.5" role="img" aria-label={`Total wait ${total} milliseconds ${run.cached ? 'with' : 'without'} cache`}>
        {screens.map((s, i) => {
          const offset = times.slice(0, i).reduce((a, b) => a + b, 0)
          return (
            <div key={s} className="grid grid-cols-[7.2rem_1fr] items-center gap-3 text-[0.9rem]"><span>{s}</span>
              <span className="relative h-3 rounded-full bg-raise">
                <motion.span key={run.id} className="bar absolute inset-y-0 min-w-1.5 rounded-full bg-accent" style={{ left: `${(offset / full) * 100}%`, width: `${(times[i] / full) * 100}%` }}
                  initial={reduced || !run.id ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: offset / 1000, duration: times[i] / 1000, ease: 'linear' }} />
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="seg" role="group" aria-label="Request strategy">
          <button type="button" aria-pressed={!run.cached} onClick={() => start(false)}>No cache</button>
          <button type="button" aria-pressed={run.cached} onClick={() => start(true)}>Shared cache</button>
        </div>
        <span className="font-mono text-ink">{total} ms</span>
      </div>
    </div>
  )
}
