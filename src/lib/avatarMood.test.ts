import { expect, it, vi } from 'vitest'
import { handshake, mood, setMoodSource, talkFor, talking, wave } from './avatarMood'

it('ranks wave over focused over grin, then returns to idle', () => {
  vi.useFakeTimers()
  setMoodSource({ lab: true }); expect(mood.get()).toBe('grin')
  setMoodSource({ breakdown: true }); expect(mood.get()).toBe('focused')
  wave(); expect(mood.get()).toBe('wave')
  vi.advanceTimersByTime(2500); expect(mood.get()).toBe('focused')
  setMoodSource({ breakdown: false, lab: false }); expect(mood.get()).toBe('idle')
  vi.useRealTimers()
})

it('shows the thinking pose while the chat is open, and talking beats thinking', () => {
  vi.useFakeTimers()
  setMoodSource({ chat: true }); expect(mood.get()).toBe('think')
  talkFor('A short answer.'); expect(mood.get()).toBe('talk')
  vi.advanceTimersByTime(1500); expect(mood.get()).toBe('think')
  talking(true); expect(mood.get()).toBe('talk')
  talking(false); expect(mood.get()).toBe('think')
  setMoodSource({ chat: false }); expect(mood.get()).toBe('idle')
  vi.useRealTimers()
})

it('offers a handshake that ends by itself and yields to thinking', () => {
  vi.useFakeTimers()
  handshake(); expect(mood.get()).toBe('handshake')
  setMoodSource({ chat: true }); expect(mood.get()).toBe('think')
  setMoodSource({ chat: false }); expect(mood.get()).toBe('handshake')
  vi.advanceTimersByTime(3500); expect(mood.get()).toBe("idle")
  vi.useRealTimers()
})

it('talks longer for longer answers, within limits', () => {
  vi.useFakeTimers()
  talkFor(''); vi.advanceTimersByTime(1300); expect(mood.get()).toBe('talk'); vi.advanceTimersByTime(200); expect(mood.get()).toBe('idle')
  talkFor('x'.repeat(5000)); vi.advanceTimersByTime(6900); expect(mood.get()).toBe('talk'); vi.advanceTimersByTime(200); expect(mood.get()).toBe('idle')
  vi.useRealTimers()
})
