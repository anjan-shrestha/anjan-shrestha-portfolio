import { education, experience, focus, headings, stack } from '../content'
import bundle from '../bundle.json'
import { PulseCard } from './PulseCard'
import { Logo } from './Logo'
import { Reveal } from './Reveal'
import { duration, groupByCompany, isCurrent, yearRows } from '../lib/timeline'
import { SpotlightCard } from './SpotlightCard'

function BundleCard() {
  const rows = [['3D loaded up front', bundle.before], ['3D split out', bundle.after]] as const
  return (
    <SpotlightCard className="h-full p-6">
      <h3 className="text-[1.15rem] font-semibold">What this page loads first</h3>
      <dl className="mt-5 grid gap-4">
        {rows.map(([label, kb], i) => (
          <div key={label}>
            <div className="flex justify-between text-[0.95rem]"><dt>{label}</dt><dd className="font-mono text-ink">{kb} KB</dd></div>
            <div className="mt-1.5 h-2.5 rounded-full bg-raise"><div className="h-full rounded-full" style={{ width: `${(kb / bundle.before) * 100}%`, background: i ? 'var(--accent)' : 'var(--body)' }} /></div>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[0.92rem]">JavaScript, gzipped, measured from this site's build.</p>
    </SpotlightCard>
  )
}

const yearsOf = (dates: string) => [...dates.matchAll(/\b(?:19|20)\d{2}\b/g)].map((m) => Number(m[0]))

/** One row per calendar year. A company's full details sit in its most recent year; earlier years show a short line. */
function Jobs() {
  const now = new Date()
  const groups = groupByCompany(experience, now)
  const rows = yearRows(groups.map((g) => ({ role: '', company: g.company, dates: g.dates })), now)
  return (
    <ol suppressHydrationWarning>
      {rows.map((row, ri) => (
        <li key={row.year} className="border-t border-line py-9 first:border-t-0 md:grid md:grid-cols-[8.5rem_1fr] md:gap-10">
          <p className={`font-mono text-[2.4rem] leading-none tracking-tight md:sticky md:top-28 md:self-start md:text-[3.4rem] ${ri === 0 ? 'text-accent' : 'text-ink'}`}>{row.year}</p>
          <ul className="mt-5 grid gap-10 md:mt-0">
            {row.entries.length === 0 && <li className="text-[0.95rem]">No role recorded</li>}
            {row.entries.map((en) => {
              const g = groups[en.job]
              const first = g.items[0]
              const many = g.items.length > 1
              if (!en.last) return (
                <li key={g.company} className="flex flex-wrap items-baseline justify-between gap-x-6 rounded-xl border border-line px-5 py-3">
                  <p><span className="font-semibold text-ink">{g.company}</span>, {g.items.map((i) => i.role).join(' and ')}</p>
                  <p className="font-mono text-[0.84rem]">{en.months}{en.started ? ' · started' : ' · continued'}</p>
                </li>
              )
              const len = duration(g.dates, now)
              return (
                <li key={g.company} className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
                  <div>
                    <h3 className="text-[1.4rem] leading-tight font-semibold tracking-tight">{g.company}</h3>
                    {!many && <p className="mt-1 text-ink">{first.role}</p>}
                    {first.location && <p className="text-[0.95rem]">{first.location}</p>}
                    <p className="mt-1 font-mono text-[0.84rem]">{g.dates}</p>
                    <p className="mt-2 flex flex-wrap gap-2 text-[0.8rem]">
                      {len && <span className="rounded-full border border-line px-2.5 py-0.5 font-mono">{len}</span>}
                      {isCurrent(g.dates, now) && <span className="rounded-full bg-badge px-2.5 py-0.5 font-mono text-on-badge">Now</span>}
                    </p>
                  </div>
                  <div className="mt-5 grid gap-9 lg:mt-0">
                    {g.items.map((e) => (
                      <div key={e.role}>
                        {many && <h4 className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 text-[1.1rem] font-semibold tracking-tight text-ink">{e.role}<span className="font-mono text-[0.84rem] font-normal text-body">{e.dates}</span></h4>}
                        {e.summary && <p className="text-[1.08rem] text-ink">{e.summary}</p>}
                        <ul className={`grid list-disc gap-2 pl-5 marker:text-edge ${e.summary ? 'mt-4' : ''}`}>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
                        {!!e.tech?.length && <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies used">{e.tech.map((t) => <li key={t} className="skill !w-auto !px-3 !py-1.5"><Logo name={t} size={18} generic /><span>{t}</span></li>)}</ul>}
                      </div>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </li>
      ))}
    </ol>
  )
}

function Education() {
  return (
    <ol>
      {education.map((e) => {
        const y = yearsOf(e.dates)
        return (
          <li key={e.name} className="grid grid-cols-[5.5rem_1fr] gap-x-6 border-t border-line py-6 first:border-t-0 md:grid-cols-[8.5rem_1fr] md:gap-x-10">
            <p className="font-mono text-[1.5rem] leading-none text-ink md:text-[2rem]">{y.at(-1) ?? ''}</p>
            <div><h3 className="text-[1.15rem] font-semibold tracking-tight">{e.name}</h3><p>{e.place}</p><p className="font-mono text-[0.84rem]">{e.dates}</p></div>
          </li>
        )
      })}
    </ol>
  )
}

export function Bento() {
  return (
    <section id="experience" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left">
        <p className="eyebrow">Where I have worked, newest first</p>
        <h2 className="title mt-4 mb-8">{headings.experience}</h2>
      </Reveal>
      <Reveal><Jobs /></Reveal>
      <Reveal><h3 className="mt-16 mb-2 text-[1.6rem] font-semibold tracking-tight">Education and training</h3><Education /></Reveal>
      <div className="mt-16 grid gap-5 lg:grid-cols-3">
        <Reveal side="left"><SpotlightCard className="h-full p-6">
          <h3 className="text-[1.35rem] leading-snug font-semibold tracking-tight">{focus.title}</h3>
          <p className="mt-3">{focus.text}</p>
        </SpotlightCard></Reveal>
        <Reveal delay={0.08}><PulseCard className="h-full" /></Reveal>
        <Reveal side="right" delay={0.16}><BundleCard /></Reveal>
        <Reveal side="grow" className="lg:col-span-3"><SpotlightCard className="p-6 sm:p-8">
          <h3 className="mb-7 text-[1.35rem] font-semibold tracking-tight">Core stack</h3>
          <dl className="grid gap-x-8 gap-y-9 md:grid-cols-2">
            {stack.map((g) => <div key={g.group}><dt className="mb-3 text-ink">{g.group}</dt><dd><ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{g.items.map((i) => <li key={i} className="skill"><Logo name={i} size={24} generic /><span className="min-w-0">{i}</span></li>)}</ul></dd></div>)}
          </dl>
        </SpotlightCard></Reveal>
      </div>
    </section>
  )
}
