import { education, experience, focus, headings, stack } from '../content'
import bundle from '../bundle.json'
import { PulseCard } from './PulseCard'
import { Logo } from './Logo'
import { Reveal } from './Reveal'
import { buildTimeline } from '../lib/timeline'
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

function Timeline() {
  const { rows, span, since } = buildTimeline(experience, new Date())
  if (!rows.length) return null
  return (
    <SpotlightCard className="p-6 sm:p-10" aria-labelledby="timeline-title">
      <div suppressHydrationWarning className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div>
          <p className="eyebrow">Career timeline</p>
          <h3 id="timeline-title" className="mt-3 text-[clamp(1.7rem,3.6vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.03em]">{span} building software for banks and brokers</h3>
        </div>
        {since && <p className="font-mono text-[0.95rem]">Since <span className="text-[1.6rem] text-ink">{since}</span></p>}
      </div>
      <ol suppressHydrationWarning className="mt-10 grid">
        {rows.map((row, n) => (
          <li key={row.year} className="grid grid-cols-[4.6rem_1.5rem_1fr] sm:grid-cols-[8rem_2rem_1fr]">
            <p className={`pt-1 text-right font-mono text-[1.5rem] leading-none sm:text-[2.6rem] ${n === 0 ? 'text-accent' : 'text-ink'}`}>{row.year}</p>
            <div className="relative" aria-hidden="true">
              <span className="absolute top-1 bottom-0 left-1/2 w-px -translate-x-1/2 bg-line" style={n === rows.length - 1 ? { bottom: 'auto', height: '0.5rem' } : undefined} />
              <span className={`absolute top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full border-2 ${n === 0 ? 'border-accent bg-accent' : 'border-edge bg-card'}`} />
            </div>
            <ul className={`grid content-start gap-3 ${n === rows.length - 1 ? '' : 'pb-9'}`}>
              {row.items.map((i) => (
                <li key={i.role + i.company} className={`rounded-xl border px-4 py-3 ${i.current ? 'border-accent bg-raise' : 'border-line bg-raise/60'}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <p className="text-[1.08rem] font-semibold text-ink">{i.role}</p>
                    <p className="font-mono text-[0.84rem]">{i.months}{i.current && <span className="ml-2 rounded-full bg-badge px-2 py-0.5 text-on-badge">Now</span>}</p>
                  </div>
                  <p className="mt-0.5">{i.company}</p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </SpotlightCard>
  )
}

export function Bento() {
  return (
    <section id="experience" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left"><h2 className="title mb-10">{headings.experience}</h2></Reveal>
      <div className="grid gap-5 lg:grid-cols-5">
        <Reveal side="grow" className="lg:col-span-5"><Timeline /></Reveal>
        <Reveal side="left" className="lg:col-span-3 lg:row-span-3"><SpotlightCard className="h-full p-6 sm:p-8">
          <h3 className="mb-7 text-[1.35rem] font-semibold tracking-tight">What I did in each role</h3>
          <ol className="grid gap-9">
            {experience.map((e) => (
              <li key={e.role} className="border-l border-line pl-6">
                <h4 className="text-[1.25rem] leading-snug font-semibold tracking-tight">{e.role}, {e.company}</h4>
                <p className="mt-1 font-mono text-[0.84rem]">{e.dates}</p>
                <ul className="mt-3 grid list-disc gap-2 pl-4 marker:text-edge">{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </li>
            ))}
          </ol>
        </SpotlightCard></Reveal>
        <Reveal side="right" className="lg:col-span-2"><SpotlightCard className="h-full p-6">
          <h3 className="text-[1.35rem] leading-snug font-semibold tracking-tight">{focus.title}</h3>
          <p className="mt-3">{focus.text}</p>
        </SpotlightCard></Reveal>
        <Reveal side="right" delay={0.08} className="lg:col-span-2"><PulseCard className="h-full" /></Reveal>
        <Reveal side="right" delay={0.16} className="lg:col-span-2"><BundleCard /></Reveal>
        <Reveal side="grow" className="lg:col-span-5"><SpotlightCard className="p-6 sm:p-8">
          <h3 className="mb-7 text-[1.35rem] font-semibold tracking-tight">Core stack</h3>
          <dl className="grid gap-x-8 gap-y-9 md:grid-cols-2">
            {stack.map((g) => <div key={g.group}><dt className="mb-3 text-ink">{g.group}</dt><dd><ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{g.items.map((i) => <li key={i} className="skill"><Logo name={i} size={24} generic /><span className="min-w-0">{i}</span></li>)}</ul></dd></div>)}
          </dl>
        </SpotlightCard></Reveal>
        <Reveal className="lg:col-span-5"><SpotlightCard className="p-6 sm:p-8">
          <h3 className="mb-5 text-[1.35rem] font-semibold tracking-tight">Education and training</h3>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{education.map((e) => <li key={e.name}><span className="block text-ink">{e.name}</span>{e.place}<span className="block font-mono text-[0.84rem]">{e.dates}</span></li>)}</ul>
        </SpotlightCard></Reveal>
      </div>
    </section>
  )
}
