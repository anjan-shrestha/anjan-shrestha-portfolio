import { useEffect, useMemo, useRef, useState } from 'react'
import { accuracyOf, flip, isMismatch, memoryScore, newDeck, settle, sizes, type MemoryState } from '../../lib/memory'
import { play } from '../../lib/sound'
import { EndScreen, Intro, Stat, useScores } from './Shell'

type Size = (typeof sizes)[number]

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ left: (i * 37) % 100, delay: (i % 9) * 0.07, hue: i % 3, drift: ((i * 53) % 60) - 30 })), [])
  return <div className="confetti" aria-hidden>{bits.map((b, i) => <i key={i} data-hue={b.hue} style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, '--drift': `${b.drift}px` } as React.CSSProperties} />)}</div>
}

function Round({ size, onDone }: { size: Size; onDone: (r: { score: number; moves: number; seconds: number; pairs: number }) => void }) {
  const [s, setS] = useState<MemoryState>(() => newDeck(size.pairs))
  const [seconds, setSeconds] = useState(0)
  const [won, setWon] = useState(false)
  const started = useRef(0)

  useEffect(() => {
    if (s.done) return
    const id = setInterval(() => { if (started.current) setSeconds(Math.floor((Date.now() - started.current) / 1000)) }, 250)
    return () => clearInterval(id)
  }, [s.done])
  // A mismatched pair stays visible for a moment, then turns back.
  useEffect(() => {
    if (!isMismatch(s)) return
    const id = setTimeout(() => setS((x) => settle(x)), 750)
    return () => clearTimeout(id)
  }, [s])
  useEffect(() => {
    if (!s.done) return
    const total = Math.max(1, Math.round((Date.now() - started.current) / 1000))
    setSeconds(total); setWon(true); play('success')
    const id = setTimeout(() => onDone({ score: memoryScore({ pairs: size.pairs, par: size.par, moves: s.moves, seconds: total }), moves: s.moves, seconds: total, pairs: size.pairs }), 2300)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.done])

  const pick = (i: number) => {
    if (s.matched[i] || s.open.includes(i) || s.open.length >= 2) return
    if (!started.current) started.current = Date.now()
    const next = flip(s, i)
    play(next.matched[i] && next.open.length === 0 ? 'match' : 'flip')
    setS(next)
  }
  const matchedCount = s.matched.filter(Boolean).length / 2
  return (
    <div className="relative mx-auto grid w-full max-w-[760px] gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stat label="Moves" value={s.moves} />
        <Stat label="Pairs" value={`${matchedCount}/${size.pairs}`} tone="accent" />
        <Stat label="Accuracy" value={`${accuracyOf(matchedCount, s.moves)}%`} />
        <Stat label="Time" value={`${seconds}s`} />
      </div>
      <div className="mem-grid grid gap-2.5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))`, maxWidth: `${size.cols * 118}px`, marginInline: 'auto', width: '100%' }} role="group" aria-label="Cards">
        {s.deck.map((c, i) => {
          const up = s.matched[i] || s.open.includes(i)
          return (
            <button key={i} type="button" className="flip-card" data-up={up} data-matched={s.matched[i]} aria-label={up ? c : 'Hidden card'} aria-pressed={up} onClick={() => pick(i)}>
              <span className="flip-inner"><span className="flip-face flip-back" aria-hidden>?</span><span className="flip-face flip-front">{c}</span></span>
            </button>
          )
        })}
      </div>
      {won && <><Confetti /><p className="win-banner" role="status">All pairs found!</p></>}
    </div>
  )
}

export function MemoryMaster() {
  const { board, best, submit } = useScores('memory')
  const [size, setSize] = useState<Size | null>(null)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; moves: number; seconds: number; pairs: number; isBest: boolean } | null>(null)

  if (result) return <EndScreen title="Memory master" score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1) }} onMenu={() => { setResult(null); setSize(null) }}
    details={[['Moves', result.moves], ['Time', `${result.seconds}s`], ['Accuracy', `${accuracyOf(result.pairs, result.moves)}%`]]} />
  if (size) return <Round key={`${size.id}-${run}`} size={size} onDone={(r) => setResult({ ...r, isBest: submit(r.score) })} />
  return (
    <Intro title="Memory Master" lines={['Flip two cards at a time and find every matching pair.', 'Fewer moves and a faster time give a higher score.']}>
      <div className="grid gap-3 sm:grid-cols-3">
        {sizes.map((z) => <button key={z.id} type="button" className="card glow-border p-4 text-center transition-transform hover:-translate-y-1" onClick={() => { play('select'); setSize(z) }}>
          <span className="block font-mono text-[1.4rem] text-ink">{z.label}</span><span className="block text-[0.9rem]">{z.pairs} pairs</span>
        </button>)}
      </div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
