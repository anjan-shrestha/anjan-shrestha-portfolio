'use client'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { headings } from '../content'
import type { Route } from '../content'
import { Education } from '../components/Bento'
import { Contact } from '../components/Contact'
import { ExperienceTimeline } from '../components/ExperienceTimeline'
import { NotFound, PageView } from '../components/PageView'
import { ProjectDetail } from '../components/ProjectDetail'
import { Projects } from '../components/Projects'

const Lab = dynamic(() => import('../components/lab/Lab').then((m) => m.Lab), { ssr: false })
const Playground = dynamic(() => import('../components/playground/Playground').then((m) => m.Playground), { ssr: false })

/** Experience on its own page, for the layouts other than Classic. */
export function ExperiencePage({ pad = 'pt-24 pb-16 lg:py-28' }: { pad?: string }) {
  return (
    <section id="experience" tabIndex={-1} className={`wrap ${pad}`}>
      <p className="eyebrow">Where I have worked, newest first</p>
      <h1 className="title mt-4 mb-8">{headings.experience}</h1>
      <ExperienceTimeline />
      <h2 className="mt-16 mb-2 text-[1.6rem] font-semibold tracking-tight">Education and training</h2>
      <Education />
    </section>
  )
}

/**
 * Everything except the homepage, shared by the Portfolio v2 and Editorial layouts.
 * Each layout puts its own header, footer and colors around it.
 */
export function RouteContent({ route, pad }: { route: Route; pad?: string }) {
  const key = route.project?.id ?? route.section ?? route.page?.slug ?? ''
  useEffect(() => { if (!location.hash) window.scrollTo({ top: 0 }) }, [key])
  if (route.project) return <ProjectDetail project={route.project} pad={pad} />
  if (route.page) return <PageView page={route.page} />
  switch (route.section) {
    case 'projects': return <Projects />
    case 'experience': return <ExperiencePage pad={pad} />
    case 'contact': return <Contact />
    case 'playground': return <Playground />
    case 'lab': return <Lab />
    default: return <NotFound />
  }
}
