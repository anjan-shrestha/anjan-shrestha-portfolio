import { useEffect, useRef } from 'react'
import type { Project } from '../content'
import { breakdown } from '../lib/actions'
import { setMoodSource } from '../lib/avatarMood'
import { imagesFor } from '../lib/projectImages'
import { play } from '../lib/sound'
import { Gallery } from './ProjectGallery'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Preview } from './Preview'

export const hasBreakdown = (p: Project) => Object.values(p.breakdown).some(Boolean) || p.flow.length > 0 || !!p.tradeoff.title

/** Everything about one project: gallery, role, features, technologies and links. */
export function ProjectModal({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!project) return
    const dialog = ref.current!
    dialog.showModal()
    dialog.scrollTop = 0
    setMoodSource({ breakdown: true })
    document.documentElement.style.overflow = 'hidden'
    return () => { dialog.close(); setMoodSource({ breakdown: false }); document.documentElement.style.overflow = '' }
  }, [project])

  const images = project ? imagesFor(project.id, project.image) : []
  return (
    <dialog ref={ref} className="project-modal" aria-labelledby="project-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {project && (
        <div className="p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow">{project.category}{project.client ? ` · ${project.client}` : ''}</p>
              <h2 id="project-title" className="mt-2 text-[clamp(1.7rem,4vw,2.4rem)] leading-tight font-semibold tracking-[-0.03em]">{project.name}</h2>
            </div>
            <button type="button" className="icon-btn shrink-0" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
          </div>
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
            <div className="min-w-0"><Gallery images={images} name={project.name} fallback={<div className="overflow-hidden rounded-xl border border-line"><Preview project={project} size="tall" /></div>} /></div>
            <div className="grid content-start gap-6">
              <p className="text-[1.08rem] text-ink">{project.summary}</p>
              {project.role && <div><h3 className="mb-1 text-[0.8rem] tracking-widest uppercase">Role &amp; contributions</h3><p className="text-ink">{project.role}.</p>{project.breakdown.impact && <p className="mt-2">{project.breakdown.impact}</p>}</div>}
              {project.features.length > 0 && <div><h3 className="mb-2 text-[0.8rem] tracking-widest uppercase">Key features</h3>
                <ul className="grid gap-2">{project.features.map((f) => <li key={f} className="flex gap-2.5 text-ink"><span className="mt-0.5 text-accent"><Icon name="check" size={18} /></span>{f}</li>)}</ul></div>}
              <div><h3 className="mb-2 text-[0.8rem] tracking-widest uppercase">Technologies</h3>
                <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">{project.stack.map((s) => <li key={s} className="pill !inline-flex items-center gap-1.5"><Logo name={s} size={14} />{s}</li>)}</ul></div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {hasBreakdown(project) && <button type="button" className="btn btn-fill btn-glow" onClick={() => { play('open'); const name = project.name; onClose(); setTimeout(() => breakdown.set(name), 60) }}>Engineering breakdown</button>}
                {project.live && <a className="link inline-flex items-center gap-1" href={project.live} target="_blank" rel="noreferrer">Live demo<Icon name="arrow" size={16} /></a>}
                {project.repo ? <a className="link inline-flex items-center gap-1.5" href={project.repo} target="_blank" rel="noreferrer"><Icon name="github" size={16} />GitHub</a> : <span className="text-[0.92rem]">Private client code</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
