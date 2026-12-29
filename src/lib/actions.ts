import { site } from '../content'
import { sections } from '../schema'
import { createStore } from './store'
import { wave } from './avatarMood'
import { reducedNow, setPrefs } from './preferences'
import { play } from './sound'

export const toast = createStore<{ id: number; text: string } | null>(null)
export const paletteOpen = createStore(false)
export const flash = createStore(0)
/** Name of the project whose breakdown is open. */
export const breakdown = createStore('')

let timer: ReturnType<typeof setTimeout> | undefined
export function showToast(text: string) {
  clearTimeout(timer)
  toast.set({ id: Date.now(), text })
  timer = setTimeout(() => toast.set(null), 3200)
}

export async function copyEmail() {
  play('copy')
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
  play('lime')
  flash.set(flash.get() + 1)
}

/** Main sections have their own page; anything else is an element on the current page. */
export function goTo(id: string) {
  if ((sections as readonly string[]).includes(id) && location.pathname.replace(/\/$/, '') !== `/${id}`) return location.assign(`/${id}`)
  const el = document.getElementById(id)
  el?.scrollIntoView({ behavior: reducedNow() ? 'auto' : 'smooth' })
  el?.focus({ preventScroll: true })
}

export function printResume() {
  if (location.pathname !== '/') return location.assign('/?view=recruiter')
  setPrefs({ view: 'recruiter' })
  setTimeout(() => window.print(), 250)
}

/** Whether the chat window is open. The hero button and the avatar read this too. */
export const chatOpen = createStore(false)
