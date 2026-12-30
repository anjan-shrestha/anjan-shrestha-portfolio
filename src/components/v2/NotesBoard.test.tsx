// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { NotesBoard, notes } from './NotesBoard'

afterEach(cleanup)

it('builds the notes from the site content, with none empty', () => {
  const n = notes()
  expect(n.length).toBeGreaterThan(4)
  expect(n.every((x) => x.text && x.label)).toBe(true)
  expect(n.find((x) => x.id === 'place')?.text).toBe('Bhaktapur, Nepal')
})

it('moves a focused note with the arrow keys and keeps it inside the board', () => {
  render(<NotesBoard />)
  const note = screen.getAllByRole('button')[0]
  const left = () => note.style.left
  const before = left()
  fireEvent.keyDown(note, { key: 'ArrowRight' })
  expect(left()).not.toBe(before)
  for (let i = 0; i < 40; i++) fireEvent.keyDown(note, { key: 'ArrowLeft' })
  expect(left()).toContain('* 0)')
  for (let i = 0; i < 40; i++) fireEvent.keyDown(note, { key: 'ArrowRight' })
  expect(left()).toContain('* 1)')
})
