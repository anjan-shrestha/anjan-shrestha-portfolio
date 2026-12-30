import { chatOpen } from '../../lib/actions'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'
import { buildFaq } from './helpers'

const asks = ['What has Anjan built?', 'Does Anjan know Next.js?', 'How do I get in touch?']

export function Faq() {
  const items = buildFaq()
  return (
    <section id="faq" className="mx-auto w-[min(760px,100%-2rem)] scroll-mt-24 py-16" aria-labelledby="v2-faq">
      <h2 id="v2-faq" className="text-center text-[clamp(1.8rem,4vw,2.8rem)] leading-tight">In case you have questions</h2>
      <div className="mt-8 grid gap-3">
        {items.map((f) => (
          <details key={f.q} className="group rounded-2xl bg-card px-5 py-4 shadow-[0_8px_24px_-18px_rgb(11_11_11/0.35)]" onToggle={() => play('tap')}>
            <summary className="flex items-center justify-between gap-4 text-ink"><span>{f.q}</span><span className="text-[1.4rem] leading-none transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
            <p className="mt-3">{f.a}</p>
          </details>
        ))}
      </div>
      <div className="mt-14 rounded-[2rem] bg-raise p-8 text-center">
        <h3 className="text-[1.5rem] leading-tight">Still wondering if we are a fit?</h3>
        <p className="mx-auto mt-2 max-w-md">Ask the AI assistant on this site. It answers from my projects, skills and experience.</p>
        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {asks.map((q) => <li key={q}><button type="button" className="btn !min-h-10 !px-4 text-[0.9rem]" onClick={() => { play('open'); chatOpen.set(true) }}><Icon name="chat" size={16} />{q}</button></li>)}
        </ul>
      </div>
    </section>
  )
}
