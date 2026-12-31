import type { MetadataRoute } from 'next'
import raw from '../content/site.json'
import type { Site } from '../src/schema'
import { absolute, activeSections, siteUrl } from '../src/seo'

export default function sitemap(): MetadataRoute.Sitemap {
  const site = raw as unknown as Site
  const now = new Date()
  return [
    { url: siteUrl, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...activeSections().map((s) => ({ url: absolute(`/${s}`), lastModified: now, changeFrequency: 'weekly' as const, priority: s === 'projects' ? 0.9 : 0.8 })),
    ...site.projects.map((p) => ({ url: absolute(`/projects/${p.id}`), lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...site.pages.filter((p) => p.published).map((p) => ({ url: absolute(`/${p.slug}`), lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ]
}
