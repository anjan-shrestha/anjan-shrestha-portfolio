import { useEffect, useRef, useState } from 'react'
import { useReduced } from '../../lib/preferences'
import { play } from '../../lib/sound'
import { finalScore, H, isBossLevel, MAX_LEVEL, newStrike, PLAYER_R, step, W, Y_MAX, Y_MIN, type Enemy, type Strike } from '../../lib/strike'
import { EndScreen, Intro, Stat, useScores, typing, buzz, GameButtons, newPad, takeSpecial, TouchControls, useAutoFire, useTouch } from './Shell'

const css = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
type Hud = { score: number; lives: number; level: number; killed: number; quota: number; power: boolean; bombs: number }
const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % W, y: (i * 61) % H, z: 0.3 + ((i * 7) % 10) / 10 }))

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
  ctx.save(); ctx.translate(e.x, e.y)
  ctx.lineWidth = 2.5
  if (e.kind === 'rock') {
    ctx.rotate(e.t * 0.8); ctx.strokeStyle = '#fb923c'; ctx.shadowColor = '#fb923c'; ctx.shadowBlur = 14; ctx.fillStyle = 'rgba(251,146,60,0.16)'
    ctx.beginPath()
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, rr = e.r * (i % 2 ? 0.82 : 1.05); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) }
    ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (e.kind === 'drone') {
    ctx.strokeStyle = '#ff3d8b'; ctx.shadowColor = '#ff3d8b'; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(255,61,139,0.2)'
    ctx.beginPath(); ctx.moveTo(0, e.r); ctx.lineTo(e.r, -e.r * 0.6); ctx.lineTo(0, -e.r * 0.2); ctx.lineTo(-e.r, -e.r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (e.kind === 'heavy') {
    ctx.strokeStyle = '#facc15'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(250,204,21,0.16)'
    ctx.beginPath(); ctx.rect(-e.r, -e.r * 0.7, e.r * 2, e.r * 1.4); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-e.r * 0.5, e.r * 0.7); ctx.lineTo(0, e.r * 1.2); ctx.lineTo(e.r * 0.5, e.r * 0.7); ctx.stroke()
  } else {
    ctx.strokeStyle = '#8b5cf6'; ctx.shadowColor = '#8b5cf6'; ctx.shadowBlur = 26; ctx.fillStyle = 'rgba(139,92,246,0.22)'
    ctx.beginPath(); ctx.moveTo(0, e.r); ctx.lineTo(e.r * 1.1, -e.r * 0.2); ctx.lineTo(e.r * 0.6, -e.r * 0.8); ctx.lineTo(-e.r * 0.6, -e.r * 0.8); ctx.lineTo(-e.r * 1.1, -e.r * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ff3d8b'; ctx.shadowColor = '#ff3d8b'; ctx.beginPath(); ctx.arc(0, -e.r * 0.1, 9, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
  if (e.max > 1) {
    const w = Math.max(24, e.r * 1.6)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w, 4)
    ctx.fillStyle = e.kind === 'boss' ? '#ff3d8b' : '#22d3ee'; ctx.fillRect(e.x - w / 2, e.y - e.r - 12, (w * Math.max(0, e.hp)) / e.max, 4)
  }
}

function draw(ctx: CanvasRenderingContext2D, s: Strike, c: { edge: string; accent: string }, reduced: boolean) {
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#04040c'); bg.addColorStop(1, '#10092b')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#fff'
  for (const st of stars) { ctx.globalAlpha = 0.25 + st.z * 0.5; ctx.fillRect(st.x, (st.y + s.time * 60 * st.z) % H, st.z * 2, st.z * 2) }
  ctx.globalAlpha = 1
  ctx.save()
  const shake = reduced ? 0 : s.shake * 14
  if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
  for (const p of s.pickups) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.shadowBlur = 16
    ctx.shadowColor = ctx.fillStyle = p.kind === 'heart' ? '#ff3d8b' : '#34d399'
    ctx.font = '700 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1
    ctx.fillText(p.kind === 'heart' ? '♥' : '≡', 0, 1); ctx.restore()
  }
  for (const e of s.enemies) drawEnemy(ctx, e)
  ctx.shadowBlur = 10
  ctx.shadowColor = c.accent; ctx.fillStyle = c.accent
  for (const b of s.bullets) ctx.fillRect(b.x - 1.5, b.y - 8, 3, 14)
  ctx.shadowColor = '#ff3d8b'; ctx.fillStyle = '#ff7aae'
  for (const b of s.shots) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill() }
  if (!(s.hurt > 0 && Math.floor(s.hurt * 12) % 2 === 0)) {
    ctx.save(); ctx.translate(s.x, s.y)
    ctx.shadowColor = c.edge; ctx.shadowBlur = 22; ctx.fillStyle = '#e9e5ff'; ctx.strokeStyle = c.accent; ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, -PLAYER_R - 12); ctx.lineTo(4, -4); ctx.lineTo(PLAYER_R + 8, 8); ctx.lineTo(PLAYER_R + 8, 13); ctx.lineTo(4, 8); ctx.lineTo(3, PLAYER_R); ctx.lineTo(7, PLAYER_R + 3); ctx.lineTo(-7, PLAYER_R + 3); ctx.lineTo(-3, PLAYER_R)
    ctx.lineTo(-4, 8); ctx.lineTo(-PLAYER_R - 8, 13); ctx.lineTo(-PLAYER_R - 8, 8); ctx.lineTo(-4, -4); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = c.accent; ctx.beginPath(); ctx.ellipse(0, -4, 2.6, 6, 0, 0, Math.PI * 2); ctx.fill()
    ctx.shadowColor = '#fb923c'; ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(-3, PLAYER_R + 3); ctx.lineTo(0, PLAYER_R + 11 + Math.random() * 8); ctx.lineTo(3, PLAYER_R + 3); ctx.fill()
    ctx.restore()
  }
  ctx.restore()
  // The bomb lights up the whole sky for a moment.
  if (s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, s.flash * 1.4)})`; ctx.fillRect(0, 0, W, H) }
  if (s.phase === 'clear' || s.phase === 'won') {
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = c.accent; ctx.shadowBlur = 24
    ctx.font = '700 30px system-ui'; ctx.fillText(`Level ${s.level} cleared`, W / 2, H / 2 - 10)
    ctx.font = '500 16px system-ui'; ctx.fillStyle = c.accent; ctx.fillText(s.level >= MAX_LEVEL ? 'Mission complete' : `Next: level ${s.level + 1}${isBossLevel(s.level + 1) ? ' · BOSS' : ''}`, W / 2, H / 2 + 22)
    ctx.restore()
  } else if (s.time < 1.8 && s.score === 0) {
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = c.accent; ctx.shadowBlur = 20; ctx.font = '700 26px system-ui'
    ctx.fillText(isBossLevel(s.level) ? `Level ${s.level} · BOSS` : `Level ${s.level}`, W / 2, H / 2); ctx.restore()
  }
}

function Round({ onDone }: { onDone: (s: Strike) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReduced()
  const [hud, setHud] = useState<Hud>({ score: 0, lives: 3, level: 1, killed: 0, quota: newStrike().quota, power: false, bombs: 2 })
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const g = useRef({ state: newStrike(), keys: { left: false, right: false, up: false, down: false }, fire: false, bomb: false })
  const pad = useRef(newPad())
  const { auto, autoRef, setAuto } = useAutoFire()
  const touch = useTouch()
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = W * dpr; el.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const colors = { edge: css('--edge', '#8b5cf6'), accent: css('--accent', '#22d3ee') }
    let raf = 0, last = performance.now(), since = 0, finished = false
    const frame = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (!pausedRef.current && !finished) {
        const k = g.current.keys, pd = pad.current
        const input = { left: k.left || pd.x < -0.3, right: k.right || pd.x > 0.3, up: k.up || pd.y < -0.3, down: k.down || pd.y > 0.3, fire: autoRef.current || g.current.fire || pd.fire, bomb: takeSpecial(pd) || g.current.bomb }
        g.current.bomb = false
        const { state, events } = step(g.current.state, dt, Math.random, input)
        if (events.bomb) { play('ultra'); buzz(140) }
        g.current.state = state
        if (events.kill) play('hit')
        if (events.hit) { play('miss'); buzz(70) }
        if (events.pick) play('coin')
        if (events.clear) play(events.boss ? 'ultra' : 'success')
        since += dt
        if (since > 0.1 || events.kill || events.hit || events.clear) {
          since = 0
          setHud({ score: Math.round(state.score), lives: state.lives, level: state.level, killed: state.killed, quota: state.quota, power: state.power > 0, bombs: state.bombs })
        }
        if (state.phase === 'over' || state.phase === 'won') { finished = true; play(state.phase === 'won' ? 'success' : 'lose'); buzz(state.phase === 'won' ? [60, 40, 60] : [120, 60, 220]); setTimeout(() => onDone(state), 900) }
      }
      draw(ctx, g.current.state, colors, reduced)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.key === ' ') { g.current.fire = down; e.preventDefault(); return }
      if (down && !e.repeat && e.key.toLowerCase() === 'b') { g.current.bomb = true; e.preventDefault(); return }
      const k = e.key.toLowerCase(), keys = g.current.keys
      const map: Record<string, keyof typeof keys> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }
      if (map[k]) { keys[map[k]] = down; e.preventDefault() } else if (down && k === 'p' && !e.repeat) setPaused((p) => !p)
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) setPaused(true) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The plane follows the pointer. On a touch screen it flies a little above the finger so the plane stays visible.
  const aim = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    const lift = e.pointerType === 'touch' ? 60 : 0
    g.current.state = { ...g.current.state, goalX: Math.max(PLAYER_R, Math.min(W - PLAYER_R, ((e.clientX - box.left) / box.width) * W)), goalY: Math.max(Y_MIN, Math.min(Y_MAX, ((e.clientY - box.top - lift) / box.height) * H)) }
  }
  return (
    <div className="mx-auto flex h-full w-full max-w-[460px] flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Stat label="Score" value={hud.score} tone="accent" />
        <Stat label="Level" value={`${hud.level}/${MAX_LEVEL}`} />
        <Stat label="Lives" value={<span aria-label={`${hud.lives} lives`}>{'♥'.repeat(Math.max(0, hud.lives)) || '–'}</span>} />
        <Stat label="Bombs" value={hud.bombs} />
      </div>
      <div className="flex justify-end"><GameButtons paused={paused} onPause={() => setPaused((p) => !p)} autoFire={{ on: auto, set: setAuto }} /></div>
      <div className="h-2 overflow-hidden rounded-full bg-raise" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={hud.quota} aria-valuenow={Math.min(hud.killed, hud.quota)}>
        <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--edge),var(--accent))] transition-[width] duration-200" style={{ width: `${Math.min(100, (hud.killed / hud.quota) * 100)}%` }} />
      </div>
      <div className="relative mx-auto min-h-0 w-full flex-1">
        <canvas ref={canvas} className="dash-canvas mx-auto block h-full max-h-full w-auto max-w-full touch-none rounded-2xl border border-line" style={{ aspectRatio: `${W} / ${H}` }}
          onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) aim(e) }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aim(e); if (e.pointerType === 'mouse') g.current.fire = true }} onPointerUp={(e) => { if (e.pointerType === 'mouse') g.current.fire = false }}
          role="img" aria-label="Sky Strike play field. Fly with the arrow keys, WASD, the mouse or by dragging. Hold Space or the mouse button to fire, B for a bomb." />
        {touch && <TouchControls pad={pad} fire special={{ label: `BOMB ${hud.bombs}`, ready: hud.bombs > 0 }} />}
        {hud.power && <span className="absolute top-2 right-2 rounded-full border border-line bg-black/60 px-2.5 py-0.5 text-[0.75rem] text-accent">Triple shot</span>}
        {paused && <div className="absolute inset-0 z-20 grid place-items-center rounded-2xl bg-black/60"><button type="button" className="btn btn-fill btn-glow" onClick={() => setPaused(false)} autoFocus>Resume</button></div>}
      </div>
      <p className="text-center text-[0.85rem]">Arrows / WASD, mouse or drag to fly · Space or hold the mouse to fire · B bomb · P pause · green ≡ triple shot, pink ♥ extra life</p>
    </div>
  )
}

export function SkyStrike() {
  const { board, best, submit } = useScores('strike')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; level: number; kills: number; won: boolean; isBest: boolean } | null>(null)

  if (result) return <EndScreen title={result.won ? 'Mission complete' : `Shot down on level ${result.level}`} score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Level reached', `${result.level}/${MAX_LEVEL}`], ['Enemies down', result.kills], ['Result', result.won ? 'Victory' : 'Defeat']]} />
  if (playing) return <Round key={run} onDone={(s) => { setPlaying(false); const score = finalScore(s); setResult({ score, level: s.level, kills: s.total, won: s.phase === 'won', isBest: submit(score) }) }} />
  return (
    <Intro title="Sky Strike" lines={[`Fly a fighter through ${MAX_LEVEL} levels. Fire with Space, the mouse or the FIRE button, or turn on Auto-fire.`, 'Shoot enough enemies to clear a level. Every third level ends with a boss.', 'B (or BOMB on a phone) clears the screen: two bombs, plus one for each boss.', 'Collect green triple-shot and pink hearts. You have three lives.']}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Take off</button></div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
