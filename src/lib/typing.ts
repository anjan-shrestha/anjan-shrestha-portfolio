export type Typing = { text: string; phase: 'type' | 'delete'; index: number }
export const typingStart: Typing = { text: '', phase: 'type', index: 0 }

/** One step of the typewriter: the next state, and how many milliseconds to wait before the step after it. */
export function typingStep(s: Typing, phrases: string[]): { next: Typing; wait: number } {
  if (!phrases.length) return { next: s, wait: 1000 }
  const full = phrases[s.index % phrases.length]
  if (s.phase === 'type') {
    const text = full.slice(0, s.text.length + 1)
    // The finished phrase stays for a moment so it can be read.
    return text.length >= full.length ? { next: { ...s, text, phase: 'delete' }, wait: 1800 } : { next: { ...s, text }, wait: 48 + (full[text.length] === ' ' ? 40 : 0) }
  }
  const text = s.text.slice(0, -1)
  return text ? { next: { ...s, text }, wait: 24 } : { next: { text: '', phase: 'type', index: (s.index + 1) % phrases.length }, wait: 380 }
}
