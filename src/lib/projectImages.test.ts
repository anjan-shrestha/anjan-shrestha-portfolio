import { expect, it } from 'vitest'
import { groupProjectImages, imagesFor, labelFor } from './projectImages'

it('groups files by project and puts the thumbnail first', () => {
  const g = groupProjectImages({
    '/projects/project-01/dashboard.png': 'd.png', '/projects/project-01/thumbnail.png': 't.png', '/projects/project-01/login.png': 'l.png',
    '/projects/project-02/10-end.png': 'e.png', '/projects/project-02/2-mid.png': 'm.png', '/projects/project-02/cover.jpg': 'c.jpg', '/other/x.png': 'x.png',
  })
  expect(g['project-01'].map((i) => i.src)).toEqual(['t.png', 'd.png', 'l.png'])
  expect(g['project-02'].map((i) => i.src)).toEqual(['c.jpg', 'm.png', 'e.png'])
  expect(Object.keys(g)).toEqual(['project-01', 'project-02'])
})
it('turns file names into readable labels', () => {
  expect(labelFor('login-page_2')).toBe('Login page 2')
  expect(groupProjectImages({ '/projects/a/user-details.webp': 'u' }).a[0].label).toBe('User details')
})
it('falls back to the editor image, or to nothing', () => {
  expect(imagesFor('no-such-project', '/x.png')).toEqual([{ src: '/x.png', file: 'screenshot', label: 'Screenshot' }])
  expect(imagesFor('no-such-project')).toEqual([])
})
