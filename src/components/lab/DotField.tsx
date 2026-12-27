import { useEffect, useRef } from 'react'
import { usePrefs, useReduced } from '../../lib/preferences'

/** Dots bend away from the pointer; a press sends out a ripple. */
export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { theme } = usePrefs()
  const reduced = useReduced()
  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')
    if (!g) return
    const css = getComputedStyle(document.documentElement)
    const [dim, lit] = [css.getPropertyValue('--body'), css.getPropertyValue('--accent')]
    let w = 0, h = 0, frame = 0, visible = false
    const target = { x: -999, y: -999 }, p = { x: -999, y: -999 }
    let ripples: { x: number; y: number; at: number }[] = []

    const draw = (now: number) => {
      g.clearRect(0, 0, w, h)
      const gap = 18
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
        const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1
        let push = Math.max(0, 1 - d / 95), ox = (dx / d) * push * 15, oy = (dy / d) * push * 15
        for (const r of ripples) {
          const rx = x - r.x, ry = y - r.y, rd = Math.hypot(rx, ry) || 1
          const ring = Math.exp(-(((rd - (now - r.at) * 0.32) / 22) ** 2)) * Math.max(0, 1 - (now - r.at) / 1300)
          ox += (rx / rd) * ring * 11; oy += (ry / rd) * ring * 11; push = Math.max(push, ring)
        }
        g.globalAlpha = 0.35 + push * 0.65
        g.fillStyle = push > 0.08 ? lit : dim
        g.beginPath(); g.arc(x + ox, y + oy, 1.4 + push * 2.1, 0, 7); g.fill()
      }
    }
    const loop = (now: number) => {
      p.x += (target.x - p.x) * 0.16; p.y += (target.y - p.y) * 0.16
      ripples = ripples.filter((r) => now - r.at < 1300)
      draw(now)
      const moving = ripples.length > 0 || Math.hypot(target.x - p.x, target.y - p.y) > 0.3
      frame = moving && visible ? requestAnimationFrame(loop) : 0
    }
    const kick = () => { if (!reduced && !frame && visible) frame = requestAnimationFrame(loop) }
    const at = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }
    const move = (e: PointerEvent) => {
      Object.assign(target, at(e))
      if (p.x < -500 || reduced) Object.assign(p, target)
      if (reduced) draw(0)
      else kick()
    }
    const down = (e: PointerEvent) => { if (!reduced) { ripples.push({ ...at(e), at: performance.now() }); kick() } }
    const size = () => {
      const dpr = Math.min(devicePixelRatio, 2)
      w = canvas.clientWidth; h = canvas.clientHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(performance.now())
    }
    const ro = new ResizeObserver(size); ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick() }); io.observe(canvas)
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerdown', down)
    return () => { cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', down) }
  }, [theme, reduced])
  return (
    <>
      <canvas ref={ref} className="block h-[190px] w-full" aria-label="Field of dots that bends away from the pointer" role="img" />
      <div className="border-t border-line p-6"><h3 className="text-[1.15rem] font-semibold">Dot field</h3><p className="mt-1">Move across it, then press.</p></div>
    </>
  )
}
