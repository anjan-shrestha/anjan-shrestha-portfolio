import { createStore } from './store'

export type Mood = 'idle' | 'focused' | 'grin' | 'wave'
const state = { breakdown: false, lab: false, waving: false }
export const mood = createStore<Mood>('idle')

export const pickMood = (s: typeof state): Mood =>
  s.waving ? 'wave' : s.breakdown ? 'focused' : s.lab ? 'grin' : 'idle'

export function setMoodSource(patch: Partial<typeof state>) {
  Object.assign(state, patch)
  mood.set(pickMood(state))
}

let timer: ReturnType<typeof setTimeout> | undefined
export function wave() {
  clearTimeout(timer)
  setMoodSource({ waving: true })
  timer = setTimeout(() => setMoodSource({ waving: false }), 2400)
}
