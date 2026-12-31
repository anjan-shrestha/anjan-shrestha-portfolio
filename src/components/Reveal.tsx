import type { CSSProperties, ReactNode } from 'react'

export type RevealFrom = 'up' | 'left' | 'right' | 'grow'

/**
 * Slides and fades its content in as it scrolls into view.
 * It is plain CSS (a scroll-driven animation, see `[data-rv]` in index.css), so it costs no JavaScript, never waits
 * for scripts to load, and content already on screen when the page opens is shown at once. Browsers without
 * scroll-driven animations, visitors who reduce motion, and the editor's "Sections slide and fade in" switch all
 * get the content without the effect.
 */
export function Reveal({ children, side = 'up', delay = 0, className }: { children: ReactNode; side?: RevealFrom; delay?: number; className?: string }) {
  return <div className={className} data-rv={side} style={delay ? ({ '--rv-delay': delay } as CSSProperties) : undefined}>{children}</div>
}
