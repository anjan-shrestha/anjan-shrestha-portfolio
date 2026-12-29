import { useSyncExternalStore } from 'react'

/** `server` is what the page shows while the server renders and while the browser hydrates, so both agree. */
export function createStore<T>(initial: T, server: T = initial) {
  let value = initial
  const listeners = new Set<() => void>()
  const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
  const get = () => value
  const getServer = () => server
  return {
    get, subscribe,
    set(next: T) { if (Object.is(next, value)) return; value = next; listeners.forEach((fn) => fn()) },
    use: () => useSyncExternalStore(subscribe, get, getServer),
  }
}
