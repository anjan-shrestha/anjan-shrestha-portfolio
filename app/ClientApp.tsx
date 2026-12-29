'use client'
// The whole interactive site. It is server-rendered first, so search engines read real HTML, then it comes alive in the browser.
import { useEffect, useState } from 'react'
import App from '../src/App'
import { isPreview, previewPage, routeFor } from '../src/content'
import { RouteContext } from '../src/route'

export default function ClientApp({ slug }: { slug: string }) {
  // The editor previews unpublished pages by address, e.g. /?preview=1&page=about.
  const [at, setAt] = useState(slug)
  useEffect(() => { if (isPreview && previewPage) setAt(previewPage) }, [])
  return <RouteContext value={routeFor(at)}><App /></RouteContext>
}
