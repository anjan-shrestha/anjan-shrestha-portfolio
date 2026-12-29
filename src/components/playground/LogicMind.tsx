import { useEffect, useRef, useState } from 'react'
import { HINT_COST, levels, makeGame, QUESTIONS, scoreAnswer, type Level } from '../../lib/puzzles'
import { play } from '../../lib/sound'
import { Board, EndScreen, Intro, Stat, useScores, typing } from './Shell'

type Result = { score: number; right: number; hints: number; level: Level }

function Round({ level, onDone }: { level: Level; onDone: (r: Result) => void }) {
  const cfg = levels.find((l) => l.id === level)!
  const [puzzles] = useState(() => makeGame(level))
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [gained, setGained] = useState(0)
  const [streak, setStreak] = useState(0)
  const [right, setRight] = useState(0)
  const [hints, setHints] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [left, setLeft] = useState(cfg.seconds)
  const deadline = useRef(0)
  const p = puzzles[i]
  const answered = picked !== null

  const answer = (choice: number, secondsLeft = left) => {
    if (answered) return
    const correct = choice === p.answer
    const points = scoreAnswer({ level, correct, secondsLeft, hinted, streak })
    setPicked(choice); setGained(points); setScore((s) => s + points)
    setStreak(correct ? streak + 1 : 0)
    if (correct) setRight((r) => r + 1)
    play(correct ? 'hit' : 'miss')
  }
  const next = () => {
    if (i + 1 >= puzzles.length) return onDone({ score, right, hints, level })
    play('next')
    setI(i + 1); setPicked(null); setHinted(false); setLeft(cfg.seconds)
  }
  const hint = () => { if (answered || hinted) return; setHinted(true); setHints((h) => h + 1); play('hint') }

  // Counts down from a fixed deadline, so a slow tab cannot stretch the time.
  useEffect(() => {
    if (answered) return
    deadline.current = Date.now() + cfg.seconds * 1000
    const id = setInterval(() => {
      const s = Math.ceil((deadline.current - Date.now()) / 1000)
      setLeft(Math.max(0, s))
      if (s <= 0) answer(-1, 0)
    }, 200)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, answered])
  useEffect(() => { if (!answered && left > 0 && left <= 5) play('tick') }, [left, answered])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= p.options.length && !answered) answer(n - 1)
      else if (e.key.toLowerCase() === 'h') hint()
      else if (e.key === 'Enter' && answered) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  const urgent = left <= 7 && !answered
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stat label="Question" value={`${i + 1}/${QUESTIONS}`} />
        <Stat label="Score" value={score} tone="accent" />
        <Stat label="Streak" value={streak} />
        <Stat label="Time" value={<span className={urgent ? 'text-bad' : ''}>{left}s</span>} />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-raise" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={QUESTIONS} aria-valuenow={i + (answered ? 1 : 0)}><div className="h-full rounded-full bg-[linear-gradient(90deg,var(--edge),var(--accent))] transition-[width] duration-500" style={{ width: `${((i + (answered ? 1 : 0)) / QUESTIONS) * 100}%` }} /></div>
      <div className="h-1 overflow-hidden rounded-full bg-raise"><div className="h-full rounded-full transition-[width] duration-200 ease-linear" style={{ width: `${(left / cfg.seconds) * 100}%`, background: urgent ? 'var(--bad)' : 'var(--accent)' }} /></div>

      <div key={i} className="card glow-border question-in p-5 sm:p-7">
        <p className="eyebrow">{p.kind}</p>
        {p.shown ? (
          <>
            <p className="mt-3 text-ink">{p.prompt}</p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Sequence">
              {p.shown.map((s, k) => <li key={k} className={`tile ${s === '?' ? 'tile-q' : ''}`}>{s === '?' && answered ? p.options[p.answer] : s}</li>)}
            </ul>
          </>
        ) : <p className="mt-3 text-[1.15rem] leading-snug text-ink">{p.prompt}</p>}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Answers">
          {p.options.map((o, k) => {
            const state = !answered ? '' : k === p.answer ? 'good' : k === picked ? 'bad' : 'dim'
            return (
              <button key={o} type="button" className={`choice ${state}`} disabled={answered} onClick={() => answer(k)}>
                <span className="font-mono text-accent">{k + 1}</span><span>{o}</span>
              </button>
            )
          })}
        </div>
        {hinted && !answered && <p className="mt-4 rounded-lg border border-line bg-raise px-4 py-2.5 text-[0.98rem]"><span className="text-accent">Hint: </span>{p.hint}</p>}
        {answered && (
          <div className="mt-5" role="status">
            <p className={`font-semibold ${picked === p.answer ? 'text-accent' : 'text-bad'}`}>{picked === p.answer ? `Correct. +${gained}` : picked === -1 ? "Time's up." : 'Not quite.'}</p>
            <p className="mt-1">{p.explain}</p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn" disabled={answered || hinted} onClick={hint}>{hinted ? 'Hint used' : `Hint (−${HINT_COST})`}</button>
        {answered && <button type="button" className="btn btn-fill btn-glow" onClick={next} autoFocus>{i + 1 >= puzzles.length ? 'See results' : 'Next question'}</button>}
        {!answered && <p className="hidden text-[0.85rem] sm:block">Keys: 1–4 to answer, H for a hint</p>}
      </div>
    </div>
  )
}

export function LogicMind() {
  const { board, best, submit } = useScores('logic')
  const [level, setLevel] = useState<Level | null>(null)
  const [result, setResult] = useState<(Result & { isBest: boolean }) | null>(null)

  if (result) {
    const grade = result.right >= 9 ? 'Sharp mind' : result.right >= 6 ? 'Solid thinking' : 'Keep practising'
    return <EndScreen title={`${grade}: ${levels.find((l) => l.id === result.level)!.label}`} score={result.score} isBest={result.isBest} board={board} onAgain={() => setResult(null)} onMenu={() => { setResult(null); setLevel(null) }}
      details={[['Correct', `${result.right}/${QUESTIONS}`], ['Accuracy', `${Math.round((result.right / QUESTIONS) * 100)}%`], ['Hints used', result.hints]]} />
  }
  if (level) return <Round key={level} level={level} onDone={(r) => setResult({ ...r, isBest: submit(r.score) })} />
  return (
    <Intro title="Logical Mind" lines={[`${QUESTIONS} questions: number sequences, patterns and reasoning.`, 'Answer fast for bonus points. Hints help, but cost points.']}>
      <div className="grid gap-3 sm:grid-cols-3">
        {levels.map((l) => <button key={l.id} type="button" className="card glow-border p-4 text-center transition-transform hover:-translate-y-1" onClick={() => { play('select'); setLevel(l.id) }}>
          <span className="block text-[1.2rem] font-semibold text-ink">{l.label}</span><span className="block text-[0.9rem]">{l.blurb}</span><span className="mt-2 block font-mono text-[0.8rem] text-accent">{l.seconds}s · ×{l.multiplier}</span>
        </button>)}
      </div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
      {board.length > 0 && <div className="text-left"><Board board={board} /></div>}
    </Intro>
  )
}
