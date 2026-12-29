import Link from 'next/link'
import { effects, experience, lab, projects } from '../content'
import { play } from '../lib/sound'
import { Icon } from './Icon'
import { Reveal } from './Reveal'
import { SpotlightCard } from './SpotlightCard'

type Card = { href: string; eyebrow: string; title: string; text: string; icon: 'code' | 'play' | 'chat' | 'file' | 'mail' }

/** The way into each page of the site, shown on the homepage. */
export function Explore() {
  const cards: (Card | false)[] = [
    { href: '/projects', eyebrow: `${projects.length} case studies`, title: 'Projects', text: 'Banking, enterprise and AI work, with the problem, the build and the result.', icon: 'code' },
    effects.playground && { href: '/playground', eyebrow: '8 games', title: 'Playground', text: 'Two realistic 3D games, a fighter plane shooter, puzzles and more. Beat the high score.', icon: 'play' },
    effects.lab && { href: '/lab', eyebrow: `${lab.length} live demos`, title: 'Lab', text: 'Small interactive demos that show how the real systems work.', icon: 'chat' },
    { href: '/experience', eyebrow: `${experience.length} roles`, title: 'Experience', text: 'Where I have worked, what I use, and where I studied.', icon: 'file' },
    { href: '/contact', eyebrow: 'Say hello', title: 'Contact', text: 'Have a project, a job or an idea? Send a message.', icon: 'mail' },
  ]
  return (
    <section id="explore" tabIndex={-1} aria-labelledby="explore-title" className="wrap pt-12 pb-16 lg:py-24">
      <Reveal side="left" className="mb-9">
        <p className="eyebrow mb-3">Explore</p>
        <h2 id="explore-title" className="title max-w-[18ch]">Pick a place to start</h2>
      </Reveal>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
        {cards.filter((c): c is Card => !!c).map((c, i) => (
          <Reveal key={c.href} side="grow" delay={i * 0.06} className={`grid ${i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
            <SpotlightCard className="glow-border">
              <Link href={c.href} onClick={() => play('select')} className="flex h-full flex-col gap-2 p-6 no-underline">
                <span className="flex items-center justify-between text-accent"><span className="eyebrow">{c.eyebrow}</span><Icon name={c.icon} /></span>
                <span className="mt-1 text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] text-ink">{c.title}</span>
                <span>{c.text}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-ink">Open<Icon name="arrow" size={16} /></span>
              </Link>
            </SpotlightCard>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
