import { design, isPreview } from '../content'
import { createStore } from './store'

export type Theme = 'dark' | 'light'
export type View = 'creative' | 'recruiter'
export type Prefs = { theme: Theme; view: View; motion: 'system' | 'reduce' | 'full'; sound: boolean }

export const themes: Theme[] = ['dark', 'light']
const defaults: Prefs = { theme: design.defaultTheme, view: 'creative', motion: 'system', sound: false }

export function parsePrefs(raw: string | null, search = ''): Prefs {
  let saved: Partial<Prefs> = {}
  try { saved = (raw && JSON.parse(raw)) || {} } catch { /* ignore damaged storage */ }
  if ((saved.theme as string) === 'ultra') saved.theme = 'dark' // the old Ultra theme is now the dark theme
  const url = new URLSearchParams(search).get('view')
  const view = url ?? saved.view
  return {
    theme: themes.includes(saved.theme as Theme) ? (saved.theme as Theme) : defaults.theme,
    view: view === 'recruiter' ? 'recruiter' : 'creative',
    motion: saved.motion === 'reduce' || saved.motion === 'full' ? saved.motion : 'system',
    sound: saved.sound === true,
  }
}

const media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
const read = () => {
  if (isPreview) return null // the CMS preview neither reads nor saves visitor settings
  try { return localStorage.getItem('prefs') } catch { return null } }
const store = createStore<Prefs>(parsePrefs(read(), typeof location === 'undefined' ? '' : location.search), parsePrefs(null, ''))
const systemReduced = createStore(media?.matches ?? false)

export const isReduced = (motion: Prefs['motion'], system: boolean) => motion === 'reduce' || (motion === 'system' && system)
export const getPrefs = store.get
export const usePrefs = store.use
export const reducedNow = () => isReduced(store.get().motion, systemReduced.get())
export function useReduced() {
  const system = systemReduced.use()
  return isReduced(store.use().motion, system)
}

function apply() {
  const { theme } = store.get()
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.motion = reducedNow() ? 'reduce' : 'full'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', design.colors[theme].page)
}
media?.addEventListener?.('change', (e) => { systemReduced.set(e.matches); apply() })

export function setPrefs(patch: Partial<Prefs>) {
  store.set({ ...store.get(), ...patch })
  if (!isPreview) try { localStorage.setItem('prefs', JSON.stringify(store.get())) } catch { /* private mode */ }
  apply()
  if (patch.view) {
    const url = new URL(location.href)
    if (patch.view === 'recruiter') url.searchParams.set('view', 'recruiter')
    else url.searchParams.delete('view')
    history.replaceState(null, '', url)
    window.scrollTo(0, 0)
  }
}
if (typeof document !== 'undefined') apply()
