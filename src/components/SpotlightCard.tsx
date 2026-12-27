import type { ComponentProps, PointerEvent } from 'react'

function follow(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const box = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - box.left}px`)
  el.style.setProperty('--my', `${e.clientY - box.top}px`)
}
export const SpotlightCard = ({ className = '', ...rest }: ComponentProps<'article'>) => (
  <article {...rest} onPointerMove={follow} className={`card spot ${className}`} />
)
