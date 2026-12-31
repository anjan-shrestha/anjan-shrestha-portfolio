import Link from 'next/link'
import { experience, projects, site, type Project } from '../content'
import { imagesFor } from '../lib/projectImages'
import { CodeDiff } from './CodeDiff'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Gallery } from './ProjectGallery'
import { Preview } from './Preview'
import { Reveal } from './Reveal'

const paragraphs = (t: string) => t.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
const story = [['The problem', 'problem'], ['How it is built', 'architecture'], ['The hard part', 'challenge'], ['The result', 'impact']] as const

/** The job this project was built in, when its company matches one in Experience. */
const jobFor = (p: Project) => experience.find((j) => p.company && j.company.trim().toLowerCase() === p.company.trim().toLowerCase())

function Heading({ id, n, children }: { id: string; n: number; children: React.ReactNode }) {
  return <h2 id={id} className="flex scroll-mt-28 items-baseline gap-3 text-[clamp(1.5rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.025em]"><span className="font-mono text-[0.85rem] font-normal text-accent">{String(n).padStart(2, '0')}</span>{children}</h2>
}

/** A full page for one project: what it is, what you did, how it works and what it changed. */
export function ProjectDetail({ project: p, back = '/projects', pad = 'pt-28 pb-20 lg:pt-36' }: { project: Project; back?: string; pad?: string }) {
  const i = projects.indexOf(p)
  const prev = projects[(i - 1 + projects.length) % projects.length], next = projects[(i + 1) % projects.length]
  const images = imagesFor(p.id, p.image)
  const job = jobFor(p)
  const did = p.contributions.length ? p.contributions : p.role ? [`${p.role}.`] : []
  const told = story.filter(([, k]) => p.breakdown[k])
  const parts = [
    ...(p.overview || told.length ? [['overview', 'Overview']] : []),
    ...(did.length ? [['what-i-did', 'What I did']] : []),
    ...(p.flow.length ? [['how-it-works', 'How it works']] : []),
    ...(p.features.length ? [['features', 'Key features']] : []),
    ...(p.tradeoff.title ? [['trade-off', 'A decision I made']] : []),
  ] as [string, string][]
  const n = (id: string) => parts.findIndex(([x]) => x === id) + 1
  const facts = [
    ['Client', p.client], ['Built at', p.company.trim().toLowerCase() === p.client.trim().toLowerCase() ? '' : p.company], ['When', p.dates], ['My role', job ? `${p.role} (${job.role})` : p.role], ['Category', p.category],
  ].filter(([, v]) => v) as [string, string][]

  return (
    <article className={`wrap ${pad}`}>
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-[0.92rem]">
        <Link href={back} className="inline-flex items-center gap-1 hover:text-ink"><Icon name="left" size={16} />All projects</Link>
        <span aria-hidden>/</span><span className="text-ink" aria-current="page">{p.name}</span>
      </nav>

      <header className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <Reveal side="left">
          <p className="eyebrow">{[p.category, p.dates].filter(Boolean).join(' · ')}</p>
          <h1 className="mt-4 text-[clamp(2.3rem,6vw,4.2rem)] leading-[1.02] font-semibold tracking-[-0.04em]">{p.name}</h1>
          <p className="mt-5 max-w-[52ch] text-[1.2rem] text-ink">{p.summary}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {p.live && <a className="btn btn-fill" href={p.live} target="_blank" rel="noreferrer">Visit the live site<Icon name="arrow" size={16} /></a>}
            {p.repo ? <a className="btn" href={p.repo} target="_blank" rel="noreferrer"><Icon name="github" size={17} />Source code</a> : <span className="pill">Private client code</span>}
          </div>
        </Reveal>
        <Reveal side="right"><dl className="card grid gap-4 p-5 sm:p-6">
          {facts.map(([k, v]) => <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-3 text-[0.96rem]"><dt>{k}</dt><dd className="text-ink">{v}</dd></div>)}
          {p.stack.length > 0 && <div className="grid grid-cols-[6.5rem_1fr] gap-3 text-[0.96rem]"><dt>Stack</dt><dd className="text-ink">{p.stack.length} technologies</dd></div>}
        </dl></Reveal>
      </header>

      <Reveal side="grow" className="mt-12">
        <Gallery images={images} name={p.name} fallback={<div className="overflow-hidden rounded-xl border border-line"><Preview project={p} size="tall" /></div>} />
      </Reveal>

      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_17rem] lg:gap-16">
        <div className="grid min-w-0 gap-16">
          {n('overview') > 0 && <section aria-labelledby="overview"><Reveal>
            <Heading id="overview" n={n('overview')}>Overview</Heading>
            <div className="mt-5 grid max-w-[68ch] gap-4 text-[1.08rem]">{paragraphs(p.overview).map((t, k) => <p key={k} className={k === 0 ? 'text-ink' : ''}>{t}</p>)}</div>
            {told.length > 0 && <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              {told.map(([label, k]) => <div key={k} className="card p-5"><dt className="text-[0.8rem] tracking-widest uppercase">{label}</dt><dd className="mt-2 text-ink">{p.breakdown[k]}</dd></div>)}
            </dl>}
          </Reveal></section>}

          {n('what-i-did') > 0 && <section aria-labelledby="what-i-did"><Reveal>
            <Heading id="what-i-did" n={n('what-i-did')}>What I did</Heading>
            {job && <p className="mt-3">As {job.role} at {job.company}, {job.dates.replace(/\s+to\s+/i, ' to ')}.</p>}
            <ol className="mt-6 grid gap-3">
              {did.map((d, k) => (
                <li key={d} className="flex gap-4 rounded-xl border border-line bg-card p-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-raise font-mono text-[0.85rem] text-accent">{k + 1}</span>
                  <span className="text-ink">{d}</span>
                </li>
              ))}
            </ol>
          </Reveal></section>}

          {n('how-it-works') > 0 && <section aria-labelledby="how-it-works"><Reveal>
            <Heading id="how-it-works" n={n('how-it-works')}>How it works</Heading>
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {p.flow.map((s, k) => (
                <li key={s.title} className="relative rounded-xl border border-line bg-card p-4">
                  <p className="font-mono text-[0.78rem] text-accent">Step {k + 1}</p>
                  <p className="mt-1 font-semibold text-ink">{s.title}</p>
                  <p className="mt-1 text-[0.94rem]">{s.detail}</p>
                </li>
              ))}
            </ol>
          </Reveal></section>}

          {n('features') > 0 && <section aria-labelledby="features"><Reveal>
            <Heading id="features" n={n('features')}>Key features</Heading>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {p.features.map((f) => <li key={f} className="flex gap-3 text-ink"><span className="mt-0.5 text-accent"><Icon name="check" size={19} /></span>{f}</li>)}
            </ul>
          </Reveal></section>}

          {n('trade-off') > 0 && <section aria-labelledby="trade-off"><Reveal>
            <Heading id="trade-off" n={n('trade-off')}>A decision I made</Heading>
            <div className="mt-6"><CodeDiff {...p.tradeoff} /></div>
          </Reveal></section>}
        </div>

        <aside className="grid content-start gap-8 lg:sticky lg:top-28 lg:self-start">
          {parts.length > 1 && <nav aria-label="On this page" className="max-lg:hidden">
            <p className="mb-2 text-[0.8rem] tracking-widest uppercase">On this page</p>
            <ul className="grid border-l border-line">{parts.map(([id, label]) => <li key={id}><a href={`#${id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 hover:border-edge hover:text-ink">{label}</a></li>)}</ul>
          </nav>}
          {p.stack.length > 0 && <div>
            <p className="mb-3 text-[0.8rem] tracking-widest uppercase">Built with</p>
            <ul className="flex flex-wrap gap-1.5">{p.stack.map((s) => <li key={s} className="pill !inline-flex items-center gap-1.5"><Logo name={s} size={14} />{s}</li>)}</ul>
          </div>}
          <div className="card p-5">
            <p className="font-semibold text-ink">Building something similar?</p>
            <p className="mt-1 text-[0.94rem]">I am happy to talk through it.</p>
            <a className="btn btn-fill mt-4 w-full" href={`mailto:${site.email}?subject=${encodeURIComponent(`About ${p.name}`)}`}><Icon name="mail" size={17} />Email me</a>
          </div>
        </aside>
      </div>

      {projects.length > 1 && <nav aria-label="More projects" className="mt-20 grid gap-4 border-t border-line pt-10 sm:grid-cols-2">
        {[['Previous', prev], ['Next', next]].map(([label, q]) => {
          const x = q as Project
          return (
            <Link key={label as string} href={`/projects/${x.id}`} className={`card group flex flex-col gap-1 p-5 transition-colors hover:border-edge ${label === 'Next' ? 'sm:items-end sm:text-right' : ''}`}>
              <span className="inline-flex items-center gap-1 text-[0.85rem]">{label === 'Previous' && <Icon name="left" size={15} />}{label as string} project{label === 'Next' && <Icon name="right" size={15} />}</span>
              <span className="text-[1.2rem] font-semibold tracking-tight text-ink group-hover:text-accent">{x.name}</span>
              <span className="text-[0.92rem]">{x.summary}</span>
            </Link>
          )
        })}
      </nav>}
    </article>
  )
}
