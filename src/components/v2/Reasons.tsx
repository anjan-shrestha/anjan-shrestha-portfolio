import { site } from '../../content'
import { Icon } from '../Icon'

const cards = [
  { icon: 'cycle', text: 'Are tired of long forms that lose what people have typed' },
  { icon: 'check', text: 'Want KYC and onboarding that customers can actually finish' },
  { icon: 'code', text: 'Are looking for a developer who understands banking' },
] as const

export function Reasons() {
  return (
    <section className="mx-auto w-[min(1120px,100%-2rem)] py-16 text-center" aria-labelledby="v2-reasons">
      <h2 id="v2-reasons" className="text-[clamp(1.8rem,4vw,2.8rem)] leading-tight">So, listen. If you</h2>
      <ul className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <li key={c.text} className="rounded-3xl border border-line bg-card/70 p-6">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-raise text-ink"><Icon name={c.icon} size={20} /></span>
            <p className="mt-4 text-[0.98rem] text-ink">{c.text}</p>
          </li>
        ))}
      </ul>
      <a href={`mailto:${site.email}`} className="btn btn-fill mt-8">Let&apos;s work together <Icon name="arrow" size={16} /></a>
    </section>
  )
}
