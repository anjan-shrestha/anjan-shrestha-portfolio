import { useEffect, useRef, useState } from 'react'
import { useReduced } from '../../lib/preferences'
import { play as sound } from '../../lib/sound'
import { Icon } from '../Icon'

// Invented companies, so nobody mistakes these for market prices.
const start = [{ name: 'Hydro A', units: 120, open: 412, price: 412 }, { name: 'Bank B', units: 80, open: 655, price: 655 }, { name: 'Telecom C', units: 45, open: 890, price: 890 }]
const money = (n: number) => `Rs ${Math.round(n).toLocaleString('en-IN')}`
const colors = ['var(--accent)', 'var(--body)', 'var(--edge)']

export function Valuation() {
  const reduced = useReduced()
  const [rows, setRows] = useState(start)
  const [paused, setPaused] = useState(reduced)
  const ref = useRef<HTMLDivElement>(null)
  const move = () => setRows((r) => r.map((x) => ({ ...x, price: Math.max(50, x.price * (1 + (Math.random() - 0.49) * 0.018)) })))
  useEffect(() => {
    if (paused) return
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }); io.observe(ref.current!)
    const id = setInterval(() => { if (visible && !document.hidden) move() }, 1000)
    return () => { clearInterval(id); io.disconnect() }
  }, [paused])
  // Worked out on every render from units and prices. Nothing here is stored, so nothing can go stale.
  const total = rows.reduce((s, r) => s + r.units * r.price, 0)
  const opened = rows.reduce((s, r) => s + r.units * r.open, 0)
  const change = opened ? ((total - opened) / opened) * 100 : 0
  const trade = (i: number, by: number) => { sound(by > 0 ? 'next' : 'back'); setRows(rows.map((r, j) => (j === i ? { ...r, units: Math.max(0, r.units + by) } : r))) }
  return (
    <div ref={ref}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p>Portfolio value</p><p className="text-[2.4rem] leading-tight font-semibold tracking-tight text-ink tabular-nums">{money(total)}</p><p className={`tabular-nums ${change < 0 ? 'text-bad' : 'text-accent'}`}>{change < 0 ? 'Down' : 'Up'} {Math.abs(change).toFixed(2)}% since open</p></div>
        <button type="button" className="btn !min-h-10" onClick={() => { sound('tap'); setPaused(!paused) }}><Icon name={paused ? 'play' : 'pause'} />{paused ? 'Start prices' : 'Pause prices'}</button>
      </div>
      <div className="my-6 flex h-3 gap-1 overflow-hidden rounded-full" aria-hidden>{rows.map((r, i) => <span key={r.name} className="transition-[width] duration-500" style={{ width: `${total ? (r.units * r.price * 100) / total : 0}%`, background: colors[i] }} />)}</div>
      <ul className="border-t border-line">
        {rows.map((r, i) => (
          <li key={r.name} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 border-b border-line py-3 sm:grid-cols-[1.2fr_1fr_auto_1fr]">
            <span className="flex items-center gap-2.5 text-ink"><span className="size-2.5 rounded-full" style={{ background: colors[i] }} />{r.name}</span>
            <span className="text-right tabular-nums sm:text-left">Rs {r.price.toFixed(1)}</span>
            <span className="flex items-center gap-1"><button type="button" className="icon-btn border border-line text-[1.2rem]" aria-label={`Sell 10 ${r.name}`} disabled={!r.units} onClick={() => trade(i, -10)}>−</button><span className="w-20 text-center text-ink tabular-nums">{r.units} units</span><button type="button" className="icon-btn border border-line text-[1.2rem]" aria-label={`Buy 10 ${r.name}`} onClick={() => trade(i, 10)}>+</button></span>
            <span className="text-right text-ink tabular-nums">{money(r.units * r.price)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
