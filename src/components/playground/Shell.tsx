import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { reducedNow } from '../../lib/preferences'
import { Icon } from '../Icon'
import { addScore, readBoard, type GameId, type Score } from '../../lib/scores'
import { playerName } from '../../lib/scores'
import { play } from '../../lib/sound'

export function useScores(id: GameId) {
  const [board, setBoard] = useState<Score[]>(() => readBoard(id))
  const submit = (score: number) => {
    const r = addScore(id, score, playerName())
    setBoard(r.board)
    play(r.best ? 'success' : 'lose')
    return r.best
  }
  return { board, best: board[0]?.score ?? 0, submit }
}

/** The best five scores, kept in this browser only. */
export function Board({ board, highlight }: { board: Score[]; highlight?: number }) {
  if (!board.length) return <p className="text-[0.95rem]">No scores yet. Yours could be the first.</p>
  return (
    <ol className="grid gap-1.5" aria-label="Leaderboard">
      {board.slice(0, 5).map((s, i) => (
        <li key={`${s.at}-${i}`} className={`flex items-center gap-3 rounded-lg border px-3 py-1.5 text-[0.95rem] ${s.score === highlight && i === board.findIndex((b) => b.score === highlight) ? 'border-accent text-ink' : 'border-line'}`}>
          <span className="w-5 font-mono text-accent">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate">{s.name}</span>
          <span className="font-mono text-ink">{s.score}</span>
        </li>
      ))}
    </ol>
  )
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'accent' }) {
  return (
    <div className="min-w-[4.5rem] rounded-xl border border-line bg-card/70 px-3 py-1.5 text-center">
      <div className="text-[0.7rem] tracking-widest uppercase">{label}</div>
      <div className={`font-mono text-[1.25rem] leading-tight ${tone === 'accent' ? 'text-accent' : 'text-ink'}`}>{value}</div>
    </div>
  )
}

/** Shown when a game ends: the score, a few details, the leaderboard and what to do next. */
export function EndScreen({ title, score, isBest, details, board, onAgain, onMenu }: { title: string; score: number; isBest: boolean; details: [string, string | number][]; board: Score[]; onAgain: () => void; onMenu: () => void }) {
  return (
    <div className="end-in mx-auto grid w-full max-w-[560px] gap-6 text-center">
      <div>
        <p className="eyebrow">{isBest ? 'New personal best' : 'Round over'}</p>
        <h3 className="mt-2 text-[1.6rem] font-semibold tracking-tight">{title}</h3>
        <p className="grad-text mt-1 font-mono text-[clamp(3rem,10vw,4.5rem)] leading-none font-bold">{score}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {details.map(([k, v]) => <div key={k} className="rounded-xl border border-line bg-card/70 px-3 py-2"><dt className="text-[0.75rem] tracking-wide uppercase">{k}</dt><dd className="font-mono text-[1.1rem] text-ink">{v}</dd></div>)}
      </dl>
      <div className="text-left"><h4 className="mb-2 text-center text-[0.9rem] tracking-widest uppercase">Top scores on this device</h4><Board board={board} highlight={score} /></div>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-fill btn-glow" onClick={() => { play('select'); onAgain() }} autoFocus>Play again</button>
        <button type="button" className="btn" onClick={() => { play('tap'); onMenu() }}>Back to menu</button>
      </div>
    </div>
  )
}

export function Intro({ title, lines, children }: { title: string; lines: string[]; children: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-6 text-center">
      <div><h3 className="text-[1.7rem] font-semibold tracking-tight">{title}</h3><ul className="mt-3 grid gap-1.5 text-[1.02rem]">{lines.map((l) => <li key={l}>{l}</li>)}</ul></div>
      {children}
    </div>
  )
}

/** True while the visitor is typing in a field (such as their leaderboard name), so game keys leave it alone. */
export const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"]')

/** Whether shooting games fire on their own. Remembered in this browser; on by default. */
export function useAutoFire() {
  const [auto, setAuto] = useState(() => { try { return localStorage.getItem('autofire') !== '0' } catch { return true } })
  const ref = useRef(auto)
  const set = (v: boolean) => { ref.current = v; setAuto(v); try { localStorage.setItem('autofire', v ? '1' : '0') } catch { /* private mode */ } }
  return { auto, autoRef: ref, setAuto: set }
}

/** A short vibration on phones that support it (skipped when motion is reduced). */
export const buzz = (pattern: number | number[]) => { try { if (!reducedNow()) navigator.vibrate?.(pattern) } catch { /* not supported */ } }

/** True on touch screens, where the on-screen controls are shown. */
export function useTouch() {
  const [touch, setTouch] = useState(false)
  useEffect(() => {
    const m = matchMedia('(pointer: coarse)')
    const on = () => setTouch(m.matches)
    on(); m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return touch
}

/** Yeseva One and Figtree, used by Last One Standing and Pagoda. Fetched once, the first time either game opens. */
export function useGameFonts() {
  useEffect(() => {
    if (document.getElementById('game-fonts')) return
    const l = document.createElement('link'); l.id = 'game-fonts'; l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Yeseva+One&display=swap'
    document.head.appendChild(l)
  }, [])
}

export type Pad = { x: number; y: number; fire: boolean; special: boolean }
export const newPad = (): Pad => ({ x: 0, y: 0, fire: false, special: false })
/** Reads the one-press special button and clears it, so one press does one thing. */
export const takeSpecial = (pad: Pad) => { const s = pad.special; pad.special = false; return s }

/** Phone controls: a thumb stick on the left, and FIRE plus a special move on the right. */
export function TouchControls({ pad, axes = 'xy', fire, special }: { pad: MutableRefObject<Pad>; axes?: 'x' | 'xy'; fire?: boolean; special?: { label: string; ready: boolean } }) {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const move = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect(), r = b.width / 2
    let dx = e.clientX - (b.left + r), dy = axes === 'x' ? 0 : e.clientY - (b.top + r)
    const len = Math.hypot(dx, dy)
    if (len > r) { dx = (dx / len) * r; dy = (dy / len) * r }
    pad.current.x = dx / r; pad.current.y = dy / r
    setKnob({ x: dx, y: dy })
  }
  const release = () => { pad.current.x = 0; pad.current.y = 0; setKnob({ x: 0, y: 0 }) }
  const hold = (on: boolean) => (e: React.PointerEvent) => { e.preventDefault(); if (on) e.currentTarget.setPointerCapture(e.pointerId); pad.current.fire = on }
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-3 select-none">
      <div ref={base} className={`pad-stick pointer-events-auto ${axes === 'x' ? 'pad-stick-x' : ''}`} aria-hidden
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => { if (e.buttons) move(e) }} onPointerUp={release} onPointerCancel={release}>
        <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
      </div>
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {special && <button type="button" className="pad-btn pad-special" disabled={!special.ready} onPointerDown={(e) => { e.preventDefault(); pad.current.special = true }} onContextMenu={(e) => e.preventDefault()}>{special.label}</button>}
        {fire && <button type="button" className="pad-btn" aria-label="Fire (hold)" onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerCancel={hold(false)} onContextMenu={(e) => e.preventDefault()}>FIRE</button>}
      </div>
    </div>
  )
}

/** Pause and auto-fire switches shared by the action games. */
export function GameButtons({ paused, onPause, autoFire }: { paused: boolean; onPause: () => void; autoFire?: { on: boolean; set: (v: boolean) => void } }) {
  return (
    <div className="flex items-center gap-2">
      {autoFire && <button type="button" className="btn !min-h-9 !px-3 text-[0.82rem]" aria-pressed={autoFire.on} onClick={() => autoFire.set(!autoFire.on)}>Auto-fire {autoFire.on ? 'on' : 'off'}</button>}
      <button type="button" className="icon-btn" aria-label={paused ? 'Resume' : 'Pause'} title={paused ? 'Resume (P)' : 'Pause (P)'} onClick={onPause}><Icon name={paused ? 'play' : 'pause'} /></button>
    </div>
  )
}
