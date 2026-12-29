import { isUpload, type Site } from '../schema'

export type Upload = { path: string; base64: string }
export type Connection = { repo: string; branch: string; token: string }
export type Loaded = { site: Site; sha: string }
export class Conflict extends Error {}

export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }

/** Files added in the CMS live in the draft as data URLs. This swaps them for real file paths. */
export function extractUploads(site: Site): { site: Site; files: Upload[] } {
  const files = new Map<string, Upload>()
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string' && isUpload(v)) {
      const [head, base64] = v.split(',')
      const ext = head.includes('pdf') ? 'pdf' : head.includes('webp') ? 'webp' : head.includes('png') ? 'png' : 'jpg'
      const path = `${ext === 'pdf' ? 'resume' : 'image'}-${hash(base64)}${base64.length.toString(36)}.${ext}`
      files.set(path, { path, base64 })
      return `/uploads/${path}`
    }
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]))
    return v
  }
  return { site: walk(site) as Site, files: [...files.values()] }
}

async function gh<T>(c: Connection, path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const res = await fetch(`https://api.github.com/repos/${c.repo}${path}`, {
    method, cache: 'no-store', body: body ? JSON.stringify(body) : undefined,
    headers: { authorization: `Bearer ${c.token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
  })
  if (res.ok) return res.json() as Promise<T>
  if (res.status === 401) throw new Error('GitHub did not accept this token. It may have expired.')
  if (res.status === 403) throw new Error('This token cannot write to the repository. Give it "Contents: Read and write".')
  if (res.status === 404) throw new Error('GitHub could not find that repository, branch or content/site.json with this token.')
  if (res.status === 409 || res.status === 422) throw new Conflict('The repository changed while publishing. Reload the live version and try again.')
  throw new Error(`GitHub returned an error (${res.status}). Try again in a moment.`)
}

const FILE = 'content/site.json'
export async function loadFromGitHub(c: Connection): Promise<Loaded> {
  const f = await gh<{ content: string; sha: string }>(c, `/contents/${FILE}?ref=${encodeURIComponent(c.branch)}`)
  const bytes = Uint8Array.from(atob(f.content.replace(/\s/g, '')), (ch) => ch.charCodeAt(0))
  return { site: JSON.parse(new TextDecoder().decode(bytes)) as Site, sha: f.sha }
}

/** Saves content and new files as one commit. Refuses if site.json changed since it was loaded. */
export async function publishToGitHub(c: Connection, site: Site, files: Upload[], loadedSha: string): Promise<string> {
  const ref = `/git/refs/heads/${c.branch}`
  const head = (await gh<{ object: { sha: string } }>(c, `/git/ref/heads/${c.branch}`)).object.sha
  const [now, commit] = await Promise.all([
    gh<{ sha: string }>(c, `/contents/${FILE}?ref=${head}`),
    gh<{ tree: { sha: string } }>(c, `/git/commits/${head}`),
  ])
  if (now.sha !== loadedSha) throw new Conflict('The site was changed somewhere else since you loaded it. Reload the live version before publishing.')
  const blob = (content: string, encoding: 'utf-8' | 'base64') => gh<{ sha: string }>(c, '/git/blobs', { content, encoding })
  const [main, ...rest] = await Promise.all([blob(JSON.stringify(site, null, 2) + '\n', 'utf-8'), ...files.map((f) => blob(f.base64, 'base64'))])
  const entry = (path: string, sha: string) => ({ path, mode: '100644', type: 'blob', sha })
  const tree = await gh<{ sha: string }>(c, '/git/trees', { base_tree: commit.tree.sha, tree: [entry(FILE, main.sha), ...files.map((f, i) => entry(`public/uploads/${f.path}`, rest[i].sha))] })
  const next = await gh<{ sha: string }>(c, '/git/commits', { message: 'Update site content', tree: tree.sha, parents: [head] })
  await gh(c, ref, { sha: next.sha, force: false }, 'PATCH')
  return main.sha
}

export async function saveLocally(base: Site, site: Site, files: Upload[]) {
  const res = await fetch('/api/cms/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ base: JSON.stringify(base), site, files }) })
  if (res.ok) return
  const { error } = (await res.json().catch(() => ({ error: `Saving failed (${res.status})` }))) as { error: string }
  throw res.status === 409 ? new Conflict(error) : new Error(error)
}
