import { useEffect, useRef, useState } from 'react'
import { finalScore, H, newDash, SHIP_R, SHIP_Y, step, W, type Dash } from '../../lib/dash'
import { useReduced } from '../../lib/preferences'
import { play } from '../../lib/sound'
import { EndScreen, Intro, Stat, useScores, typing, buzz, GameButtons, newPad, TouchControls, useTouch } from './Shell'

type Hud = { score: number; lives: number; orbs: number; speed: number }

function cssColor(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function draw(ctx: CanvasRenderingContext2D, s: Dash, colors: { edge: string; accent: string; page: string }, reduced: boolean) {
  const { edge, accent } = colors
  ctx.clearRect(0, 0, W, H)
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#05050d'); bg.addColorStop(1, '#0d0a24')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  // A grid that streams past, faster as the game speeds up.
  const off = (s.time * s.speed * 0.5) % 40
  ctx.strokeStyle = 'rgba(139,92,246,0.18)'; ctx.lineWidth = 1
  ctx.beginPath()
  for (let y = -40 + off; y < H; y += 40) { ctx.moveTo(0, y); ctx.lineTo(W, y) }
  for (let x = 0; x <= W; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, H) }
  ctx.stroke()

  const shake = reduced ? 0 : s.shake * 14
  ctx.save()
  if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
  for (const t of s.things) {
    ctx.save(); ctx.translate(t.x, t.y)
    if (t.kind === 'orb') {
      ctx.shadowColor = accent; ctx.shadowBlur = 18; ctx.fillStyle = accent
      ctx.beginPath(); ctx.arc(0, 0, t.r * (0.9 + Math.sin(t.spin * 2) * 0.1), 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(-t.r * 0.25, -t.r * 0.25, t.r * 0.25, 0, Math.PI * 2); ctx.fill()
    } else {
      ctx.rotate(t.spin * 0.5)
      ctx.shadowColor = '#ff3d8b'; ctx.shadowBlur = 20; ctx.strokeStyle = '#ff3d8b'; ctx.lineWidth = 3
      ctx.fillStyle = 'rgba(255,61,139,0.16)'
      ctx.beginPath(); ctx.rect(-t.r, -t.r, t.r * 2, t.r * 2); ctx.fill(); ctx.stroke()
    }
    ctx.restore()
  }
  // The ship blinks while it cannot be hurt.
  if (!(s.hurt > 0 && Math.floor(s.hurt * 12) % 2 === 0)) {
    ctx.save(); ctx.translate(s.x, SHIP_Y)
    ctx.shadowColor = edge; ctx.shadowBlur = 24
    ctx.fillStyle = '#e9e5ff'; ctx.strokeStyle = accent; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(0, -SHIP_R - 8); ctx.lineTo(SHIP_R, SHIP_R); ctx.lineTo(0, SHIP_R - 5); ctx.lineTo(-SHIP_R, SHIP_R); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.beginPath(); ctx.moveTo(-5, SHIP_R); ctx.lineTo(0, SHIP_R + 10 + Math.random() * 8); ctx.lineTo(5, SHIP_R); ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function Round({ onDone }: { onDone: (s: Dash) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReduced()
  const [hud, setHud] = useState<Hud>({ score: 0, lives: 3, orbs: 0, speed: 210 })
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const g = useRef({ state: newDash(), left: false, right: false })
  const pad = useRef(newPad())
  const touch = useTouch()
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = W * dpr; el.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const colors = { edge: cssColor('--edge', '#8b5cf6'), accent: cssColor('--accent', '#22d3ee'), page: cssColor('--page', '#07070d') }
    let raf = 0, last = performance.now(), sinceHud = 0, finished = false

    const frame = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (!pausedRef.current && !finished) {
        const { state, events } = step(g.current.state, dt, Math.random, { left: g.current.left || pad.current.x < -0.25, right: g.current.right || pad.current.x > 0.25 })
        g.current.state = state
        if (events.orb) play('coin')
        if (events.hit) { play('miss'); buzz(70) }
        sinceHud += dt
        if (sinceHud > 0.1 || events.hit || events.orb) { sinceHud = 0; setHud({ score: Math.round(state.score), lives: state.lives, orbs: state.orbs, speed: state.speed }) }
        if (events.over) { finished = true; play('lose'); setTimeout(() => onDone(state), 900) }
      }
      draw(ctx, g.current.state, colors, reduced)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (typing(e)) return
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') { g.current.left = down; e.preventDefault() }
      else if (k === 'arrowright' || k === 'd') { g.current.right = down; e.preventDefault() }
      else if (down && k === 'p' && !e.repeat) setPaused((p) => !p)
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) setPaused(true) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The mouse or a finger sets where the ship wants to be.
  const aim = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    g.current.state = { ...g.current.state, goal: Math.max(SHIP_R, Math.min(W - SHIP_R, ((e.clientX - box.left) / box.width) * W)) }
  }
  return (
    <div className="mx-auto flex h-full w-full max-w-[460px] flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Stat label="Score" value={hud.score} tone="accent" />
        <Stat label="Orbs" value={hud.orbs} />
        <Stat label="Speed" value={`${Math.round((hud.speed / 210) * 100)}%`} />
        <Stat label="Lives" value={<span aria-label={`${hud.lives} lives`}>{'♥'.repeat(Math.max(0, hud.lives)) || '–'}</span>} />
        <GameButtons paused={paused} onPause={() => setPaused((p) => !p)} />
      </div>
      <div className="relative mx-auto min-h-0 w-full flex-1">
        <canvas ref={canvas} className="dash-canvas mx-auto block h-full max-h-full w-auto max-w-full touch-none rounded-2xl border border-line" style={{ aspectRatio: `${W} / ${H}` }}
          onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) aim(e) }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aim(e) }} aria-label="Neon Dash play field. Move with the arrow keys, A and D, the mouse, or by dragging." role="img" />
        {touch && <TouchControls pad={pad} axes="x" />}
        {paused && <div className="absolute inset-0 z-20 grid place-items-center rounded-2xl bg-black/60"><button type="button" className="btn btn-fill btn-glow" onClick={() => setPaused(false)} autoFocus>Resume</button></div>}
      </div>
      <p className="text-center text-[0.85rem]">Arrow keys / A D, mouse or drag to steer · P to pause · collect cyan orbs, dodge pink blocks</p>
    </div>
  )
}

export function NeonDash() {
  const { board, best, submit } = useScores('dash')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; orbs: number; time: number; isBest: boolean } | null>(null)

  if (result) return <EndScreen title="Game over" score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Orbs', result.orbs], ['Survived', `${Math.round(result.time)}s`]]} />
  if (playing) return <Round key={run} onDone={(s) => { setPlaying(false); const score = finalScore(s); setResult({ score, orbs: s.orbs, time: s.time, isBest: submit(score) }) }} />
  return (
    <Intro title="Neon Dash" lines={['Steer your ship with the arrow keys, A and D, the mouse or your finger.', 'Collect cyan orbs for 50 points. Pink blocks cost a life. You have three.', 'The longer you last, the faster it gets.']}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Launch</button></div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
