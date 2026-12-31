import { useEffect, useRef, useState } from 'react'
import { createGame, score, step, worldSize, type Game, type PagodaEvent } from '../../lib/pagoda'
import { setPrefs, usePrefs } from '../../lib/preferences'
import { addScore, bestScore, playerName } from '../../lib/scores'
import { drawGame, p } from './pagodaScene'
import { typing, useGameFonts, useTouch } from './Shell'

const FONT = 'Figtree, system-ui, sans-serif'
const HEADING = { fontFamily: '"Yeseva One", Georgia, serif' }
const NOTES: Partial<Record<PagodaEvent, number[]>> = { floor: [262], perfect: [523, 659], wider: [523, 659, 784], miss: [330, 262, 196] }
const POP = { ready: ['Ready to build?', 'Build'], paused: ['Paused', 'Keep building'], over: ['That one missed', 'Build again'] } as const

type Phase = 'ready' | 'playing' | 'paused' | 'over'

let audio: AudioContext | undefined
function getAudio() {
  if (typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  void audio.resume()
  return audio
}

/** Plays notes one after another: triangle waves that fade out over 0.16 seconds. */
function playNotes(notes: number[]) {
  const c = getAudio()
  if (!c) return
  notes.forEach((f, i) => {
    const t = c.currentTime + i * 0.085
    const osc = c.createOscillator(), gain = c.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(f, t)
    gain.gain.setValueAtTime(0.12, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
    osc.connect(gain).connect(c.destination)
    osc.start(t); osc.stop(t + 0.17)
  })
}

const Key = ({ children }: { children: string }) => <kbd className="pagoda-key">{children}</kbd>

/** Pagoda: a floor slides over the tower, the player drops it, and whatever hangs over the edge breaks off. */
export function Pagoda() {
  useGameFonts()
  const touch = useTouch()
  const { sound } = usePrefs()
  const soundRef = useRef(sound)
  useEffect(() => { soundRef.current = sound }, [sound])

  const canvas = useRef<HTMLCanvasElement>(null)
  const mainBtn = useRef<HTMLButtonElement>(null)
  const guide = useRef<HTMLElement>(null)
  const phaseRef = useRef<Phase>('ready')
  const drops = useRef(false)
  const overAt = useRef(0)
  const best = useRef(0)
  const api = useRef({ start: () => {}, resume: () => {}, pause: () => {} })
  const [phase, setPhase] = useState<Phase>('ready')
  const [floors, setFloors] = useState(0)
  const [tallest, setTallest] = useState(() => { best.current = bestScore('pagoda'); return best.current })
  const [result, setResult] = useState({ floors: 0, isBest: false })

  useEffect(() => {
    const cv = canvas.current!
    const ctx = cv.getContext('2d')
    if (!ctx) return
    let game: Game | null = null
    let raf = 0, last = 0
    const go = (next: Phase) => { phaseRef.current = next; setPhase(next) }
    const draw = () => { if (game) drawGame(ctx, game, p, FONT) }

    // Draw at the sharpness of the screen (up to 2x), scaled so the game can work in world units.
    const fit = () => {
      const cw = Math.max(1, cv.clientWidth), ch = Math.max(1, cv.clientHeight)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr)
      const world = worldSize(cw, ch)
      if (game) { game.width = world.width; game.height = world.height }
      else game = createGame(world.width, world.height)
      const scale = cv.height / world.height
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw()
    }
    const ro = new ResizeObserver(fit)
    ro.observe(cv); fit()

    const finish = (g: Game) => {
      const n = score(g)
      const isBest = n > 0 && n > best.current
      best.current = Math.max(best.current, n)
      if (n > 0) addScore('pagoda', n, playerName())
      overAt.current = performance.now()
      setTallest(best.current)
      setResult({ floors: n, isBest })
      go('over')
    }
    const frame = (now: number) => {
      const g = game
      if (!g || phaseRef.current !== 'playing') return
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const pressed = drops.current
      drops.current = false
      const events = step(g, dt, pressed)
      for (const e of events) { const notes = NOTES[e]; if (notes && soundRef.current) playNotes(notes) }
      if (events.length) setFloors(score(g))
      draw()
      if (events.includes('over')) { finish(g); return }
      raf = requestAnimationFrame(frame)
    }
    const resume = () => {
      go('playing')
      drops.current = false
      cancelAnimationFrame(raf)
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const start = () => {
      const { width, height } = game ?? worldSize(cv.clientWidth || 1, cv.clientHeight || 1)
      game = createGame(width, height)
      setFloors(0)
      resume()
    }
    const pause = () => {
      if (phaseRef.current !== 'playing') return
      cancelAnimationFrame(raf)
      drops.current = false
      go('paused')
    }
    api.current = { start, resume, pause }

    const onKey = (e: KeyboardEvent) => {
      if (typing(e)) return
      const k = e.key
      if (k === 'Escape' || k === 'p' || k === 'P') {
        // While building, Esc pauses instead of closing the game.
        if (phaseRef.current === 'playing') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pause() }
        return
      }
      if (k !== ' ' && k !== 'Enter' && k !== 'ArrowDown') return
      // Space or Enter on a focused button presses that button instead.
      if (k !== 'ArrowDown' && (e.target as HTMLElement | null)?.closest?.('button, a, summary, [role="button"]')) return
      e.preventDefault()
      if (!e.repeat && phaseRef.current === 'playing') drops.current = true
    }
    const onBlur = () => pause()
    const onHide = () => { if (document.hidden) pause() }
    window.addEventListener('keydown', onKey, { capture: true })
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('keydown', onKey, { capture: true })
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onHide)
      // Leaving mid-game (or a development remount) pauses, so nothing keeps running unseen.
      if (phaseRef.current === 'playing') { phaseRef.current = 'paused'; setPhase('paused') }
    }
  }, [])

  // Put the focus on the pop-up's button. After a game, wait half a second so a late press does not start the next one.
  useEffect(() => {
    if (phase === 'playing') return
    const id = setTimeout(() => mainBtn.current?.focus({ preventScroll: true }), phase === 'over' ? 500 : 0)
    return () => clearTimeout(id)
  }, [phase])

  const pressMain = () => {
    if (phase === 'over' && performance.now() - overAt.current < 500) return
    if (phase === 'paused') api.current.resume()
    else api.current.start()
  }
  const toggleSound = () => {
    setPrefs({ sound: !sound })
    if (!sound) getAudio() // browsers allow sound only after a press, so wake it up now
  }
  const toGuide = (e: React.MouseEvent) => { e.preventDefault(); guide.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const [heading, label] = phase === 'playing' ? ['', ''] : POP[phase]

  return (
    <div className="mx-auto w-full max-w-[75rem]" style={{ fontFamily: FONT }}>
      <p className="mb-4 text-[1.02rem]">Stack floor on floor and build the tallest pagoda in the valley.</p>

      <div className="relative h-[max(22rem,min(34rem,72svh))] overflow-hidden rounded-[16px] bg-[#4b3560]">
        <canvas ref={canvas} className="pagoda-canvas block h-full w-full"
          role="img" aria-label={touch ? 'Pagoda. Tap to drop the floor.' : 'Pagoda. Press Space, Enter or the down arrow, or click, to drop the floor. Esc or P pauses.'}
          onPointerDown={(e) => { if (e.button !== 0) return; e.preventDefault(); if (phaseRef.current === 'playing') drops.current = true }}
          onContextMenu={(e) => e.preventDefault()} />
        <p className="pointer-events-none absolute top-3 left-4 text-[36px] leading-none text-white select-none" style={{ ...HEADING, textShadow: '0 2px 12px rgba(18,12,32,0.55)' }}
          aria-label={`${floors} ${floors === 1 ? 'floor' : 'floors'}`}>{floors}</p>

        {phase !== 'playing' && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-[#120c20]/55 p-4">
            <div role="dialog" aria-labelledby="pagoda-pop" className="w-full max-w-[28rem] rounded-[16px] bg-[#fdf7f0] px-6 py-7 text-center text-[#2e2038] shadow-[0_24px_60px_-20px_rgba(18,12,32,0.6)]">
              <h3 id="pagoda-pop" className="text-[1.9rem] leading-tight !text-[#2e2038]" style={HEADING}>{heading}</h3>
              {phase === 'over' && (
                <p className="mt-2 text-[1.05rem] text-[#665371]" aria-live="polite">
                  <b className="text-[1.25rem] font-normal text-[#2e2038]" style={HEADING}>{result.floors}</b> {result.floors === 1 ? 'floor' : 'floors'}{result.isBest ? ', a new best.' : '.'}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                <button ref={mainBtn} type="button" className="pagoda-main" onClick={pressMain}>{label}</button>
                {phase !== 'over' && <a href="#pagoda-guide" className="font-semibold text-[#b9522f] underline underline-offset-4" onClick={toGuide}>How to play</a>}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p>Tallest tower: <b className="text-[1.2rem] font-normal text-ink" style={HEADING}>{tallest}</b></p>
        <div className="flex gap-2">
          <button type="button" className="btn pagoda-btn" disabled={phase !== 'playing'} onClick={() => api.current.pause()}>Pause</button>
          <button type="button" className="btn pagoda-btn" aria-pressed={sound} onClick={toggleSound}>Sound: {sound ? 'on' : 'off'}</button>
        </div>
      </div>

      <section id="pagoda-guide" ref={guide} aria-labelledby="pagoda-guide-h" className="mt-6 scroll-mt-4 border-t border-line pt-5">
        <h3 id="pagoda-guide-h" className="text-[1.5rem] text-ink" style={HEADING}>How to play</h3>
        <p className="mt-1">Drop each floor right on top of the one below.</p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {touch ? (
            <div><h4 className="font-semibold text-ink">Controls on touch screens</h4>
              <ul className="mt-2 grid gap-2"><li><Key>Tap</Key> Drop the floor</li></ul>
            </div>
          ) : (
            <div><h4 className="font-semibold text-ink">Controls</h4>
              <ul className="mt-2 grid gap-2">
                <li><Key>Space</Key> / <Key>Click</Key> Drop the floor</li>
                <li><Key>Esc</Key> Pause</li>
              </ul>
            </div>
          )}
          <div><h4 className="font-semibold text-ink">How a floor lands</h4>
            <ul className="mt-2 grid gap-1.5">
              <li><b className="text-ink">Right on top</b>: Perfect, and nothing breaks off</li>
              <li><b className="text-ink">Three perfect in a row</b>: Your floors start to grow back</li>
              <li><b className="text-ink">Over the edge</b>: That part breaks off, so the next floor is narrower</li>
              <li><b className="text-ink">Next to the tower</b>: The game is over</li>
            </ul>
          </div>
          <div><h4 className="font-semibold text-ink">Good to know</h4>
            <ul className="mt-2 grid gap-1.5">
              <li><b className="text-ink">Points</b>: One for every floor</li>
              <li><b className="text-ink">Sides</b>: Each floor comes from the other side than the last</li>
              <li><b className="text-ink">Speed</b>: Floors move a little faster as the tower grows</li>
            </ul>
          </div>
        </div>
        <p className="mt-5 text-[0.9rem]">Your best result is saved in this browser only.</p>
      </section>
    </div>
  )
}
