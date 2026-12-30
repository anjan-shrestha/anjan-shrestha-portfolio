// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Fields } from './Form'
import type { Field } from './fields'

const fields: Field[] = [{ key: 'projects', label: 'Projects', kind: 'items', one: 'project', title: 'name', make: () => ({ name: '' }), fields: [] }]
afterEach(cleanup)
const names = (list: { name: string }[]) => list.map((p) => p.name)

function setup() {
  const data = { projects: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] }
  const change = vi.fn()
  render(<Fields fields={fields} path={[]} ctx={{ data, change, onError: vi.fn(), onInfo: vi.fn() }} />)
  return { change, handles: screen.getAllByTitle('Drag to reorder'), rows: screen.getAllByRole('listitem') }
}

it('drags the last project to the top', () => {
  const { change, handles, rows } = setup()
  const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn(), effectAllowed: '', dropEffect: '' }
  fireEvent.dragStart(handles[2], { dataTransfer })
  fireEvent.dragOver(rows[0], { dataTransfer })
  fireEvent.drop(rows[0], { dataTransfer })
  expect(change).toHaveBeenCalledTimes(1)
  expect(names(change.mock.calls[0][1])).toEqual(['C', 'A', 'B'])
})

it('does nothing when dropped on itself, and the arrows still work', () => {
  const { change, handles, rows } = setup()
  const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn(), effectAllowed: '', dropEffect: '' }
  fireEvent.dragStart(handles[1], { dataTransfer })
  fireEvent.drop(rows[1], { dataTransfer })
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(screen.getByLabelText('Move A down'))
  expect(names(change.mock.calls[0][1])).toEqual(['B', 'A', 'C'])
})
