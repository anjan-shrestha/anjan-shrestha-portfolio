import { useEffect, useRef } from 'react'
import { headings } from '../../content'
import { setMoodSource } from '../../lib/avatarMood'
import { SpotlightCard } from '../SpotlightCard'
import { DotField } from './DotField'
import { KycFlow } from './KycFlow'
import { CacheRace } from './CacheRace'

export function Lab() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setMoodSource({ lab: e.isIntersecting }), { rootMargin: '-35% 0px -35% 0px' })
    io.observe(ref.current!)
    return () => { io.disconnect(); setMoodSource({ lab: false }) }
  }, [])
  return (
    <section id="lab" ref={ref} tabIndex={-1} className="wrap py-24 lg:py-32">
      <h2 className="title">{headings.lab}</h2>
      <p className="mt-4 mb-10 max-w-[56ch] text-[1.1rem]">{headings.labIntro}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        <SpotlightCard className="lg:row-span-2"><KycFlow /></SpotlightCard>
        <SpotlightCard><DotField /></SpotlightCard>
        <SpotlightCard><CacheRace /></SpotlightCard>
      </div>
    </section>
  )
}
