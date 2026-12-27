import { site } from '../content'
import { copyEmail, goTo } from '../lib/actions'
import { AvatarCard } from './AvatarCard'
import { Icon } from './Icon'

export function Hero() {
  return (
    <section className="wrap grid items-center gap-10 pt-28 pb-14 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:pt-24">
      <div>
        <p className="mb-6 inline-flex items-center gap-3 text-[0.95rem] text-ink"><span className="live-dot ml-1" />{site.status}</p>
        <h1 className="text-[clamp(2.65rem,6.3vw,5.1rem)] leading-[0.98] font-semibold tracking-[-0.045em]">
          {site.headline.split(' ').map((w, i) => <span key={i}><span className="rise inline-block" style={{ animationDelay: `${i * 45}ms` }}>{w}</span> </span>)}
        </h1>
        <p className="mt-7 max-w-[54ch] text-[1.1rem]">{site.bio}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#projects" className="btn btn-fill" onClick={(e) => { e.preventDefault(); goTo('projects') }}>View projects</a>
          <button type="button" className="btn" onClick={() => void copyEmail()}><Icon name="copy" />Copy email</button>
        </div>
      </div>
      <AvatarCard />
    </section>
  )
}
