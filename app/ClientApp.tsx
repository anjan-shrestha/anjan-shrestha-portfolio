'use client'
// The whole interactive site. It is server-rendered first, so search engines read real HTML, then it comes alive in the browser.
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import App from '../src/App'
import { isPreview, layout as draftLayout, previewPage, publishedLayout, routeFor } from '../src/content'
import { usePreviewBridge } from '../src/lib/previewBridge'
import { RouteContext, useRoute } from '../src/route'

// Only the layout in use is downloaded. They are still drawn on the server when chosen.
const Editorial = dynamic(() => import('../src/components/editorial/Editorial'))
const PortfolioV2 = dynamic(() => import('../src/components/v2/PortfolioV2'))

/** The layout chosen in the editor, under Layout. Each one shows the same content in its own way. */
function Layout() {
  const route = useRoute()
  // The page arrives drawn in the live layout. A draft's layout replaces it once the page is running, so the two never clash.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const layout = ready ? draftLayout : publishedLayout
  if (layout === 'v2') return <PortfolioV2 route={route} />
  if (layout === 'editorial') return <Editorial route={route} />
  return <App />
}

export default function ClientApp({ slug }: { slug: string }) {
  // The editor previews unpublished pages by address, e.g. /?preview=1&page=about.
  const [at, setAt] = useState(slug)
  useEffect(() => { if (isPreview && previewPage) setAt(previewPage) }, [])
  usePreviewBridge()
  return <RouteContext value={routeFor(at)}><Layout /></RouteContext>
}
