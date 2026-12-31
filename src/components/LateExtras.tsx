import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { data } from '../content'
import { chatOpen, paletteOpen, toast } from '../lib/actions'

const Chat = dynamic(() => import('./Chat').then((m) => m.Chat), { ssr: false })
const CommandPalette = dynamic(() => import('./CommandPalette').then((m) => m.CommandPalette), { ssr: false })
const Toast = dynamic(() => import('./Toast').then((m) => m.Toast), { ssr: false })

/** True once the page has loaded and the browser has a quiet moment. */
function useIdle() {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let id = 0
    const go = () => { id = 'requestIdleCallback' in window ? requestIdleCallback(() => setIdle(true), { timeout: 4000 }) : (globalThis as Window & typeof globalThis).setTimeout(() => setIdle(true), 1500) }
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true })
    return () => { window.removeEventListener('load', go); if ('cancelIdleCallback' in window) cancelIdleCallback(id); clearTimeout(id) }
  }, [])
  return idle
}

/**
 * The chat assistant, command palette and toasts. None of them is needed to read the page, so their code loads after
 * the page has finished and the browser is idle, keeping it off the critical path. Opening one earlier (the hero's
 * chat button, Ctrl K, copying the email) loads it straight away.
 */
export function LateExtras({ palette = true }: { palette?: boolean }) {
  const idle = useIdle()
  const wantChat = chatOpen.use(), wantPalette = paletteOpen.use(), note = toast.use()
  const [keyed, setKeyed] = useState(false)
  // Ctrl K / Cmd K before the palette has loaded still opens it.
  useEffect(() => {
    if (!palette || idle || keyed || wantPalette) return
    const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setKeyed(true); paletteOpen.set(true) } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [palette, idle, keyed, wantPalette])
  return (
    <>
      {palette && (idle || wantPalette || keyed) && <CommandPalette />}
      {data.chat.enabled && (idle || wantChat) && <Chat />}
      {(idle || !!note) && <Toast />}
    </>
  )
}
