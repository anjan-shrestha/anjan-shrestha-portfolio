import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { DRAFT_KEY } from '../content-keys'
import { clean, validate, type Site, type ThemeName } from '../schema'
import { Colors } from './Colors'
import { Fields } from './Form'
import { sections, set } from './fields'
import { Conflict, extractUploads, hash, loadFromGitHub, publishToGitHub, saveLocally, type Connection } from './publish'

type Base = { site: Site; sha: string }
type Note = { kind: 'ok' | 'bad'; text: string } | null
const same = (a: Site, b: Site) => JSON.stringify(clean(a)) === JSON.stringify(clean(b))
const readSession = (): Connection | null => { try { return JSON.parse(sessionStorage.getItem('cms-connection') || 'null') } catch { return null } }
const readDraft = (): { data: Site; base: string } | null => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') } catch { return null } }

export function Admin() {
  const [base, setBase] = useState<Base | null>(null)
  const [data, setData] = useState<Site | null>(null)
  const [local, setLocal] = useState(false)
  const [conn, setConn] = useState<Connection | null>(null)
  const [stale, setStale] = useState(false)
  const [tab, setTab] = useState(() => location.hash.slice(1) || 'profile')
  const [theme, setTheme] = useState<ThemeName>('dark')
  const [page, setPage] = useState('')
  const [phone, setPhone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<Note>(null)
  const history = useRef<{ data: Site; key: string; at: number }[]>([])
  const [undoable, setUndoable] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)

  /** Starts from a loaded version, bringing back an unpublished draft if there is one. */
  const start = useCallback((next: Base) => {
    const draft = readDraft()
    const keep = draft && validateShape(draft.data) && !same(draft.data, next.site)
    setBase(next); setData(keep ? draft.data : next.site); setStale(!!keep && draft.base !== hash(JSON.stringify(next.site)))
    setTheme((keep ? draft.data : next.site).design.defaultTheme)
  }, [])

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/content.json', { cache: 'no-store' })
        const site = (await res.json()) as Site
        setLocal(res.headers.get('x-cms-local') === '1')
        const saved = readSession()
        if (saved && res.headers.get('x-cms-local') !== '1') {
          try { start(await loadFromGitHub(saved)); setConn(saved); return } catch (e) { setNote({ kind: 'bad', text: (e as Error).message }) }
        }
        start({ site, sha: '' })
      } catch { setNote({ kind: 'bad', text: 'The site content could not be loaded. Refresh the page to try again.' }) }
    })()
  }, [start])

  const dirty = !!base && !!data && !same(base.site, data)
  const problems = useMemo(() => (data ? validate(clean(data)) : []), [data])

  useEffect(() => {
    if (!data || !base) return
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ data: clean(data), base: stale ? '' : hash(JSON.stringify(base.site)) })) }
    catch { setNote({ kind: 'bad', text: 'This draft is too large to keep in the browser. Publish now, or remove an image.' }) }
  }, [data, base, stale])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    if (busy) window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, busy])

  // Design changes are sent to the preview at once. Everything else reloads it after a short pause.
  const send = useCallback(() => {
    if (data) frame.current?.contentWindow?.postMessage({ type: 'cms-design', design: data.design, effects: data.effects, theme }, location.origin)
  }, [data, theme])
  useEffect(() => {
    send()
    const ready = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === 'cms-ready') send() }
    window.addEventListener('message', ready)
    return () => window.removeEventListener('message', ready)
  }, [send])
  const content = useMemo(() => { if (!data) return ''; const { design, ...rest } = data; void design; return JSON.stringify(rest) }, [data])
  const first = useRef(true)
  useEffect(() => {
    if (!content) return
    if (first.current) { first.current = false; return }
    const id = setTimeout(() => frame.current?.contentWindow?.location.reload(), 700)
    return () => clearTimeout(id)
  }, [content])

  const change = (path: (string | number)[], value: unknown) => {
    setNote(null)
    setData((prev) => {
      if (!prev) return prev
      const key = path.join('.'), last = history.current.at(-1), now = Date.now()
      if (last && last.key === key && now - last.at < 1200) last.at = now
      else { history.current.push({ data: prev, key, at: now }); if (history.current.length > 60) history.current.shift() }
      return set(prev, path, value)
    })
    setUndoable(true)
  }
  const undo = () => { const last = history.current.pop(); if (last) setData(last.data); setUndoable(history.current.length > 0) }
  const discard = () => { if (!base || !data) return; history.current.push({ data, key: 'discard', at: 0 }); setData(base.site); setStale(false); setUndoable(true); setNote({ kind: 'ok', text: 'Draft discarded. Undo brings it back.' }) }

  const publish = async () => {
    if (!data || !base) return
    if (problems.length) return setNote({ kind: 'bad', text: `Fix this first: ${problems.join('. ')}.` })
    if (!local && !conn) { setTab('publish'); return setNote({ kind: 'bad', text: 'Connect your GitHub repository to publish.' }) }
    setBusy(true); setNote(null)
    try {
      const { site, files } = extractUploads(clean(data))
      if (local) { await saveLocally(base.site, site, files); setBase({ site, sha: '' }) }
      else setBase({ site, sha: await publishToGitHub(conn!, site, files, base.sha) })
      setData(site); setStale(false); history.current = []; setUndoable(false)
      setNote({ kind: 'ok', text: local ? 'Saved to the project on this PC.' : 'Published. The live site updates once the deploy finishes, usually within a few minutes.' })
    } catch (e) { setNote({ kind: 'bad', text: (e as Error).message }); if (e instanceof Conflict) setStale(true) }
    setBusy(false)
  }
  const reload = async () => {
    setBusy(true)
    try {
      const next = conn ? await loadFromGitHub(conn) : { site: (await (await fetch('/content.json', { cache: 'no-store' })).json()) as Site, sha: '' }
      setBase(next); setStale(false); setNote({ kind: 'ok', text: 'Live version loaded. Your draft is still here, and publishing it replaces the live content.' })
    } catch (e) { setNote({ kind: 'bad', text: (e as Error).message }) }
    setBusy(false)
  }
  const connect = async (c: Connection) => {
    setBusy(true); setNote(null)
    try { start(await loadFromGitHub(c)); setConn(c); sessionStorage.setItem('cms-connection', JSON.stringify(c)); setNote({ kind: 'ok', text: `Connected to ${c.repo}.` }) }
    catch (e) { setNote({ kind: 'bad', text: (e as Error).message }) }
    setBusy(false)
  }

  if (!data || !base) return <p className="p-10" role="status">{note?.text ?? 'Loading your site'}</p>
  const section = sections.find((s) => s.id === tab)
  const go = (id: string) => { setTab(id); setPage(''); window.history.replaceState(null, '', `#${id}`) }
  return (
    <div className="grid h-dvh grid-rows-[auto_1fr] text-[0.97rem]">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-card px-4 py-2.5">
        <h1 className="mr-2 text-[1.05rem]">Edit your site</h1>
        <p className="mr-auto" role="status">{busy ? 'Working' : dirty ? 'Unpublished changes' : 'Everything is published'}</p>
        <button type="button" className="btn !min-h-10" disabled={!undoable} onClick={undo}>Undo</button>
        <button type="button" className="btn !min-h-10" disabled={!dirty} onClick={discard}>Discard draft</button>
        <button type="button" className="btn btn-fill !min-h-10 disabled:opacity-50" disabled={busy || !dirty} onClick={() => void publish()}>{local ? 'Save' : 'Publish'}</button>
      </header>
      <div className="grid min-h-0 max-lg:grid-rows-[auto_1fr] lg:grid-cols-[170px_minmax(340px,460px)_1fr]">
        <nav aria-label="Editor sections" className="flex gap-1 overflow-x-auto border-line p-3 max-lg:border-b lg:flex-col lg:border-r">
          {[...sections, { id: 'publish', label: 'Publishing' }].map((s) => <button key={s.id} type="button" aria-current={tab === s.id ? 'page' : undefined} onClick={() => go(s.id)} className="min-h-10 rounded-lg px-3 text-left whitespace-nowrap hover:text-ink aria-[current]:bg-raise aria-[current]:text-accent">{s.label}</button>)}
        </nav>
        <main className="min-h-0 overflow-y-auto border-line p-5 lg:border-r">
          {note && <p role={note.kind === 'bad' ? 'alert' : 'status'} className={`mb-5 rounded-xl border border-line bg-raise p-4 ${note.kind === 'bad' ? 'text-bad' : 'text-ink'}`}>{note.text}</p>}
          {stale && <div className="mb-5 rounded-xl border border-line bg-raise p-4 text-ink"><p>The live site changed after this draft was started. Publishing the draft replaces those changes.</p><button type="button" className="link mt-2" disabled={busy} onClick={() => void reload()}>Load the live version to compare against</button></div>}
          {section ? (
            <div key={tab}>
              <h2 className="text-[1.6rem] tracking-tight">{section.label}</h2><p className="mt-1 mb-7">{section.intro}</p>
              <div className="grid gap-9">
                <Fields fields={section.fields} path={[]} ctx={{ data, change, onError: (text) => setNote({ kind: 'bad', text }), onOpen: (path, i) => { if (path.join() === 'pages') setPage(i === null ? '' : data.pages[i]?.slug ?? '') } }} />
                {tab === 'design' && <Colors site={data} theme={theme} setTheme={setTheme} change={change} />}
              </div>
            </div>
          ) : <Publishing local={local} conn={conn} busy={busy} problems={problems} repo={data.profile.repo} connect={connect} disconnect={() => { sessionStorage.removeItem('cms-connection'); setConn(null) }} data={data} setRepo={(v) => change(['profile', 'repo'], v)} />}
        </main>
        <section aria-label="Preview" className="hidden min-h-0 flex-col bg-page lg:flex">
          <div className="flex items-center gap-3 border-b border-line px-4 py-2"><span className="mr-auto">Preview{page && ` of /${page}`}</span>
            <div className="seg" role="group" aria-label="Preview size"><button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Desktop</button><button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Phone</button></div></div>
          <iframe ref={frame} title="Site preview" src={`/?preview=1${page ? `&page=${encodeURIComponent(page)}` : ''}`} className={`min-h-0 flex-1 border-0 ${phone ? 'mx-auto w-[390px] border-x border-line' : 'w-full'}`} />
        </section>
      </div>
    </div>
  )
}
const validateShape = (d: Site) => { try { return !!d.design.colors.ultra && !!d.effects && !!d.chat && !!d.story && Array.isArray(d.pages) && Array.isArray(d.projects) } catch { return false } }

function Publishing({ local, conn, busy, problems, repo, connect, disconnect, data, setRepo }: { local: boolean; conn: Connection | null; busy: boolean; problems: string[]; repo: string; connect: (c: Connection) => Promise<void>; disconnect: () => void; data: Site; setRepo: (v: string) => void }) {
  const field = 'mt-1.5 block w-full rounded-lg border border-line bg-page px-3 py-2.5 text-ink'
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    void connect({ repo: String(f.get('repo')).trim(), branch: String(f.get('branch')).trim(), token: String(f.get('token')).trim() })
  }
  const backup = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'site.json'; a.click(); URL.revokeObjectURL(a.href)
  }
  return (
    <div className="grid gap-8">
      <div><h2 className="text-[1.6rem] tracking-tight">Publishing</h2>
        <p className="mt-1">{local ? 'You are editing the copy on this PC. Save writes to the project folder. Commit and push to update the live site.' : 'Publishing saves your changes to GitHub, and the live site rebuilds from there.'}</p></div>
      {problems.length > 0 && <div><h3 className="mb-2 font-semibold">Fix before publishing</h3><ul className="list-disc pl-5 text-bad">{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
      {!local && (conn ? <div><p className="text-ink">Connected to {conn.repo}, branch {conn.branch}.</p><button type="button" className="btn mt-3" onClick={disconnect}>Disconnect</button></div> : (
        <form onSubmit={submit} className="grid gap-5">
          <label className="text-ink">Repository<input name="repo" required defaultValue={repo} placeholder="owner/name" pattern="[\w.\-]+/[\w.\-]+" className={field} /></label>
          <label className="text-ink">Branch<input name="branch" required defaultValue="main" className={field} /></label>
          <label className="text-ink">GitHub access token<input name="token" type="password" required autoComplete="off" className={field} /></label>
          <p>Create a <a className="link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">fine-grained token</a> for this one repository, with Contents set to Read and write. It is kept only until you close this tab, and is sent only to GitHub.</p>
          <button className="btn btn-fill justify-self-start" disabled={busy}>Connect</button>
        </form>
      ))}
      <label className="text-ink">Repository shown on the site<input className={field} value={repo} placeholder="owner/name" onChange={(e) => setRepo(e.target.value)} /><span className="mt-1 block text-[0.88rem] text-body">Turns on live activity in the "Last shipped" card</span></label>
      <div><h3 className="font-semibold">Backup</h3><p className="mt-1 mb-3">Download everything in this draft as one file.</p><button type="button" className="btn" onClick={backup}>Download backup</button></div>
    </div>
  )
}
