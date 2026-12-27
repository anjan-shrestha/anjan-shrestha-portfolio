import { education, experience, focus, headings, stack } from '../content'
import bundle from '../bundle.json'
import { PulseCard } from './PulseCard'
import { SpotlightCard } from './SpotlightCard'

function BundleCard() {
  const rows = [['3D loaded up front', bundle.before], ['3D split out', bundle.after]] as const
  return (
    <SpotlightCard className="p-6 lg:col-span-2">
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

export function Bento() {
  return (
    <section id="experience" tabIndex={-1} className="wrap py-24 lg:py-32">
      <h2 className="title mb-10">{headings.experience}</h2>
      <div className="grid gap-5 lg:grid-cols-5">
        <SpotlightCard className="p-6 sm:p-8 lg:col-span-3 lg:row-span-3">
          <ol className="grid gap-9">
            {experience.map((e) => (
              <li key={e.role} className="border-l border-line pl-6">
                <h3 className="text-[1.25rem] leading-snug font-semibold tracking-tight">{e.role}, {e.company}</h3>
                <p className="mt-1 font-mono text-[0.84rem]">{e.dates}</p>
                <ul className="mt-3 grid list-disc gap-2 pl-4 marker:text-edge">{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </li>
            ))}
          </ol>
        </SpotlightCard>
        <SpotlightCard className="p-6 lg:col-span-2">
          <h3 className="text-[1.35rem] leading-snug font-semibold tracking-tight">{focus.title}</h3>
          <p className="mt-3">{focus.text}</p>
        </SpotlightCard>
        <PulseCard className="lg:col-span-2" />
        <BundleCard />
        <SpotlightCard className="p-6 sm:p-8 lg:col-span-3">
          <h3 className="mb-5 text-[1.15rem] font-semibold">Core stack</h3>
          <dl className="grid gap-5 sm:grid-cols-2">
            {stack.map((g) => <div key={g.group}><dt className="mb-2 text-ink">{g.group}</dt><dd className="flex flex-wrap gap-1.5">{g.items.map((i) => <span key={i} className="pill">{i}</span>)}</dd></div>)}
          </dl>
        </SpotlightCard>
        <SpotlightCard className="p-6 sm:p-8 lg:col-span-2">
          <h3 className="mb-5 text-[1.15rem] font-semibold">Education and training</h3>
          <ul className="grid gap-4">{education.map((e) => <li key={e.name}><span className="block text-ink">{e.name}</span>{e.place}<span className="block font-mono text-[0.84rem]">{e.dates}</span></li>)}</ul>
        </SpotlightCard>
      </div>
    </section>
  )
}
