import { useEffect, useRef, useState } from 'react'
import { accuracy, hitGood, hitTrap, missGood, multiplierFor, ROUND_SECONDS, rushPace, rushStart, TRAP_PENALTY, type RushState } from '../../lib/rush'
import { play } from '../../lib/sound'
import { EndScreen, Intro, Stat, useScores } from './Shell'

type Target = { id: number; x: number; y: number; trap: boolean; born: number; life: number }
type Pop = { id: number; x: number; y: number; text: string; bad: boolean; born: number }

function Round({ onDone }: { onDone: (s: RushState) => void }) {
  const [targets, setTargets] = useState<Target[]>([])
  const [pops, setPops] = useState<Pop[]>([])
  const [stats, setStats] = useState<RushState>(rushStart)
  const [left, setLeft] = useState(ROUND_SECONDS)
  // The loop reads the latest values from refs, so it never restarts in the middle of a round.
  const live = useRef({ stats: rushStart, targets: [] as Target[], pops: [] as Pop[], next: 0, id: 0, start: 0, done: false })

  const commit = () => { setTargets([...live.current.targets]); setPops([...live.current.pops]); setStats(live.current.stats) }
  const pop = (t: { x: number; y: number }, text: string, bad: boolean, now: number) => live.current.pops.push({ id: ++live.current.id, x: t.x, y: t.y, text, bad, born: now })

  useEffect(() => {
    const g = live.current
    g.start = performance.now(); g.next = g.start + 500
    const id = setInterval(() => {
      const now = performance.now(), elapsed = (now - g.start) / 1000
      if (g.done) return
      if (elapsed >= ROUND_SECONDS) { g.done = true; clearInterval(id); setLeft(0); onDone(g.stats); return }
      const pace = rushPace(elapsed)
      if (now >= g.next) {
        const trap = Math.random() < pace.trap
        g.targets.push({ id: ++g.id, x: 8 + Math.random() * 80, y: 10 + Math.random() * 74, trap, born: now, life: pace.lifeMs })
        g.next = now + pace.spawnMs * (0.7 + Math.random() * 0.6)
      }
      // A good target that runs out of time breaks the combo. A trap that runs out is a trap avoided.
      g.targets = g.targets.filter((t) => {
        if (now - t.born < t.life) return true
        if (!t.trap) { g.stats = missGood(g.stats); pop(t, 'Miss', true, now); play('miss') }
        return false
      })
      g.pops = g.pops.filter((p) => now - p.born < 650)
      setLeft(Math.ceil(ROUND_SECONDS - elapsed))
      commit()
    }, 50)
    return () => { clearInterval(id); g.done = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (t: Target) => {
    const g = live.current
    if (g.done || !g.targets.includes(t)) return
    g.targets = g.targets.filter((x) => x !== t)
    const now = performance.now()
    if (t.trap) { g.stats = hitTrap(g.stats); pop(t, `−${TRAP_PENALTY}`, true, now); play('miss') }
    else { const m = multiplierFor(g.stats.combo); g.stats = hitGood(g.stats); pop(t, `+${10 * m}`, false, now); play('hit') }
    commit()
  }

  const mult = multiplierFor(stats.combo)
  return (
    <div className="mx-auto grid h-full w-full max-w-[860px] grid-rows-[auto_auto_1fr] gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stat label="Score" value={stats.score} tone="accent" />
        <Stat label="Combo" value={<span>{stats.combo} <span className="text-accent">×{mult}</span></span>} />
        <Stat label="Time" value={`${left}s`} />
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-raise"><div className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent),var(--edge))]" style={{ width: `${(left / ROUND_SECONDS) * 100}%`, transition: 'width 1s linear' }} /></div>
      <div className="arena relative min-h-[320px] touch-manipulation overflow-hidden rounded-2xl border border-line select-none" aria-label="Play area">
        {targets.map((t) => (
          <button key={t.id} type="button" className={`target ${t.trap ? 'trap' : 'good'}`} style={{ left: `${t.x}%`, top: `${t.y}%`, '--life': `${t.life}ms` } as React.CSSProperties}
            aria-label={t.trap ? 'Trap, avoid' : 'Target'} onPointerDown={(e) => { e.preventDefault(); tap(t) }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') tap(t) }}>
            <span aria-hidden>{t.trap ? '✕' : ''}</span>
          </button>
        ))}
        {pops.map((p) => <span key={p.id} aria-hidden className={`pop ${p.bad ? 'text-bad' : 'text-accent'}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{p.text}</span>)}
      </div>
    </div>
  )
}

export function ActionRush() {
  const { board, best, submit } = useScores('rush')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(RushState & { isBest: boolean }) | null>(null)

  if (result) return <EndScreen title="Time's up" score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Best combo', result.bestCombo], ['Accuracy', `${accuracy(result)}%`], ['Targets hit', result.hits], ['Traps hit', result.traps], ['Missed', result.misses]]} />
  if (playing) return <Round key={run} onDone={(s) => { setPlaying(false); setResult({ ...s, isBest: submit(s.score) }) }} />
  return (
    <Intro title="Action Rush" lines={[`${ROUND_SECONDS} seconds. Tap the glowing targets before they fade.`, `Avoid the pink traps: they cost ${TRAP_PENALTY} points and break your combo.`, 'Chain hits to raise the multiplier up to ×5. It gets faster as you go.']}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Start</button></div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
