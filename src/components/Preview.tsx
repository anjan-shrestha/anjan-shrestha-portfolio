import type { Project } from '../content'

/* Original illustrations of the kind of screen each project contains. Not real product screenshots. */
const Row = ({ w, on }: { w: string; on?: boolean }) => <span className="block h-2.5 rounded-full" style={{ width: w, background: on ? 'var(--accent)' : 'var(--line)' }} />

function None() { return null }
function Forms() {
  return (
    <div className="grid h-full grid-cols-[1fr_1.5fr] items-center gap-5 px-6 py-5">
      <div className="grid -rotate-3 gap-2.5 rounded-md bg-[#e9e6dc] p-4 shadow-md">
        {['70%', '100%', '100%', '55%', '100%', '80%'].map((w, i) => <span key={i} className="block border-b border-[#8d897b] pt-2" style={{ width: w }} />)}
      </div>
      <div className="grid gap-3 rounded-xl border border-line bg-card p-4">
        {['Full name', 'ID number', 'Document'].map((l, i) => (
          <div key={l} className="rounded-lg border border-line px-3 py-1.5 text-[0.75rem]">
            <span className="block">{l}</span><Row w={['68%', '46%', '58%'][i]} on={i === 2} />
          </div>
        ))}
      </div>
    </div>
  )
}
function Ims() {
  const pts = [62, 55, 58, 44, 48, 36, 40, 27, 30, 17]
  const line = pts.map((y, i) => `${i ? 'L' : 'M'}${i * 36} ${y}`).join('')
  return (
    <div className="flex h-full flex-col justify-end gap-3 px-6 pt-5">
      <div className="flex items-end justify-between"><span className="text-[0.85rem]">Portfolio value</span><span className="flex w-24 justify-end"><Row w="100%" /></span></div>
      <svg viewBox="0 0 324 84" className="w-full" aria-hidden><path d={`${line}V84H0Z`} fill="var(--glow)" /><path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" /></svg>
    </div>
  )
}
function Broker() {
  const names = ['DEMAT', 'TMS', 'Mero Share']
  return (
    <svg viewBox="0 0 420 200" className="h-full w-full" aria-hidden fontSize="13" fontFamily="var(--font-sans)">
      {names.map((n, i) => <path key={n} d={`M170 100C225 100 215 ${45 + i * 55} 270 ${45 + i * 55}`} fill="none" stroke="var(--edge)" strokeWidth="1.8" />)}
      <rect x="36" y="58" width="134" height="84" rx="12" fill="var(--card)" stroke="var(--line)" />
      <text x="52" y="84" fill="var(--ink)">One application</text>
      <rect x="52" y="98" width="96" height="8" rx="4" fill="var(--line)" /><rect x="52" y="116" width="66" height="8" rx="4" fill="var(--line)" />
      {names.map((n, i) => <g key={n}><rect x="270" y={26 + i * 55} width="118" height="38" rx="10" fill="var(--card)" stroke="var(--line)" /><text x="286" y={50 + i * 55} fill="var(--ink)">{n}</text></g>)}
    </svg>
  )
}
function Core() {
  return (
    <div className="grid h-full grid-cols-[72px_1fr] gap-3 px-6 pt-6">
      <div className="grid content-start gap-3 rounded-t-xl border border-b-0 border-line bg-card p-3">{[1, 0, 0, 0, 0].map((a, i) => <Row key={i} w="100%" on={!!a} />)}</div>
      <div className="grid grid-cols-2 content-start gap-3 rounded-t-xl border border-b-0 border-line bg-card p-4 text-[0.75rem]">
        <span>Current</span><span>Proposed</span>
        {['80%', '60%', '72%', '48%'].map((w, i) => <div key={i} className="contents"><Row w={w} /><Row w={i === 1 ? '86%' : w} on={i === 1} /></div>)}
      </div>
    </div>
  )
}
const art = { none: None, forms: Forms, ims: Ims, broker: Broker, core: Core }

const corner = { borderRadius: 'calc(var(--radius) - 1px) calc(var(--radius) - 1px) 0 0' }
const heights = { card: 'h-[210px]', tall: 'h-[280px] sm:h-[360px]', fill: 'h-full min-h-[230px]' }
const zoom = 'transition-transform duration-700 ease-out group-hover:scale-[1.06]'

/** The project's own screenshot, or a clearly labelled illustration when there is none. */
export function Preview({ project, size = 'card', image }: { project: Project; size?: keyof typeof heights; image?: string }) {
  const src = image ?? project.image
  const h = heights[size]
  if (src) return <div className={`${h} overflow-hidden border-b border-line`} style={size === 'card' ? corner : undefined}><img src={src} alt={`Screenshot of ${project.name}`} loading="lazy" className={`h-full w-full object-cover object-top ${zoom}`} /></div>
  if (project.illustration === 'none') return <div className={`${h} bg-raise`} style={size === 'card' ? corner : undefined} role="img" aria-label="No screenshot yet" />
  const Art = art[project.illustration]
  return (
    <div className={`relative ${h} overflow-hidden border-b border-line bg-raise`} style={size === 'card' ? corner : undefined} role="img" aria-label="Illustrative interface, not a product screenshot">
      <div className={`h-full ${zoom}`}><Art /></div>
      <span className="absolute top-3 right-3 rounded-md bg-card px-2 py-0.5 text-[0.75rem]">Illustrative UI</span>
    </div>
  )
}
