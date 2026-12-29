import { useEffect, useRef, useState } from 'react'
import { codeScore, grade, levels, names, newCode, palette, type CodeLevel } from '../../lib/code'
import { play } from '../../lib/sound'
import { Board, EndScreen, Intro, Stat, useScores, typing } from './Shell'

type Row = { guess: number[]; exact: number; near: number }
type Result = { score: number; won: boolean; tries: number; seconds: number; code: number[]; level: CodeLevel }

const Peg = ({ c, size = 30 }: { c: number | null; size?: number }) => (
  <span aria-hidden className="inline-block rounded-full border border-line" style={{ width: size, height: size, background: c === null ? 'transparent' : palette[c], boxShadow: c === null ? 'none' : `0 0 12px -2px ${palette[c]}` }} />
)

function Round({ level, onDone }: { level: CodeLevel; onDone: (r: Result) => void }) {
  const cfg = levels.find((l) => l.id === level)!
  const [code] = useState(() => newCode(cfg.slots, cfg.colors))
  const [rows, setRows] = useState<Row[]>([])
  const [draft, setDraft] = useState<(number | null)[]>(() => Array(cfg.slots).fill(null))
  const [seconds, setSeconds] = useState(0)
  const [note, setNote] = useState('')
  const started = useRef(Date.now())
  useEffect(() => { const id = setInterval(() => setSeconds(Math.floor((Date.now() - started.current) / 1000)), 500); return () => clearInterval(id) }, [])

  const place = (c: number) => {
    const at = draft.indexOf(null)
    if (at < 0) return
    play('tap'); setNote(''); setDraft(draft.map((d, i) => (i === at ? c : d)))
  }
  const remove = (i: number) => { play('tap'); setDraft(draft.map((d, k) => (k === i ? null : d))) }
  const back = () => { const last = draft.map((d) => d !== null).lastIndexOf(true); if (last >= 0) remove(last) }
  const submit = () => {
    if (draft.includes(null)) { setNote(`Fill all ${cfg.slots} slots first.`); play('error'); return }
    const guess = draft as number[]
    const g = grade(code, guess)
    const next = [...rows, { guess, ...g }]
    setRows(next); setDraft(Array(cfg.slots).fill(null))
    const secs = Math.floor((Date.now() - started.current) / 1000)
    if (g.exact === cfg.slots) { play('success'); return onDone({ score: codeScore(level, next.length, secs), won: true, tries: next.length, seconds: secs, code, level }) }
    if (next.length >= cfg.tries) { play('lose'); return onDone({ score: 0, won: false, tries: next.length, seconds: secs, code, level }) }
    play(g.exact ? 'match' : 'flip')
  }

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= cfg.colors) place(n - 1)
      else if (e.key === 'Backspace') back()
      else if (e.key === 'Enter') { e.preventDefault(); submit() }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-5">
      <div className="flex items-center justify-between gap-3">
        <Stat label="Tries left" value={cfg.tries - rows.length} tone="accent" /><Stat label="Level" value={cfg.label} /><Stat label="Time" value={`${seconds}s`} />
      </div>
      <ol className="grid gap-2" aria-label="Your guesses">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl border border-line bg-card/70 px-3 py-2">
            <span className="w-5 font-mono text-[0.85rem]">{i + 1}</span>
            <span className="flex flex-1 gap-2">{r.guess.map((c, k) => <Peg key={k} c={c} />)}</span>
            <span className="font-mono text-[0.9rem]" aria-label={`${r.exact} in the right place, ${r.near} right colour but wrong place`}><span className="text-accent">●{r.exact}</span> <span>○{r.near}</span></span>
          </li>
        ))}
      </ol>
      <div className="card glow-border grid gap-4 p-4">
        <div className="flex justify-center gap-2.5" role="group" aria-label="Your next guess">
          {draft.map((d, i) => <button key={i} type="button" className="grid size-11 place-items-center rounded-full border border-dashed border-line" aria-label={d === null ? `Slot ${i + 1} empty` : `Slot ${i + 1}: ${names[d]}. Press to clear`} onClick={() => d !== null && remove(i)}><Peg c={d} size={34} /></button>)}
        </div>
        <div className="flex flex-wrap justify-center gap-2.5" role="group" aria-label="Colours">
          {Array.from({ length: cfg.colors }, (_, c) => <button key={c} type="button" className="rounded-full p-1 transition-transform hover:scale-110" aria-label={`${names[c]} (key ${c + 1})`} onClick={() => place(c)}><Peg c={c} size={36} /></button>)}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn" onClick={back}>Undo</button>
          <button type="button" className="btn btn-fill btn-glow" onClick={submit}>Check code</button>
        </div>
        <p className="min-h-[1.4em] text-center text-[0.9rem]" role="status">{note || `● right colour, right place · ○ right colour, wrong place. Colours can repeat. Keys 1–${cfg.colors}, Backspace, Enter.`}</p>
      </div>
    </div>
  )
}

export function CodeBreaker() {
  const { board, best, submit } = useScores('code')
  const [level, setLevel] = useState<CodeLevel | null>(null)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(Result & { isBest: boolean }) | null>(null)

  if (result) return <EndScreen title={result.won ? 'Code cracked' : 'Locked out'} score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1) }} onMenu={() => { setResult(null); setLevel(null) }}
    details={[['Level', levels.find((l) => l.id === result.level)!.label], ['Tries', result.tries], ['Time', `${result.seconds}s`], ...(result.won ? [] : [['The code was', result.code.map((c) => names[c]).join(' · ')] as [string, string]])]} />
  if (level) return <Round key={`${level}-${run}`} level={level} onDone={(r) => setResult({ ...r, isBest: r.won ? submit(r.score) : false })} />
  return (
    <Intro title="Code Breaker" lines={['A secret colour code is hidden. Guess it using the hints after every try.', '● means right colour in the right place. ○ means right colour, wrong place.', 'Fewer tries and a faster time score more.']}>
      <div className="grid gap-3 sm:grid-cols-3">
        {levels.map((l) => <button key={l.id} type="button" className="card glow-border p-4 text-center transition-transform hover:-translate-y-1" onClick={() => { play('select'); setLevel(l.id) }}>
          <span className="block text-[1.2rem] font-semibold text-ink">{l.label}</span><span className="block text-[0.9rem]">{l.slots} slots · {l.colors} colours</span><span className="mt-2 block font-mono text-[0.8rem] text-accent">{l.tries} tries</span>
        </button>)}
      </div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
      {board.length > 0 && <div className="text-left"><Board board={board} /></div>}
    </Intro>
  )
}
