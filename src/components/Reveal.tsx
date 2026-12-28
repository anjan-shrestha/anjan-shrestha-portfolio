import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { effects } from '../content'
import { useReduced } from '../lib/preferences'

const from = { up: { y: 48 }, left: { x: -72 }, right: { x: 72 }, grow: { scale: 0.92, y: 24 } }
export type RevealFrom = keyof typeof from

/** Slides and fades its content in the first time it scrolls into view. */
export function Reveal({ children, side = 'up', delay = 0, className }: { children: ReactNode; side?: RevealFrom; delay?: number; className?: string }) {
  const reduced = useReduced()
  if (reduced || !effects.reveal) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} initial={{ opacity: 0, ...from[side] }} whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.75 / effects.speed, delay: delay / effects.speed, ease: [0.2, 0.75, 0.2, 1] }}>
      {children}
    </motion.div>
  )
}
