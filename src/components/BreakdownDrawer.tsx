import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Project } from '../content'
import { setMoodSource } from '../lib/avatarMood'
import { play } from '../lib/sound'
import { CodeDiff } from './CodeDiff'
import { FlowDiagram } from './FlowDiagram'
import { Icon } from './Icon'


export function BreakdownDrawer({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [index, setTab] = useState(0)
  const tabs = project ? [
    ...(Object.values(project.breakdown).some(Boolean) ? ['Overview'] : []),
    ...(project.flow.length ? ['System flow'] : []),
    ...(project.tradeoff.title ? ['Trade-off'] : []),
  ] : []
  const tab = Math.max(0, Math.min(index, tabs.length - 1))
  useEffect(() => {
    if (!project) return
    const dialog = ref.current!
    setTab(0)
    dialog.showModal()
    dialog.scrollTop = 0
    setMoodSource({ breakdown: true })
    document.documentElement.style.overflow = 'hidden'
    return () => { dialog.close(); setMoodSource({ breakdown: false }); document.documentElement.style.overflow = '' }
  }, [project])

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const next = (tab + step + tabs.length) % tabs.length
    setTab(next)
    ;(e.currentTarget.children[next] as HTMLElement).focus()
  }
  return (
    <dialog ref={ref} className="drawer" aria-labelledby="drawer-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {project && (
        <div className="p-6 sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <div><h2 id="drawer-title" className="text-[1.9rem] leading-tight font-semibold tracking-[-0.03em]">{project.name}</h2><p className="mt-1">{project.client}</p></div>
            <button type="button" className="icon-btn shrink-0" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
          </div>
          <div className="seg my-7" role="tablist" aria-label="Breakdown" onKeyDown={onKey}>
            {tabs.map((t, i) => <button key={t} type="button" role="tab" id={`tab-${i}`} aria-controls="tab-panel" aria-selected={tab === i} tabIndex={tab === i ? 0 : -1} onClick={() => { play('tap'); setTab(i) }}>{t}</button>)}
          </div>
          <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
            {tabs[tab] === 'Overview' && (
              <dl className="grid gap-7">
                {([['The problem', 'problem'], ['Architecture and stack', 'architecture'], ['Key technical challenge', 'challenge'], ['Impact', 'impact']] as const).filter(([, key]) => project.breakdown[key]).map(([label, key]) => (
                  <div key={key}><dt className="mb-1 text-[1.1rem] font-semibold text-ink">{label}</dt><dd>{project.breakdown[key]}</dd></div>
                ))}
              </dl>
            )}
            {tabs[tab] === 'System flow' && <FlowDiagram steps={project.flow} />}
            {tabs[tab] === 'Trade-off' && <CodeDiff {...project.tradeoff} />}
          </div>
        </div>
      )}
    </dialog>
  )
}
