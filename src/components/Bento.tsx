import { education, experience, focus, headings, stack } from '../content'
import bundle from '../bundle.json'
import { PulseCard } from './PulseCard'
import { Logo } from './Logo'
import { Reveal } from './Reveal'
import { duration, isCurrent, startYear, totalSpan } from '../lib/timeline'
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

/** One row per start year: the year, then each job that began in it, newest first. */
function Jobs() {
  const now = new Date()
  const groups: { year: number | null; jobs: typeof experience }[] = []
  for (const e of experience) {
    const year = startYear(e.dates, now)
    const g = groups.find((x) => x.year === year)
    if (g) g.jobs.push(e); else groups.push({ year, jobs: [e] })
  }
  return (
    <ol suppressHydrationWarning>
      {groups.map((g, gi) => (
        <li key={g.year ?? `n${gi}`} className="border-t border-line py-10 first:border-t-0 md:grid md:grid-cols-[8.5rem_1fr] md:gap-10">
          <p suppressHydrationWarning className={`font-mono text-[2.4rem] leading-none tracking-tight md:sticky md:top-28 md:self-start md:text-[3.4rem] ${gi === 0 ? 'text-accent' : 'text-ink'}`}>{g.year ?? ''}</p>
          <ul className="mt-5 grid gap-12 md:mt-0">
            {g.jobs.map((e) => {
              const len = duration(e.dates, now)
              return (
                <li key={e.role + e.company} className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
                  <div>
                    <h3 className="text-[1.4rem] leading-tight font-semibold tracking-tight">{e.company}</h3>
                    <p className="mt-1 text-ink">{e.role}</p>
                    {e.location && <p className="text-[0.95rem]">{e.location}</p>}
                    <p suppressHydrationWarning className="mt-1 font-mono text-[0.84rem]">{e.dates}</p>
                    <p suppressHydrationWarning className="mt-2 flex flex-wrap gap-2 text-[0.8rem]">
                      {len && <span className="rounded-full border border-line px-2.5 py-0.5 font-mono">{len}</span>}
                      {isCurrent(e.dates, now) && <span className="rounded-full bg-badge px-2.5 py-0.5 font-mono text-on-badge">Now</span>}
                    </p>
                  </div>
                  <div className="mt-5 lg:mt-0">
                    {e.summary && <p className="text-[1.08rem] text-ink">{e.summary}</p>}
                    <ul className={`grid list-disc gap-2 pl-5 marker:text-edge ${e.summary ? 'mt-4' : ''}`}>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
                    {!!e.tech?.length && <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies used">{e.tech.map((t) => <li key={t} className="skill !w-auto !px-3 !py-1.5"><Logo name={t} size={18} generic /><span>{t}</span></li>)}</ul>}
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
  const now = new Date()
  const span = totalSpan(experience, now)
  const first = Math.min(...experience.map((e) => startYear(e.dates, now) ?? Infinity))
  const companies = new Set(experience.map((e) => e.company)).size
  return (
    <section id="experience" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left">
        <p className="eyebrow">Where I have worked, newest first</p>
        <h2 className="title mt-4 mb-8">{headings.experience}</h2>
      </Reveal>
      {span && <Reveal><dl suppressHydrationWarning className="mb-12 grid max-w-3xl grid-cols-3 gap-3">
        {[[span, 'building software'], [String(companies), companies === 1 ? 'company' : 'companies'], [Number.isFinite(first) ? String(first) : '', 'first role']].map(([v, l]) => v && (
          <div key={l} className="card p-4 sm:p-5"><dd className="text-[1.15rem] leading-tight font-semibold text-ink sm:text-[1.6rem]">{v}</dd><dt className="mt-1 text-[0.88rem]">{l}</dt></div>
        ))}
      </dl></Reveal>}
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
