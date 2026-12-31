// Search and sharing information for every route. It reads content/site.json, so editing the site in /admin updates it too.
import type { Metadata, Viewport } from 'next'
import raw from '../content/site.json'
import { sections, type Page, type Project, type Section, type Site } from './schema'

const site = raw as unknown as Site
const { profile, seo } = site
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || seo.url || 'https://www.anjanshrestha1.com.np').replace(/\/$/, '')
export const absolute = (path = '') => `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`
const image = { url: absolute('/images/social.png'), width: 1200, height: 630, alt: `${profile.name}, software engineer and creative developer` }
const firstName = profile.name.split(' ')[0]

const shared = {
  siteName: profile.name, locale: 'en_US', type: 'website' as const, images: [image],
}

/** Settings every page inherits: the name as author and publisher, robots rules and social cards. */
export const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: seo.title, template: `%s | ${profile.name}` },
  description: seo.description,
  applicationName: profile.name,
  keywords: seo.keywords,
  authors: [{ name: profile.name, url: siteUrl }],
  creator: profile.name,
  publisher: profile.name,
  category: 'technology',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  openGraph: { ...shared, title: seo.title, description: seo.description, url: siteUrl },
  twitter: { card: 'summary_large_image', title: seo.title, description: seo.description, images: [image.url] },
  formatDetection: { telephone: false, email: false, address: false },
  // Your photo, shown beside the page title in browser tabs and as the icon when the site is saved to a phone.
  icons: { icon: [{ url: '/icon-32.png', sizes: '32x32', type: 'image/png' }, { url: '/icon-96.png', sizes: '96x96', type: 'image/png' }], apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] },
  // Set GOOGLE_SITE_VERIFICATION and BING_SITE_VERIFICATION in the host's settings to prove you own the site.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION, other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined },
}

export const viewport: Viewport = {
  themeColor: site.design.colors[site.design.defaultTheme].page,
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
}

export const homeMetadata: Metadata = {
  title: { absolute: seo.title },
  description: seo.description,
  alternates: { canonical: '/' },
  openGraph: { ...shared, title: seo.title, description: seo.description, url: siteUrl },
}

export function pageMetadata(page: Pick<Page, 'slug' | 'title' | 'intro'>): Metadata {
  const title = `${page.title} | ${profile.name}`
  const description = page.intro || seo.description
  const path = `/${page.slug}`
  return {
    title: { absolute: title }, description, alternates: { canonical: path },
    openGraph: { ...shared, title, description, url: absolute(path) },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  }
}

export const notFoundMetadata: Metadata = { title: { absolute: `Page not found | ${profile.name}` }, description: `This page does not exist. Go back to the homepage of ${profile.name}.`, robots: { index: false, follow: true } }
export const adminMetadata: Metadata = { title: { absolute: 'Edit your site' }, description: 'Private site editor.', robots: { index: false, follow: false, nocache: true }, referrer: 'no-referrer', alternates: { canonical: undefined } }

/** Structured data (JSON-LD): tells search engines who the site is about and links the name to the profiles. */
export function jsonLd(page?: Pick<Page, 'slug' | 'title' | 'intro'>) {
  const person = {
    '@type': 'Person', '@id': `${siteUrl}/#person`, name: profile.name, givenName: firstName, familyName: profile.name.split(' ').slice(1).join(' '),
    alternateName: [`${profile.name} Nepal`, `${profile.name} ${profile.role}`, `${profile.name} software engineer`],
    url: siteUrl, image: absolute('/images/avatar-cartoon.png'), jobTitle: 'Software Engineer', description: profile.bio, email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressLocality: profile.location.split(',')[0].trim(), addressCountry: 'NP' },
    worksFor: { '@type': 'Organization', name: 'Ureka Systems' },
    knowsAbout: [...new Set(site.stack.flatMap((g) => g.items))],
    sameAs: [profile.github, profile.linkedin].filter(Boolean),
  }
  const website = { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: siteUrl, name: `${profile.name} | Portfolio`, inLanguage: 'en', publisher: { '@id': person['@id'] } }
  const here = page ? absolute(`/${page.slug}`) : siteUrl
  const webpage = page
    ? { '@type': 'WebPage', '@id': `${here}#webpage`, url: here, name: page.title, description: page.intro || seo.description, isPartOf: { '@id': website['@id'] }, about: { '@id': person['@id'] },
        breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl }, { '@type': 'ListItem', position: 2, name: page.title, item: here }] } }
    : { '@type': 'ProfilePage', '@id': `${here}#webpage`, url: here, name: seo.title, description: seo.description, isPartOf: { '@id': website['@id'] }, mainEntity: { '@id': person['@id'] }, inLanguage: 'en' }
  return { '@context': 'https://schema.org', '@graph': [person, website, webpage] }
}
/** Safe to place inside a script tag. */
export const jsonLdString = (page?: Pick<Page, 'slug' | 'title' | 'intro'>) => JSON.stringify(jsonLd(page)).replace(/</g, '\\u003c')

/** Titles and descriptions for the main pages. Written for search: they say what the page holds and name the person. */
export const sectionInfo: Record<Section, { title: string; description: string }> = {
  projects: { title: 'Projects', description: `Software projects by ${profile.name}: banking process automation, investment management, broker and core banking systems, built with React, TypeScript and modern web tools.` },
  playground: { title: 'Playground: Browser Games', description: `Play Canyon Flight, Last Stand, Ring Run and Last One Standing in 3D, plus Sky Strike and Neon Dash. Interactive games built by ${profile.name}, with scores kept on your device.` },
  lab: { title: 'Lab: Interactive Demos', description: `Interactive engineering demos by ${profile.name}: account opening flows, form mapping, live portfolio valuation and caching, explained step by step.` },
  experience: { title: 'Experience and Skills', description: `Work experience, skills and education of ${profile.name}, ${profile.role}. Technologies include ${[...new Set(site.stack.flatMap((g) => g.items))].slice(0, 8).join(', ')}.` },
  contact: { title: 'Contact', description: `Get in touch with ${profile.name}, ${profile.role} based in ${profile.location}. Send a message about projects, jobs or collaboration.` },
}
export const sectionPage = (s: Section) => ({ slug: s, title: sectionInfo[s].title, intro: sectionInfo[s].description })
export const sectionMetadata = (s: Section): Metadata => pageMetadata(sectionPage(s))
/** Main pages that are switched on (Playground and Lab can be turned off in the editor). */
export const activeSections = () => sections.filter((s) => (s !== 'playground' || site.effects.playground) && (s !== 'lab' || site.effects.lab))

/** A project page, as search engines see it. */
export const projectPage = (p: Project) => ({ slug: `projects/${p.id}`, title: p.name, intro: [p.summary, p.role && `My part: ${p.role}.`, p.stack.length && `Built with ${p.stack.slice(0, 5).join(', ')}.`].filter(Boolean).join(' ') })
export const projectMetadata = (p: Project): Metadata => pageMetadata(projectPage(p))
