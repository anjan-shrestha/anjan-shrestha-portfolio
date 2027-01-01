import { experience, focus, site } from '../../content'
import { Icon } from '../Icon'
import { Item, Rise, SectionHead, Stagger } from './motion'

const strengths = [
  { icon: 'file', title: 'Long forms people finish', text: 'Account opening, KYC and approval flows that keep what people typed, check it as they go and guide them to the end.' },
  { icon: 'cycle', title: 'Live data, clearly shown', text: 'Portfolio values, market prices and workflow status that update in real time without the screen jumping around.' },
  { icon: 'code', title: 'Built to be maintained', text: 'Shared components, typed APIs agreed with backend and QA, and code reviewed so the next developer can move quickly.' },
] as const

/** Who you are: the profile from your CV, what you are focused on now, and what you are good at. */
export function About() {
  const now = experience[0]
  return (
    <section id="about" className="v2-wrap scroll-mt-24 py-20 lg:py-28" aria-labelledby="v2-about">
      <SectionHead id="v2-about" label="About" title="A frontend engineer for products that handle money and identity." />
      <div className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <Rise className="grid content-start gap-5 text-[1.12rem]">
          <p className="text-[1.35rem] leading-snug text-ink">{site.headline} {site.tagline}</p>
          <p>{site.bio}</p>
          {now && <p>Today I am a <span className="text-ink">{now.role}</span> at <span className="text-ink">{now.company}</span>. {now.summary}</p>}
        </Rise>
        <Rise delay={0.1}>
          <figure className="rounded-[1.6rem] border border-line bg-card p-7">
            <p className="v2-label">Current focus</p>
            <blockquote className="mt-4 text-[1.35rem] leading-snug text-ink">{focus.title}</blockquote>
            <figcaption className="mt-3">{focus.text}</figcaption>
          </figure>
        </Rise>
      </div>
      <Stagger as="ul" className="mt-14 grid gap-4 md:grid-cols-3">
        {strengths.map((s) => (
          <Item as="li" key={s.title} className="v2-card group p-7">
            <span className="grid size-11 place-items-center rounded-2xl bg-raise text-ink transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"><Icon name={s.icon} size={20} /></span>
            <h3 className="mt-5 text-[1.15rem] text-ink">{s.title}</h3>
            <p className="mt-2 text-[0.98rem]">{s.text}</p>
          </Item>
        ))}
      </Stagger>
    </section>
  )
}
