import type { Block, Page } from '../content'
import { isUpload, safeUrl } from '../schema'
import { Reveal } from './Reveal'

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case 'heading': return <h2 className="mt-8 text-[1.75rem] leading-tight tracking-[-0.025em]">{b.text}</h2>
    case 'text': return <>{b.text.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i} className="text-[1.1rem] whitespace-pre-line">{p}</p>)}</>
    case 'list': return <ul className="grid list-disc gap-2 pl-5 text-[1.1rem] marker:text-edge">{b.text.split('\n').filter((l) => l.trim()).map((l, i) => <li key={i}>{l}</li>)}</ul>
    case 'quote': return <blockquote className="my-4 text-[1.5rem] leading-snug tracking-tight whitespace-pre-line text-ink">{b.text}</blockquote>
    case 'code': return <pre className="code rounded-xl border border-line bg-card text-ink" tabIndex={0}><code>{b.text}</code></pre>
    case 'image': return b.url && (safeUrl(b.url) || isUpload(b.url)) ? <img src={b.url} alt={b.text} loading="lazy" className="w-full rounded-xl border border-line" /> : null
    case 'button': return safeUrl(b.url) ? <a className="btn btn-fill mt-2 justify-self-start" href={b.url}>{b.text}</a> : null
  }
}
export function PageView({ page }: { page: Page }) {
  return (
    <article className="wrap max-w-[760px] pt-32 pb-28 lg:pt-40">
      <h1 className="text-[clamp(2.4rem,6vw,4rem)] leading-[1.02] tracking-[-0.04em]">{page.title}</h1>
      {page.intro && <p className="mt-5 text-[1.25rem]">{page.intro}</p>}
      <div className="mt-12 grid gap-5">{page.blocks.map((b, i) => <Reveal key={i} className="grid gap-5"><BlockView block={b} /></Reveal>)}</div>
    </article>
  )
}
export const NotFound = () => (
  <div className="wrap max-w-[760px] pt-40 pb-28">
    <h1 className="text-[clamp(2.4rem,6vw,4rem)] leading-[1.02] tracking-[-0.04em]">This page doesn't exist</h1>
    <p className="mt-5 mb-8 text-[1.15rem]">It may have been moved or unpublished.</p>
    <a className="btn btn-fill" href="/">Go to the homepage</a>
  </div>
)
