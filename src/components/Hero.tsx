import { site } from '../content'
import { copyEmail, goTo } from '../lib/actions'
import { AvatarCard } from './AvatarCard'
import { Icon } from './Icon'

export function Hero() {
  return (
    <section className="wrap grid items-center gap-10 pt-28 pb-14 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pt-24">
      <div>
        <p className="mb-5 text-[clamp(1.25rem,2vw,1.55rem)] font-medium tracking-[-0.02em] text-accent">{site.name}</p>
        <h1 className="text-[clamp(2.6rem,5.7vw,4.7rem)] leading-[1] font-semibold tracking-[-0.045em]">
          {site.headline.split(' ').map((w, i) => <span key={i}><span className="rise inline-block" style={{ animationDelay: `${i * 60}ms` }}>{w}</span> </span>)}
        </h1>
        {site.tagline && <p className="mt-6 max-w-[46ch] text-[1.2rem]">{site.tagline}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#projects" className="btn btn-fill" onClick={(e) => { e.preventDefault(); goTo('projects') }}>View projects</a>
          <button type="button" className="btn" onClick={() => void copyEmail()}><Icon name="copy" />Copy email</button>
        </div>
      </div>
      <AvatarCard />
    </section>
  )
}
