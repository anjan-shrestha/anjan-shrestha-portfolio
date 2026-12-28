import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKey } from 'react'
import { filterCommands, getCommands, type Command } from '../lib/commands'
import { paletteOpen } from '../lib/actions'
import { usePrefs } from '../lib/preferences'
import { play } from '../lib/sound'

export function CommandPalette() {
  const open = paletteOpen.use()
  usePrefs()
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); paletteOpen.set(!paletteOpen.get()) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // Cleared on close, before the next key press, so a quick reopen never starts with the old search.
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (open) { if (!dialog.open) { dialog.showModal(); play('open') } return }
    setQuery(''); setIndex(0)
    if (dialog.open) dialog.close()
  }, [open])

  const list = filterCommands(getCommands(), query)
  const active = Math.min(index, list.length - 1)
  useEffect(() => { document.getElementById(`cmd-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active])

  const run = (c: Command) => {
    ref.current!.close() // returns focus before the command moves it
    paletteOpen.set(false)
    play('select')
    c.run()
  }
  const onKey = (e: ReactKey) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (list.length) setIndex((active + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length)
    } else if (e.key === 'Enter' && list[active]) { e.preventDefault(); run(list[active]) }
  }
  return (
    <dialog ref={ref} aria-label="Command palette" onCancel={(e) => { e.preventDefault(); paletteOpen.set(false) }} onClose={() => { if (!ref.current?.open) paletteOpen.set(false) }} onClick={(e) => e.target === ref.current && paletteOpen.set(false)}
      className="palette mx-auto mt-[14vh] mb-0 w-[min(560px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-line bg-card shadow-2xl">
      {open && (
        <div onKeyDown={onKey}>
          <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setIndex(0) }} placeholder="Search commands" aria-label="Search commands"
            role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={list.length ? `cmd-${active}` : undefined}
            className="h-14 w-full border-b border-line bg-transparent px-5 text-[1.05rem] text-ink outline-none placeholder:text-body" />
          <ul id="cmd-list" role="listbox" aria-label="Commands" className="max-h-[min(380px,55vh)] overflow-y-auto p-2">
            {list.map((c, i) => (
              <li key={c.id} id={`cmd-${i}`} role="option" aria-selected={i === active} onPointerMove={() => setIndex(i)} onClick={() => run(c)}
                className={`flex cursor-pointer justify-between gap-4 rounded-lg px-3 py-2.5 ${i === active ? 'bg-raise text-ink' : ''}`}>
                <span>{c.label}</span><span className="text-[0.86rem] text-body">{c.group}</span>
              </li>
            ))}
            {!list.length && <li className="px-3 py-6 text-center">No command matches "{query}"</li>}
          </ul>
        </div>
      )}
    </dialog>
  )
}
