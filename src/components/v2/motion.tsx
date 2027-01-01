// Motion building blocks for the Portfolio v2 layout. Every piece is calm by design: short distances, no bounce,
// and nothing at all for visitors who reduce motion (PortfolioV2 wraps the page in MotionPrefs, and the pointer
// effects below check for it themselves).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, type Variants } from 'motion/react'
import { useReduced } from '../../lib/preferences'

export const ease = [0.22, 0.7, 0.2, 1] as const

/** A thin bar along the top of the window that fills as the page is read. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 32, restDelta: 0.001 })
  return <motion.div aria-hidden className="v2-progress" style={{ scaleX }} />
}

const group: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } } }
const piece: Variants = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } }

/** Reveals its `Item` children one after another the first time it scrolls into view. */
export function Stagger({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'ul' | 'ol' }) {
  const Tag = motion[as]
  return <Tag className={className} variants={group} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}>{children}</Tag>
}
export function Item({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' }) {
  const Tag = motion[as]
  return <Tag className={className} variants={piece}>{children}</Tag>
}

/** One block that fades up as it enters the screen. */
export function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.75, delay, ease }}>
      {children}
    </motion.div>
  )
}

/** Words that rise into place one by one, for headlines. Put the plain sentence beside it for screen readers. */
export function Words({ text, className, delay = 0, as = 'span' }: { text: string; className?: string; delay?: number; as?: 'span' | 'h1' | 'h2' }) {
  const Tag = motion[as]
  return (
    <Tag className={className} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: delay } } }}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span className="inline-block" variants={{ hidden: { y: '105%' }, show: { y: 0, transition: { duration: 0.8, ease } } }}>{w}</motion.span>{i < text.split(' ').length - 1 && ' '}
        </span>
      ))}
    </Tag>
  )
}

/** Cycles through a list of short phrases, one sliding out as the next slides in. Pauses for reduced motion. */
export function Cycle({ items, className, every = 2600 }: { items: string[]; className?: string; every?: number }) {
  const [i, setI] = useState(0)
  const reduced = useReduced()
  useEffect(() => {
    if (reduced || items.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % items.length), every)
    return () => clearInterval(t)
  }, [reduced, items.length, every])
  return (
    <span className={`relative inline-grid overflow-hidden align-bottom ${className ?? ''}`}>
      <span className="sr-only">{items.join(', ')}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={items[i]} aria-hidden className="col-start-1 row-start-1 whitespace-nowrap" initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ duration: 0.55, ease }}>
          {items[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/**
 * Leans gently toward the pointer while it hovers, then settles back. Only with a mouse and full motion;
 * on touch screens and for reduced motion it is a plain wrapper, so buttons stay exactly where they are.
 */
export function Magnetic({ children, strength = 0.3, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReduced()
  const x = useMotionValue(0), y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 }), sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 })
  // Always the same element and props, so the server's HTML and the browser's match. For reduced motion the pointer
  // lean switches off here, and motion itself skips the press scale.
  return (
    <motion.span ref={ref} className={`inline-flex ${className ?? ''}`} style={{ x: sx, y: sy }} whileTap={{ scale: 0.97 }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse' || !ref.current) return
        const r = ref.current.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width / 2) * strength); y.set((e.clientY - r.top - r.height / 2) * strength)
      }}
      onPointerLeave={() => { x.set(0); y.set(0) }}>
      {children}
    </motion.span>
  )
}

/** A page's entrance when moving between pages: a short fade and lift, keyed by the page so each arrival plays it. */
export function PageEnter({ id, children }: { id: string; children: ReactNode }) {
  return <motion.div key={id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease }}>{children}</motion.div>
}

/** A section heading in the v2 style: a small label with a line, then the title. */
export function SectionHead({ label, title, intro, id, center = false }: { label: string; title: string; intro?: string; id: string; center?: boolean }) {
  return (
    <Stagger className={`mb-12 ${center ? 'mx-auto text-center' : ''} max-w-3xl`}>
      <Item><p className={`v2-label ${center ? 'justify-center' : ''}`}>{label}</p></Item>
      <Item><h2 id={id} className="mt-4 text-[clamp(2rem,4.4vw,3.2rem)] leading-[1.05]">{title}</h2></Item>
      {intro && <Item><p className={`mt-4 max-w-xl text-[1.08rem] ${center ? 'mx-auto' : ''}`}>{intro}</p></Item>}
    </Stagger>
  )
}
