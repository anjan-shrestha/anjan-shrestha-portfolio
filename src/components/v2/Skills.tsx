import { stack } from '../../content'
import { Logo } from '../Logo'
import { Item, SectionHead, Stagger } from './motion'

const pad = (n: number) => String(n).padStart(2, '0')

/** The stack as an index: one numbered row per group, the skills flowing beside it. */
export function Skills() {
  return (
    <section id="skills" className="v2-wrap scroll-mt-24 py-20 lg:py-28" aria-labelledby="v2-skills">
      <SectionHead id="v2-skills" label="Skills" title="The tools I reach for every day." />
      <ol className="border-t border-ink">
        {stack.map((g, i) => (
          <li key={g.group} className="v2-index grid gap-5 border-b border-line py-8 md:grid-cols-[4rem_15rem_1fr] md:gap-8">
            <span className="font-mono text-[0.85rem] text-body">{pad(i + 1)}</span>
            <h3 className="text-[1.4rem] leading-tight text-ink">{g.group}</h3>
            <Stagger as="ul" className="flex flex-wrap gap-2">
              {g.items.map((s) => <Item as="li" key={s}><span className="v2-skill"><Logo name={s} size={18} generic />{s}</span></Item>)}
            </Stagger>
          </li>
        ))}
      </ol>
    </section>
  )
}
