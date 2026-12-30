import { hero, site, ticker } from '../../content'

const spots: [number, number, number][] = [[4, 10, -6], [12, 34, 4], [3, 58, -4], [16, 80, 5], [76, 6, 5], [86, 30, -4], [79, 56, 4], [90, 78, -5], [22, 8, 3], [68, 86, -3]]

export function Hero() {
  const words = [...new Set([...hero.keywords, ...ticker])].slice(0, spots.length)
  return (
    <section className="relative mx-auto flex min-h-screen w-[min(1120px,100%-2rem)] flex-col items-center px-2 pt-28 text-center" aria-labelledby="v2-title">
      <p className="flex items-center gap-2 rounded-full border border-line bg-card py-1 pr-4 pl-1 text-[0.9rem] text-ink shadow-sm">
        <img src="/images/avatar-cartoon.png" alt="" className="size-8 rounded-full bg-raise object-cover object-top" />{site.name}
      </p>
      <h1 id="v2-title" className="mt-7 text-[clamp(2.6rem,7.4vw,5.4rem)] leading-[1] font-semibold text-ink">
        Clear banking interfaces,<br /><span className="text-body">built to ship.</span>
      </h1>
      <p className="mt-6 max-w-xl text-[1.1rem]">{site.role} in {site.location}. {site.tagline}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href="#work" className="btn btn-fill">View selected work ↓</a>
        <a href="#contact" className="btn">Say hello</a>
      </div>
      <div className="relative mt-10 flex w-full flex-1 items-end justify-center" aria-hidden>
        {words.map((w, i) => (
          <span key={w} className="v2-float absolute rounded-full border border-line bg-card/80 px-3 py-1 font-mono text-[0.78rem] text-body max-sm:hidden" style={{ left: `${spots[i][0]}%`, top: `${spots[i][1]}%`, ['--r' as string]: `${spots[i][2]}deg`, animationDelay: `${-i * 0.9}s` }}>{w}</span>
        ))}
        <img src="/images/avatar-cartoon.png" alt="" className="relative z-10 max-h-[26rem] w-auto object-contain object-bottom" />
      </div>
    </section>
  )
}
