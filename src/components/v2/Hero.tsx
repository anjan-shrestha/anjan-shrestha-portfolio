import { hero, site, ticker } from '../../content'

const spots: [number, number, number][] = [[6, 8, -5], [58, 6, 4], [70, 30, -4], [2, 34, 4], [64, 56, -5], [4, 62, 5], [56, 82, -3], [10, 86, 3]]

export function Hero() {
  const words = [...new Set([...hero.keywords, ...ticker])].slice(0, spots.length)
  return (
    <section className="mx-auto grid min-h-screen w-[min(1120px,100%-2rem)] items-center gap-10 pt-28 pb-12 lg:grid-cols-[1.05fr_0.95fr]" aria-labelledby="v2-title">
      <div>
        <p className="flex w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pr-4 pl-1 text-[0.9rem] text-ink shadow-sm">
          <img src="/images/avatar-cartoon.png" alt="" className="size-8 rounded-full bg-raise object-cover object-top" />{site.status}
        </p>
        <h1 id="v2-title" className="mt-7 text-[clamp(2.6rem,6.4vw,5rem)] leading-[1] font-semibold text-ink">
          Clear banking interfaces, <span className="bg-gradient-to-r from-accent to-edge bg-clip-text text-transparent">built to ship.</span>
        </h1>
        <p className="mt-6 max-w-lg text-[1.1rem]"><span className="text-ink">{site.name}</span>, {site.role.toLowerCase()} in {site.location}. {site.tagline}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#work" className="btn btn-fill">View selected work ↓</a>
          <a href="#contact" className="btn">Say hello</a>
        </div>
      </div>
      <div className="relative mx-auto aspect-[4/4.6] w-full max-w-md overflow-hidden rounded-[2.2rem] border border-line bg-gradient-to-b from-[#ece6ff] to-[#d9ceff] shadow-[0_40px_80px_-40px_rgb(91_61_245/0.5)]" aria-hidden>
        {words.map((w, i) => (
          <span key={w} className="v2-float absolute z-0 rounded-full border border-line bg-card/85 px-3 py-1 font-mono text-[0.76rem] text-body" style={{ left: `${spots[i][0]}%`, top: `${spots[i][1]}%`, ['--r' as string]: `${spots[i][2]}deg`, animationDelay: `${-i * 0.9}s` }}>{w}</span>
        ))}
        <img src="/images/avatar-cartoon.png" alt="" className="absolute inset-x-0 bottom-0 z-10 mx-auto h-[82%] w-auto object-contain object-bottom" />
      </div>
    </section>
  )
}
