import { notFound } from 'next/navigation'
import { activeSections, jsonLdString, sectionPage } from '../src/seo'
import type { Section } from '../src/schema'
import ClientApp from './ClientApp'

/** One of the main pages: its structured data for search engines, then the interactive site. */
export default function SectionRoute({ section }: { section: Section }) {
  if (!activeSections().includes(section)) notFound()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(sectionPage(section)) }} />
      <ClientApp slug={section} />
    </>
  )
}
