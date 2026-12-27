import { useSyncExternalStore } from 'react'

export function createStore<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
  const get = () => value
  return {
    get, subscribe,
    set(next: T) { if (Object.is(next, value)) return; value = next; listeners.forEach((fn) => fn()) },
    use: () => useSyncExternalStore(subscribe, get, get),
  }
}
