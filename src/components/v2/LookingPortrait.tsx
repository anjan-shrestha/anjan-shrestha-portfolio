import { useEffect, useRef, useState } from 'react'
import { site } from '../../content'
import { mood } from '../../lib/avatarMood'
import { useReduced } from '../../lib/preferences'

type Look = 'front' | 'left' | 'right' | 'up' | 'down'
const turns: Exclude<Look, 'front'>[] = ['left', 'right', 'up', 'down']
const src = (l: Look) => `/images/look/${l}.webp`
type Gaze = { x: number; y: number }

/** Which way to look, given where the pointer is compared with the face. Near the face, straight ahead. */
export function lookAt(dx: number, dy: number, near: number): Look {
  if (Math.hypot(dx, dy) < near) return 'front'
  return Math.abs(dx) >= Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'
}

const clamp = (v: number, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, v))
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

/**
 * How strongly each turned photo shows for a gaze direction (x and y from -1 to 1).
 * Only the stronger axis shows, so two turned faces never overlap; near the centre the straight photo shows alone,
 * and the fade is short, so the face is almost never caught between two poses.
 */
export function weights(g: Gaze): Record<Exclude<Look, 'front'>, number> {
  const m = Math.hypot(g.x, g.y)
  const k = smooth(0.32, 0.62, m)
  const across = Math.abs(g.x) >= Math.abs(g.y) * 0.8
  return {
    left: across && g.x < 0 ? k : 0, right: across && g.x > 0 ? k : 0,
    up: !across && g.y < 0 ? k : 0, down: !across && g.y > 0 ? k : 0,
  }
}

/**
 * The portrait that pays attention. Five photos of the same pose (straight, left, right, up and down) are stacked,
 * and a small attention loop decides where he looks:
 * - at whatever the visitor is about to use: a hovered or keyboard-focused button or link, otherwise the pointer;
 * - up while the chat assistant is thinking, and straight back while it answers;
 * - back at the visitor when the pointer rests or leaves the window, with the odd glance around;
 * - on touch screens, slow glances of his own.
 * The gaze eases toward its target, the photos fade by how far it has turned, and the frame tilts a little with it
 * for the angles in between. With reduced motion he simply looks straight ahead.
 */
export function LookingPortrait() {
  const box = useRef<HTMLDivElement>(null)
  const layers = useRef<Partial<Record<Look, HTMLImageElement | null>>>({})
  const reduced = useReduced()
  const [all, setAll] = useState(false)
  const current = mood.use()
  const moodRef = useRef(current)
  useEffect(() => { moodRef.current = current }, [current])

  useEffect(() => {
    if (reduced) return
    const el = box.current
    if (!el) return
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
    const gaze: Gaze = { x: 0, y: 0 }
    let target: Gaze = { x: 0, y: 0 }
    let pointer: { x: number; y: number } | null = null
    let focus: Element | null = null
    let lastMove = performance.now()
    let glanceAt = 0, glance: Gaze | null = null
    let frame = 0, running = false

    // Where a screen point sits relative to the face, as a direction from -1 to 1 on each axis.
    const toward = (px: number, py: number): Gaze => {
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.3
      return { x: clamp((px - cx) / (r.width * 1.1)), y: clamp((py - cy) / (r.height * 0.9)) }
    }
    const centre = (e: Element) => { const r = e.getBoundingClientRect(); return toward(r.left + r.width / 2, r.top + r.height / 2) }

    const decide = (now: number): Gaze => {
      if (moodRef.current === 'think') return { x: -0.15, y: -1 }
      if (moodRef.current === 'talk') return { x: 0, y: 0 }
      if (focus && focus.isConnected) return centre(focus)
      const resting = !pointer || now - lastMove > 3500
      if (!resting && pointer) return toward(pointer.x, pointer.y)
      // Resting: look at the visitor, and now and then glance somewhere for a moment.
      if (now > glanceAt) {
        glance = glance ? null : [{ x: -0.9, y: 0 }, { x: 0.9, y: 0.1 }, { x: 0, y: -0.9 }, { x: 0.2, y: 0.85 }][Math.floor(Math.random() * 4)]
        glanceAt = now + (glance ? 1100 : 2600 + Math.random() * 2400)
      }
      return glance ?? { x: 0, y: 0 }
    }

    const draw = () => {
      const w = weights(gaze)
      for (const t of turns) { const img = layers.current[t]; if (img) img.style.opacity = String(w[t]) }
      el.style.setProperty('--gx', gaze.x.toFixed(3)); el.style.setProperty('--gy', gaze.y.toFixed(3))
    }
    const tick = (now: number) => {
      target = decide(now)
      // Ease toward the target; a little quicker when the pointer is moving, so it feels attentive.
      const k = now - lastMove < 300 ? 0.16 : 0.08
      gaze.x += (target.x - gaze.x) * k; gaze.y += (target.y - gaze.y) * k
      draw()
      frame = requestAnimationFrame(tick)
    }
    const start = () => { if (!running) { running = true; setAll(true); frame = requestAnimationFrame(tick) } }
    const stop = () => { running = false; cancelAnimationFrame(frame) }

    // Only run the loop while the portrait is on screen.
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0 })
    io.observe(el)

    const interactive = 'a[href], button, input, select, textarea, summary, [role="button"]'
    const move = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; lastMove = performance.now() }
    const over = (e: PointerEvent) => { const t = (e.target as Element).closest?.(interactive); focus = t && !el.contains(t) ? t : null }
    const leave = (e: MouseEvent) => { if (!e.relatedTarget) { pointer = null; focus = null } }
    const focusIn = (e: FocusEvent) => { const t = (e.target as Element).closest?.(interactive); if (t && t.matches(':focus-visible')) focus = t }
    const focusOut = () => { focus = null }
    if (fine) {
      window.addEventListener('pointermove', move, { passive: true })
      document.addEventListener('pointerover', over)
      document.addEventListener('mouseout', leave)
    }
    document.addEventListener('focusin', focusIn)
    document.addEventListener('focusout', focusOut)
    return () => {
      stop(); io.disconnect()
      window.removeEventListener('pointermove', move); document.removeEventListener('pointerover', over); document.removeEventListener('mouseout', leave)
      document.removeEventListener('focusin', focusIn); document.removeEventListener('focusout', focusOut)
    }
  }, [reduced])

  return (
    <div className="v2-portrait-stage mx-auto w-full max-w-[460px]">
      <div ref={box} className="v2-portrait relative aspect-square w-full overflow-hidden rounded-[2rem]">
        <img src={src('front')} width={840} height={840} alt={`Portrait of ${site.name}`} fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        {all && turns.map((t) => (
          <img key={t} ref={(n) => { layers.current[t] = n }} src={src(t)} width={840} height={840} alt="" aria-hidden decoding="async"
            className="v2-turn absolute inset-0 h-full w-full object-cover" />
        ))}
        <span className="v2-portrait-sheen" aria-hidden />
      </div>
    </div>
  )
}
