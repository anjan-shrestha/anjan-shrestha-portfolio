import { AnimatePresence, motion } from 'motion/react'
import { toast } from '../lib/actions'
import { Icon } from './Icon'
import { MotionPrefs } from './MotionPrefs'

function ToastInner() {
  const t = toast.use()
  return (
    <div role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
      <AnimatePresence>
        {t && (
          <motion.p key={t.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
            className="glass flex items-center gap-2.5 rounded-xl px-4 py-3 text-ink shadow-lg">
            <span className="text-accent"><Icon name="check" /></span>{t.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Wrapped so its animations respect visitors who reduce motion. */
export function Toast() {
  return <MotionPrefs><ToastInner /></MotionPrefs>
}
