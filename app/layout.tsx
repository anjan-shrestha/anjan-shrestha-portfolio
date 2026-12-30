import type { Metadata } from 'next'
import raw from '../content/site.json'
import { designAttrs, designCss } from '../src/lib/design'
import { baseMetadata, jsonLdString, viewport as viewportSettings } from '../src/seo'
import type { Site } from '../src/schema'
import '../src/index.css'
import '../src/playground.css'

const site = raw as unknown as Site
export const metadata: Metadata = baseMetadata
export const viewport = viewportSettings

// Applies the saved theme and motion setting before the first paint, so there is no flash.
const prepaint = `(function(){var p={},d=document.documentElement;try{p=JSON.parse(localStorage.getItem('prefs')||'{}')||{}}catch(e){}if(p.theme==='ultra')p.theme='dark';if(/^(dark|light)$/.test(p.theme))d.dataset.theme=p.theme;var s=matchMedia('(prefers-reduced-motion: reduce)').matches;d.dataset.motion=p.motion==='reduce'||(p.motion!=='full'&&s)?'reduce':'full'})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={site.design.defaultTheme} data-motion="full" {...designAttrs(site.effects)} suppressHydrationWarning>
      <head>
        <style id="design" dangerouslySetInnerHTML={{ __html: designCss(site.design, site.effects) }} />
        <script dangerouslySetInnerHTML={{ __html: prepaint }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString() }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
