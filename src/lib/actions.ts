import { site } from '../content'
import { createStore } from './store'
import { wave } from './avatarMood'
import { reducedNow, setPrefs } from './preferences'
import { tick } from './sound'

export const toast = createStore<{ id: number; text: string } | null>(null)
export const paletteOpen = createStore(false)
export const flash = createStore(0)

let timer: ReturnType<typeof setTimeout> | undefined
export function showToast(text: string) {
  clearTimeout(timer)
  toast.set({ id: Date.now(), text })
  timer = setTimeout(() => toast.set(null), 3200)
}

export async function copyEmail() {
  tick(700)
  try {
    await navigator.clipboard.writeText(site.email)
    showToast('Email copied')
    wave()
  } catch {
    showToast(`Copy was blocked. My email is ${site.email}`)
  }
}

export function limeFlash() {
  if (reducedNow()) return showToast('Lime mode, minus the motion')
  flash.set(flash.get() + 1)
}

export function goTo(id: string) {
  const el = document.getElementById(id)
  el?.scrollIntoView({ behavior: reducedNow() ? 'auto' : 'smooth' })
  el?.focus({ preventScroll: true })
}

export function printResume() {
  if (location.pathname !== '/') return location.assign('/?view=recruiter')
  setPrefs({ view: 'recruiter' })
  setTimeout(() => window.print(), 250)
}
