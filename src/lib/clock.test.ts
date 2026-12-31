import { expect, it } from 'vitest'
import { hourIn, isAwake, offsetIn, timeIn } from './clock'

// 08:30 UTC is 14:15 in Nepal, which is 5 hours 45 minutes ahead.
const at = new Date(Date.UTC(2026, 11, 31, 8, 30))

it('tells the time in Nepal, whatever the server clock says', () => {
  expect(timeIn('Asia/Kathmandu', at)).toBe('2:15 PM')
  expect(hourIn('Asia/Kathmandu', at)).toBe(14)
  expect(offsetIn('Asia/Kathmandu', at)).toBe('UTC+5:45')
})

it('knows when it is working hours there', () => {
  expect(isAwake('Asia/Kathmandu', at)).toBe(true)
  expect(isAwake('Asia/Kathmandu', new Date(Date.UTC(2026, 11, 31, 20, 0)))).toBe(false)
})
