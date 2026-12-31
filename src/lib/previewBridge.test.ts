import { expect, it } from 'vitest'
import { previewHref } from './previewBridge'

it('keeps project pages and anchors inside the editor preview', () => {
  expect(previewHref('/')).toBe('/?preview=1')
  expect(previewHref('/projects')).toBe('/?preview=1&page=projects')
  expect(previewHref('/projects/broker-360')).toBe('/?preview=1&page=projects%2Fbroker-360')
  expect(previewHref('/#work')).toBe('/?preview=1#work')
})
