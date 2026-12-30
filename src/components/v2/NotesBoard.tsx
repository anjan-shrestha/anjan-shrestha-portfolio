import { useRef, useState } from 'react'
import { education, experience, site } from '../../content'

type Pos = { x: number; y: number }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const tones = ['bg-[#fff3b0]', 'bg-[#cfe6ff]', 'bg-[#d9f7d0]', 'bg-[#ffd9e4]', 'bg-[#e6dcff]', 'bg-[#ffe4c2]']
const start: Pos[] = [{ x: 0.04, y: 0.08 }, { x: 0.36, y: 0.04 }, { x: 0.7, y: 0.1 }, { x: 0.12, y: 0.52 }, { x: 0.46, y: 0.5 }, { x: 0.78, y: 0.56 }, { x: 0.28, y: 0.78 }, { x: 0.6, y: 0.82 }]

/** The notes come from the site's own content, so they stay true when it is edited. */
export function notes() {
  const now = experience[0]
  return [
    { id: 'role', label: 'I am a', text: site.role },
    { id: 'place', label: 'Based in', text: site.location },
    { id: 'now', label: 'Right now', text: now ? `${now.role}, ${now.company}` : site.status },
    { id: 'status', label: 'Looking for', text: site.status.replace(/^Available for /i, '') },
    { id: 'edu', label: 'Studied', text: education[0] ? `${education[0].name}, ${education[0].place}` : '' },
    { id: 'tools', label: 'Daily tools', text: 'React, TypeScript, Next.js' },
    { id: 'kind', label: 'Good at', text: 'Forms, KYC flows and live data' },
    { id: 'since', label: 'Building since', text: String(Math.min(...experience.map((e) => Number(e.dates.match(/\b(?:19|20)\d{2}\b/)?.[0]) || Infinity)) || '') },
  ].filter((n) => n.text && n.text !== 'Infinity')
}

export function NotesBoard() {
  const items = notes()
  const board = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<Pos[]>(() => items.map((_, i) => start[i % start.length]))
  const [top, setTop] = useState(0)
  const [order, setOrder] = useState<number[]>(() => items.map((_, i) => i))
  const drag = useRef<{ i: number; px: number; py: number; from: Pos } | null>(null)
  const move = (i: number, p: Pos) => setPos((all) => all.map((q, j) => (j === i ? { x: clamp(p.x), y: clamp(p.y) } : q)))
  const raise = (i: number) => { setTop(i); setOrder((o) => [...o.filter((x) => x !== i), i]) }
  return (
    <div>
      <div ref={board} className="relative h-[28rem] overflow-hidden rounded-3xl border border-line bg-card [--nw:9.5rem] sm:h-[32rem] sm:[--nw:11.5rem]"
        style={{ backgroundImage: 'radial-gradient(var(--line) 1px, transparent 1.4px)', backgroundSize: '22px 22px' }}>
        {items.map((n, i) => (
          <div key={n.id} role="button" tabIndex={0} aria-roledescription="draggable note" aria-label={`${n.label}: ${n.text}. Drag, or use the arrow keys, to move.`}
            className={`v2-note absolute rounded-xl p-3.5 text-ink ${tones[i % tones.length]}`}
            style={{ width: 'var(--nw)', left: `calc((100% - var(--nw)) * ${pos[i].x})`, top: `calc((100% - 7rem) * ${pos[i].y})`, zIndex: order.indexOf(i) + 1, transform: `rotate(${((i * 37) % 7) - 3}deg)` }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { i, px: e.clientX, py: e.clientY, from: pos[i] }; raise(i) }}
            onPointerMove={(e) => {
              const d = drag.current, b = board.current
              if (!d || d.i !== i || !b) return
              const r = b.getBoundingClientRect()
              move(i, { x: d.from.x + (e.clientX - d.px) / Math.max(1, r.width - e.currentTarget.offsetWidth), y: d.from.y + (e.clientY - d.py) / Math.max(1, r.height - e.currentTarget.offsetHeight) })
            }}
            onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
            onFocus={() => raise(i)}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 0.12 : 0.04
              const by: Record<string, Pos> = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step } }
              const d = by[e.key]
              if (!d) return
              e.preventDefault(); move(i, { x: pos[i].x + d.x, y: pos[i].y + d.y })
            }}>
            <p className="font-mono text-[0.7rem] tracking-[0.12em] uppercase opacity-70">{n.label}</p>
            <p className="mt-1 text-[1.02rem] leading-snug font-semibold">{n.text}</p>
          </div>
        ))}
        <span className="sr-only" aria-live="polite">{items[top]?.label}</span>
      </div>
      <p className="mt-3 text-[0.9rem]">Drag the notes, or focus one and use the arrow keys.</p>
    </div>
  )
}
