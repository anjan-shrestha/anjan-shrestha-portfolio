import { useId, useState, type ReactNode } from 'react'
import { slugify } from '../schema'
import { get, type Field, type Json } from './fields'

type Path = (string | number)[]
type Ctx = { data: unknown; change: (path: Path, value: unknown) => void; onOpen?: (path: Path, index: number | null) => void; onError: (m: string) => void; onInfo: (m: string) => void }
const input = 'mt-1.5 block w-full rounded-lg border border-line bg-page px-3 py-2.5 text-ink placeholder:text-body'
const small = 'grid size-9 place-items-center rounded-lg text-body hover:bg-raise hover:text-ink disabled:opacity-30'
type Rec = Record<string, Json>

/** Shrinks photos to web size before they go into the draft. */
async function readImage(file: File) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL('image/webp', 0.82)
}
const readFile = (f: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(f) })

function Row({ label, hint, id, children }: { label: string; hint?: string; id: string; children: ReactNode }) {
  return <div><label htmlFor={id} className="text-ink">{label}</label>{hint && <p id={`${id}-hint`} className="text-[0.88rem]">{hint}</p>}{children}</div>
}

function Items({ f, path, ctx }: { f: Extract<Field, { kind: 'items' }>; path: Path; ctx: Ctx }) {
  const list = (get(ctx.data, path) as Rec[]) ?? []
  const [open, setOpenState] = useState<number | null>(null)
  const setOpen = (i: number | null) => { setOpenState(i); ctx.onOpen?.(path, i) }
  const [drag, setDrag] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const moveTo = (from: number, to: number) => { if (from === to) return; const next = [...list]; const [x] = next.splice(from, 1); next.splice(to, 0, x); ctx.change(path, next); if (open === from) setOpen(to); else setOpen(null) }
  const move = (i: number, by: number) => moveTo(i, i + by)
  const endDrag = () => { setDrag(null); setOver(null) }
  const add = (item: unknown, at = list.length) => { ctx.change(path, [...list.slice(0, at), item, ...list.slice(at)]); setOpen(at) }
  return (
    <fieldset>
      <legend className="mb-2 text-[1.08rem] font-semibold text-ink">{f.label}</legend>
      <ul className="grid gap-2">
        {list.map((item, i) => {
          const name = String(item[f.title] || '').split('\n')[0].slice(0, 60) || (item.type === 'image' ? 'Image' : `Untitled ${f.one}`)
          return (
            <li key={i} className={`rounded-xl border bg-card ${drag === i ? 'opacity-40' : ''} ${over === i && drag !== null && drag !== i ? 'border-accent ring-2 ring-accent' : 'border-line'}`}
              onDragOver={(e) => { if (drag === null) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== i) setOver(i) }}
              onDrop={(e) => { e.preventDefault(); if (drag !== null) moveTo(drag, i); endDrag() }}>
              <div className="flex items-center gap-0.5 pr-1.5">
                <span draggable title="Drag to reorder" aria-hidden="true" className="grid size-9 shrink-0 cursor-grab touch-none select-none place-items-center text-body hover:text-ink active:cursor-grabbing"
                  onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); const row = e.currentTarget.closest('li'); if (row) e.dataTransfer.setDragImage(row, 20, 20); setDrag(i) }}
                  onDragEnd={endDrag}>⠿</span>
                <button type="button" aria-expanded={open === i} className="min-h-12 min-w-0 flex-1 truncate px-4 text-left text-ink" onClick={() => setOpen(open === i ? null : i)}>{name}{item.published === false && <span className="ml-2 text-[0.88rem] text-body">Not published</span>}</button>
                <button type="button" className={small} disabled={!i} aria-label={`Move ${name} up`} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className={small} disabled={i === list.length - 1} aria-label={`Move ${name} down`} onClick={() => move(i, 1)}>↓</button>
                {f.copy && <button type="button" className={small} aria-label={`Duplicate ${name}`} title="Duplicate" onClick={() => add((f.copy as (x: Rec) => unknown)(structuredClone(item)), i + 1)}>⧉</button>}
                <button type="button" className={small} aria-label={`Delete ${name}`} title="Delete" onClick={() => { ctx.change(path, list.filter((_, j) => j !== i)); setOpen(null); ctx.onInfo(`Deleted "${name}". Undo brings it back.`) }}>✕</button>
              </div>
              {open === i && <div className="grid gap-5 border-t border-line p-4"><Fields fields={f.fields} path={[...path, i]} ctx={ctx} /></div>}
            </li>
          )
        })}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => add(f.make())}>Add {f.one}</button>
        {f.extra && <button type="button" className="btn" onClick={() => add(f.extra!.make())}>{f.extra.label}</button>}
      </div>
    </fieldset>
  )
}

function One({ f, path, ctx }: { f: Field; path: Path; ctx: Ctx }) {
  const id = useId()
  const value = get(ctx.data, path) as Json
  const change = (v: unknown) => ctx.change(path, v)
  const upload = async (file: File | undefined, kind: 'image' | 'pdf') => {
    if (!file) return
    try {
      if (kind === 'pdf') {
        if (file.type !== 'application/pdf') throw new Error('Choose a PDF file')
        if (file.size > 2e6) throw new Error('Choose a PDF under 2 MB')
        change(await readFile(file))
      } else change(await readImage(file))
    } catch (e) { ctx.onError(kind === 'pdf' ? (e as Error).message : 'That image could not be read. Try a JPG, PNG or WebP') }
  }
  const described = f.hint ? `${id}-hint` : undefined
  switch (f.kind) {
    case 'items': return <Items f={f} path={path} ctx={ctx} />
    case 'group': {
      const inner = <div className="grid gap-5"><Fields fields={f.fields} path={path} ctx={ctx} /></div>
      if (!f.label) return inner
      return f.fold
        ? <details className="rounded-xl border border-line px-4"><summary className="py-3 font-semibold text-ink">{f.label}</summary><div className="pt-1 pb-4">{inner}</div></details>
        : <fieldset><legend className="mb-3 text-[1.08rem] font-semibold text-ink">{f.label}</legend>{inner}</fieldset>
    }
    case 'bool': return (
      <label className="flex cursor-pointer items-start gap-3 text-ink"><input type="checkbox" className="mt-1 size-4.5 accent-[var(--accent)]" checked={!!value} onChange={(e) => change(e.target.checked)} /><span>{f.label}{f.hint && <span className="block text-[0.88rem] text-body">{f.hint}</span>}</span></label>
    )
    case 'select': return <Row label={f.label} hint={f.hint} id={id}><select id={id} className={input} value={String(value)} onChange={(e) => change(e.target.value)}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Row>
    case 'range': return (
      <Row label={f.label} hint={f.hint} id={id}><div className="mt-1.5 flex items-center gap-4"><input id={id} type="range" min={f.min} max={f.max} step={f.step} value={Number(value)} onChange={(e) => change(Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--accent)]" /><output className="w-14 text-right font-mono text-[0.88rem] text-ink">{Number(value)}{f.unit}</output></div></Row>
    )
    case 'lines': return <Row label={f.label} hint={f.hint} id={id}><textarea id={id} aria-describedby={described} className={input} rows={Math.max(3, Math.min(10, (value as string[]).length + 1))} value={(value as string[]).join('\n')} onChange={(e) => change(e.target.value.split('\n'))} /></Row>
    case 'area': return <Row label={f.label} hint={f.hint} id={id}><textarea id={id} aria-describedby={described} className={input} rows={Math.max(2, Math.min(12, Math.ceil(String(value).length / 55) + 1))} value={String(value)} onChange={(e) => change(e.target.value)} /></Row>
    case 'code': return <Row label={f.label} hint={f.hint} id={id}><textarea id={id} spellCheck={false} wrap="off" className={`${input} font-mono text-[0.85rem]`} rows={8} value={String(value)} onChange={(e) => change(e.target.value)} /></Row>
    case 'slug': return <Row label={f.label} hint={f.hint} id={id}><div className="mt-1.5 flex items-center rounded-lg border border-line bg-page pl-3 focus-within:border-edge"><span>/</span><input id={id} className="w-full bg-transparent py-2.5 pr-3 text-ink outline-none" value={String(value)} onChange={(e) => change(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /></div></Row>
    case 'image': case 'pdf': return (
      <Row label={f.label} hint={f.hint} id={id}>
        {f.kind === 'image' && value && <img src={String(value)} alt="" className="mt-2 max-h-40 rounded-lg border border-line" />}
        {f.kind === 'pdf' && <p className="mt-1.5 text-ink">{String(value).startsWith('data:') ? 'New file, ready to publish' : <a className="link" href={String(value)} target="_blank" rel="noreferrer">Current resume</a>}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input id={id} type="file" accept={f.kind === 'pdf' ? 'application/pdf' : 'image/png,image/jpeg,image/webp'} className="max-w-full text-[0.9rem] file:mr-3 file:h-10 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-line file:bg-card file:px-3 file:text-ink" onChange={(e) => void upload(e.target.files?.[0], f.kind as 'image' | 'pdf')} />
          {f.kind === 'image' && value && <button type="button" className="link" onClick={() => change('')}>Remove</button>}
        </div>
      </Row>
    )
    default: return <Row label={f.label} hint={f.hint} id={id}><input id={id} aria-describedby={described} className={input} value={String(value)} onChange={(e) => {
      change(e.target.value)
      // A new page's address follows its title until it has been edited or published.
      const parent = get(ctx.data, path.slice(0, -1)) as Rec
      if (f.key === 'title' && 'slug' in parent && !parent.published && parent.slug === slugify(String(value))) ctx.change([...path.slice(0, -1), 'slug'], slugify(e.target.value))
    }} /></Row>
  }
}

export function Fields({ fields, path, ctx }: { fields: Field[]; path: Path; ctx: Ctx }) {
  const parent = get(ctx.data, path) as Rec
  return <>{fields.map((f, i) => (!f.when || f.when(parent)) && <One key={`${f.key}-${i}`} f={f} path={[...path, f.key]} ctx={ctx} />)}</>
}
