import { useEffect, useState } from 'react'
import { site } from '../content'
import { fallback, loadPulse } from '../lib/pulse'
import { SpotlightCard } from './SpotlightCard'

export function PulseCard({ className }: { className?: string }) {
  const [p, setPulse] = useState(fallback)
  useEffect(() => {
    let on = true
    void loadPulse(site.repo, (next) => on && setPulse(next))
    return () => { on = false }
  }, [])
  return (
    <SpotlightCard className={`flex flex-col p-6 ${className}`}>
      <h3 className="flex items-center gap-3 text-[1.15rem] font-semibold">{p.live && <span className="live-dot" />}Last shipped</h3>
      <p className="mt-4 text-[1.25rem] leading-snug break-words text-ink">{p.url ? <a className="link" href={p.url} target="_blank" rel="noreferrer">{p.title}</a> : p.title}</p>
      <p className="mt-1">{p.detail}</p>
      <p className="mt-auto flex flex-wrap gap-x-5 pt-5 font-mono text-[0.84rem]">
        {p.tests && <span className={p.tests.passed === p.tests.total ? 'text-accent' : 'text-bad'}>{p.tests.passed}/{p.tests.total} tests passed</span>}
        {p.time && <time dateTime={p.time}>{new Date(p.time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time>}
      </p>
    </SpotlightCard>
  )
}
