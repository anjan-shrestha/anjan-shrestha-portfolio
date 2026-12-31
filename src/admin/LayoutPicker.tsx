import { layoutNames, layouts, type Layout, type Site } from '../schema'

const about: Record<Layout, { text: string; best: string }> = {
  classic: { text: 'Dark and lively: 3D avatar, scroll story, project cards, Lab and Playground.', best: 'Showing off interaction and motion' },
  v2: { text: 'Light, airy and monochrome: centered hero, project slider, FAQ and a dark call to action.', best: 'A calm, client-friendly first impression' },
  editorial: { text: 'Like a well-set document: your profile stays on the left while the work reads down the right.', best: 'Recruiters who want everything on one page' },
}

const bar = (w: string, c = 'currentColor', h = 3) => <i className="block rounded-full" style={{ width: w, height: h, background: c, opacity: 0.55 }} />

/** Small drawings of each layout, so the choice is visual. */
function Thumb({ layout }: { layout: Layout }) {
  if (layout === 'classic') return (
    <div className="relative h-full bg-[#05060d] p-2.5 text-[#c6c9e6]">
      <div className="mx-auto mb-2.5 flex h-2.5 w-3/4 items-center justify-between rounded-full border border-[#2d2d5c] px-1.5">{bar('20%', '#fff', 2)}{bar('35%', '#c6c9e6', 2)}<i className="h-1.5 w-3 rounded-full bg-[#8b6dff]" /></div>
      <div className="grid grid-cols-[1.4fr_1fr] items-center gap-2">
        <div className="grid gap-1">{bar('90%', '#fff', 5)}{bar('70%', '#67e8f9', 5)}{bar('60%')}<div className="mt-1 flex gap-1"><i className="h-2 w-6 rounded bg-[#8b6dff]" /><i className="h-2 w-6 rounded border border-[#2d2d5c]" /></div></div>
        <div className="mx-auto size-10 rounded-full bg-[radial-gradient(circle_at_35%_30%,#a78bfa,#2d2d5c)]" />
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-1">{[2, 1, 1, 2].map((s, i) => <i key={i} className="h-5 rounded border border-[#2d2d5c] bg-[#08081a]" style={{ gridColumn: `span ${s}` }} />)}</div>
    </div>
  )
  if (layout === 'v2') return (
    <div className="relative h-full bg-[#f5f4f5] p-2.5 text-[#5a5658]">
      <div className="mx-auto mb-2.5 flex h-2.5 w-1/2 items-center justify-between rounded-full bg-white px-1.5 shadow-sm">{bar('25%', '#0b0b0b', 2)}<i className="h-1.5 w-3 rounded-full bg-[#0b0b0b]" /></div>
      <div className="grid justify-items-center gap-1">{bar('70%', '#0b0b0b', 5)}{bar('50%', '#9a9698', 5)}{bar('40%')}</div>
      <div className="mx-auto mt-2 h-8 w-4/5 rounded-md border border-[#e4e2e5] bg-white shadow-md"><div className="h-1.5 border-b border-[#e4e2e5] bg-[#ecebed]" /></div>
      <div className="mt-2 grid grid-cols-3 gap-1">{[0, 1, 2].map((i) => <i key={i} className="h-4 rounded-md bg-[#ecebed]" />)}</div>
    </div>
  )
  return (
    <div className="relative grid h-full grid-cols-[38%_1fr] bg-[#f4efe6] text-[#5d5549]">
      <div className="grid content-start gap-1 border-r border-[#e3d9c8] p-2.5">
        <i className="mb-1 size-5 rounded-md bg-[#d49a6a]" />{bar('85%', '#1d1a16', 5)}{bar('60%')}
        <div className="mt-2 grid gap-1">{bar('50%', '#a9471f', 2)}{bar('40%', '#5d5549', 2)}{bar('45%', '#5d5549', 2)}{bar('35%', '#5d5549', 2)}</div>
      </div>
      <div className="grid content-start gap-1.5 p-2.5">
        {bar('40%', '#1d1a16', 4)}{bar('90%')}{bar('80%')}
        <div className="mt-1 grid gap-1">{[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-1.5 rounded border border-[#e3d9c8] bg-[#fbf8f2] p-1"><i className="h-3 w-5 rounded-sm bg-[#ede6d9]" /><div className="grid flex-1 gap-0.5">{bar('60%', '#1d1a16', 2)}{bar('85%', '#5d5549', 2)}</div></div>)}</div>
      </div>
    </div>
  )
}

/** Picks the layout for the whole site. The preview on the right switches with it. */
export function LayoutPicker({ site, change }: { site: Site; change: (path: string[], v: unknown) => void }) {
  const current = site.design.layout ?? 'classic'
  return (
    <fieldset>
      <legend className="sr-only">Site layout</legend>
      <ul className="grid gap-4">
        {layouts.map((l) => {
          const on = l === current
          return (
            <li key={l}>
              <button type="button" aria-pressed={on} onClick={() => change(['design', 'layout'], l)}
                className={`grid w-full gap-4 rounded-2xl border p-3 text-left transition-colors sm:grid-cols-[11rem_1fr] ${on ? 'border-accent bg-raise' : 'border-line hover:border-edge'}`}>
                <span className="block aspect-[16/10] overflow-hidden rounded-xl border border-line" aria-hidden><Thumb layout={l} /></span>
                <span className="grid content-center gap-1 py-1">
                  <span className="flex items-center gap-2 text-[1.08rem] font-semibold text-ink">{layoutNames[l]}{on && <span className="rounded-full bg-fill px-2 py-0.5 text-[0.75rem] font-medium text-on-fill">In use</span>}</span>
                  <span>{about[l].text}</span>
                  <span className="text-[0.88rem]">Best for: {about[l].best}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-5 text-[0.92rem]">Colors and fonts in the Design tab apply to Classic. Portfolio v2 and Editorial have their own palettes, so they always look as designed. The design preview at <a className="link" href="/portfolio-v2" target="_blank" rel="noreferrer">/portfolio-v2</a> keeps working whichever layout is in use.</p>
    </fieldset>
  )
}
