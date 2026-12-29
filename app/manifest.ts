import type { MetadataRoute } from 'next'
import raw from '../content/site.json'
import type { Site } from '../src/schema'

export default function manifest(): MetadataRoute.Manifest {
  const s = raw as unknown as Site
  const c = s.design.colors[s.design.defaultTheme]
  return { name: `${s.profile.name} | Portfolio`, short_name: s.profile.name, description: s.seo.description, start_url: '/', display: 'standalone', background_color: c.page, theme_color: c.page, icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }
}
