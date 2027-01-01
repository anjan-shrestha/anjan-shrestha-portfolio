import { expect, it } from 'vitest'
import { lookAt, weights } from './LookingPortrait'

it('looks toward the pointer, and straight ahead when it is near the face', () => {
  expect(lookAt(10, -5, 60)).toBe('front')
  expect(lookAt(-300, 20, 60)).toBe('left')
  expect(lookAt(300, -40, 60)).toBe('right')
  expect(lookAt(20, -300, 60)).toBe('up')
  expect(lookAt(-30, 300, 60)).toBe('down')
})

it('fades turned photos by how far the gaze has turned, never two at once', () => {
  expect(weights({ x: 0, y: 0 })).toEqual({ left: 0, right: 0, up: 0, down: 0 })
  expect(weights({ x: -1, y: 0 }).left).toBe(1)
  expect(weights({ x: 0.9, y: 0.2 }).right).toBe(1)
  expect(weights({ x: 0.1, y: -0.9 }).up).toBe(1)
  const mid = weights({ x: -0.47, y: 0 }).left
  expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1)
  const diag = weights({ x: -0.7, y: -0.7 })
  expect(Object.values(diag).filter((v) => v > 0).length).toBe(1)
})
