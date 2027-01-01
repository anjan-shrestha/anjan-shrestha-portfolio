import { useEffect, useState } from 'react'

const scenes = ['top', 'about', 'work', 'experience', 'skills', 'contact'] as const
type Scene = (typeof scenes)[number]

/** Which section fills the middle of the screen, so the backdrop can take on its colours. */
function useScene(): Scene {
  const [scene, setScene] = useState<Scene>('top')
  useEffect(() => {
    const seen = new Map<string, boolean>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.id, e.isIntersecting)
      const now = scenes.filter((s) => seen.get(s)).at(-1)
      if (now) setScene(now)
    }, { rootMargin: '-40% 0px -55% 0px' })
    scenes.forEach((s) => { const el = document.getElementById(s); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [])
  return scene
}

/**
 * A flowing pastel mesh gradient behind the whole page, like liquid silk. Four soft colour fields drift and breathe,
 * a slow sheen turns across them, and a light paper grain sits on top. As the visitor scrolls, the colours blend
 * into the palette of the section in view. The fields are plain gradients moved by transform, so it is cheap to draw;
 * with reduced motion it holds still but still changes colour from section to section.
 */
export function Backdrop() {
  const scene = useScene()
  return (
    <div className="v2-backdrop" data-scene={scene} aria-hidden>
      <i className="v2-field v2-f1" />
      <i className="v2-field v2-f2" />
      <i className="v2-field v2-f3" />
      <i className="v2-field v2-f4" />
      <i className="v2-sheen" />
      <i className="v2-grain" />
    </div>
  )
}
