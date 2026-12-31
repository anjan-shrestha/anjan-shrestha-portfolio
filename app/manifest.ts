import type { MetadataRoute } from 'next'
import raw from '../content/site.json'
import type { Site } from '../src/schema'

export default function manifest(): MetadataRoute.Manifest {
  const s = raw as unknown as Site
  const c = s.design.colors[s.design.defaultTheme]
  return { name: `${s.profile.name} | Portfolio`, short_name: s.profile.name, description: s.seo.description, start_url: '/', display: 'standalone', background_color: c.page, theme_color: c.page, icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }
}
