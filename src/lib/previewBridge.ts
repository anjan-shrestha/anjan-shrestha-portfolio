import { useEffect } from 'react'
import { isPreview } from '../content'
import { applyDesign } from './design'
import { setPrefs } from './preferences'

/** The address of a link inside the editor's preview, e.g. "/projects/broker-360#top" gives "/?preview=1&page=projects%2Fbroker-360#top". */
export function previewHref(href: string) {
  const [path, hash] = href.split('#')
  const slug = path.replace(/^\/+|\/+$/g, '')
  return `/?preview=1${slug ? `&page=${encodeURIComponent(slug)}` : ''}${hash ? `#${hash}` : ''}`
}

/** Talks to the editor when the site is shown in its preview frame. Every layout uses it. */
export function usePreviewBridge() {
  useEffect(() => {
    if (!isPreview || window.parent === window) return
    // The CMS sends design changes here so they show without a reload.
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== 'cms-design') return
      applyDesign(e.data.design, e.data.effects)
      setPrefs({ theme: e.data.theme })
    }
    window.addEventListener('message', onMessage)
    // Keep links inside the preview, so drafts of other pages open too. Same-page anchors scroll as usual.
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.('a')?.getAttribute('href')
      if (e.defaultPrevented || !href?.startsWith('/') || href.includes('.')) return
      e.preventDefault()
      location.assign(previewHref(href))
    }
    document.addEventListener('click', onClick, true)
    window.parent.postMessage({ type: 'cms-ready' }, location.origin)
    return () => { window.removeEventListener('message', onMessage); document.removeEventListener('click', onClick, true) }
  }, [])
}
