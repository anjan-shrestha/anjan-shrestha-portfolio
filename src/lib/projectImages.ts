import manifest from '../projects-manifest.json'
export type ProjectImage = { src: string; label: string; file: string }
type Files = Record<string, string>

const COVER = /^(thumbnail|thumb|cover)$/i
const base = (path: string) => path.split('/').pop()!.replace(/\.[^.]+$/, '')
/** "login-page_2" becomes "Login page 2". */
export const labelFor = (file: string) => { const t = file.replace(/[-_]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1) }

/**
 * Groups files named like /projects/<project id>/<file> (from public/projects/) by project.
 * The thumbnail comes first, then the rest in name order, so "01-login" sorts before "02-dashboard".
 */
export function groupProjectImages(files: Files): Record<string, ProjectImage[]> {
  const out: Record<string, ProjectImage[]> = {}
  for (const [path, src] of Object.entries(files)) {
    const m = path.match(/\/projects\/([^/]+)\/([^/]+)$/)
    if (!m) continue
    const file = base(m[2])
    ;(out[m[1]] ??= []).push({ src, file, label: labelFor(file) })
  }
  for (const list of Object.values(out)) {
    list.sort((a, b) => Number(COVER.test(b.file)) - Number(COVER.test(a.file)) || a.file.localeCompare(b.file, undefined, { numeric: true }))
  }
  return out
}

const found = groupProjectImages(Object.fromEntries((manifest as string[]).map((p) => [p, p])))

/** Screenshots for a project: files in projects/<id>/, or else the single image set in the editor. */
export function imagesFor(id: string, fallback = ''): ProjectImage[] {
  if (found[id]?.length) return found[id]
  return fallback ? [{ src: fallback, file: 'screenshot', label: 'Screenshot' }] : []
}
