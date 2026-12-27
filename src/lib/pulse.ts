export type Pulse = { title: string; detail: string; time: string | null; tests: { passed: number; total: number } | null; url?: string; live: boolean }
type BuildInfo = { commit?: string; message?: string; time?: string; tests?: { passed: number; total: number } }
type GhEvent = {
  type: string; created_at: string
  payload: { action?: string; head?: string; pull_request?: { title?: string; number?: number; merged?: boolean; html_url?: string }; release?: { tag_name: string; html_url: string } }
}

export const fallback: Pulse = { title: 'Local build', detail: 'Deploy details appear here after the first release', time: null, tests: null, live: false }

export function fromBuild(b: BuildInfo): Pulse {
  return b.commit
    ? { title: b.message || 'Latest deploy', detail: `Deployed from ${b.commit.slice(0, 7)}`, time: b.time ?? null, tests: b.tests ?? null, live: false }
    : { ...fallback, time: b.time ?? null, tests: b.tests ?? null }
}

export function fromEvents(events: GhEvent[], base: Pulse): Pulse {
  const release = events.find((e) => e.type === 'ReleaseEvent' && e.payload.release)
  if (release) return { ...base, title: `Released ${release.payload.release!.tag_name}`, detail: 'Latest release', time: release.created_at, url: release.payload.release!.html_url, live: true }
  const pr = events.find((e) => e.type === 'PullRequestEvent' && (e.payload.action === 'merged' || e.payload.pull_request?.merged))
  if (pr) {
    const p = pr.payload.pull_request!
    return { ...base, title: p.title || `Pull request #${p.number}`, detail: 'Latest merged pull request', time: pr.created_at, url: p.html_url, live: true }
  }
  const push = events.find((e) => e.type === 'PushEvent')
  return push ? { ...base, detail: `Last push ${push.payload.head?.slice(0, 7) ?? ''}`.trim(), time: push.created_at, live: true } : base
}

const HOUR = 3_600_000
export async function loadPulse(repo: string, onUpdate: (p: Pulse) => void) {
  let base = fallback
  try {
    const res = await fetch('/pulse.json')
    if (res.ok) base = fromBuild(await res.json())
  } catch { /* keep the fallback */ }
  onUpdate(base)
  if (!repo) return
  try {
    const cached = JSON.parse(localStorage.getItem('pulse') || 'null') as { at: number; events: GhEvent[] } | null
    if (cached && Date.now() - cached.at < HOUR) return onUpdate(fromEvents(cached.events, base))
    const res = await fetch(`https://api.github.com/repos/${repo}/events?per_page=30`)
    if (!res.ok) return
    const events = (await res.json()) as GhEvent[]
    onUpdate(fromEvents(events, base))
    localStorage.setItem('pulse', JSON.stringify({ at: Date.now(), events }))
  } catch { /* offline, blocked or rate-limited: build data stays */ }
}
