import { createStore } from './store'

export type Mood = 'idle' | 'focused' | 'grin' | 'wave' | 'handshake' | 'think' | 'talk'
const state = { breakdown: false, lab: false, waving: false, handshake: false, chat: false, talking: false }
export const mood = createStore<Mood>('idle')

/** What the avatar is busy with decides its pose. Talking beats thinking, which beats everything else. */
export const pickMood = (s: typeof state): Mood =>
  s.talking ? 'talk' : s.chat ? 'think' : s.handshake ? 'handshake' : s.waving ? 'wave' : s.breakdown ? 'focused' : s.lab ? 'grin' : 'idle'

export function setMoodSource(patch: Partial<typeof state>) {
  Object.assign(state, patch)
  mood.set(pickMood(state))
}

const timers: Partial<Record<'waving' | 'handshake' | 'talking', ReturnType<typeof setTimeout>>> = {}
/** Turns a source on for a while, then off. A new call restarts the clock. */
function pulse(key: keyof typeof timers, ms: number) {
  clearTimeout(timers[key])
  setMoodSource({ [key]: true })
  timers[key] = setTimeout(() => setMoodSource({ [key]: false }), ms)
}
export const wave = () => pulse('waving', 2400)
export const handshake = () => pulse('handshake', 3400)
/** Keeps the avatar talking for about as long as the words take to read aloud. */
export const talkFor = (text: string) => pulse('talking', Math.min(7000, Math.max(1400, text.length * 38)))
export function talking(on: boolean) {
  clearTimeout(timers.talking)
  setMoodSource({ talking: on })
}
