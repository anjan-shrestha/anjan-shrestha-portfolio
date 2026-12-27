import { expect, it, vi } from 'vitest'
import { mood, setMoodSource, wave } from './avatarMood'

it('ranks wave over focused over grin, then returns to idle', () => {
  vi.useFakeTimers()
  setMoodSource({ lab: true }); expect(mood.get()).toBe('grin')
  setMoodSource({ breakdown: true }); expect(mood.get()).toBe('focused')
  wave(); expect(mood.get()).toBe('wave')
  vi.advanceTimersByTime(2500); expect(mood.get()).toBe('focused')
  setMoodSource({ breakdown: false, lab: false }); expect(mood.get()).toBe('idle')
  vi.useRealTimers()
})
