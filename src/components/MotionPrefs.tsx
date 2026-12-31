import type { ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { useReduced } from '../lib/preferences'

/**
 * Turns off motion's animations for visitors who reduce motion. Only the parts that animate with motion wrap
 * themselves in it, so pages that do not animate never load the motion library.
 */
export function MotionPrefs({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion={useReduced() ? 'always' : 'never'}>{children}</MotionConfig>
}
