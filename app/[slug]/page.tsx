import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import raw from '../../content/site.json'
import type { Site } from '../../src/schema'
import { jsonLdString, pageMetadata } from '../../src/seo'
import ClientApp from '../ClientApp'

const pages = (raw as unknown as Site).pages.filter((p) => p.published)
// Only published pages exist. Anything else is a 404.
export const dynamicParams = false
export const generateStaticParams = () => pages.map((p) => ({ slug: p.slug }))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const page = pages.find((p) => p.slug === slug)
  return page ? pageMetadata(page) : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug
  const page = pages.find((p) => p.slug === slug)
  if (!page) notFound()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(page) }} />
      <ClientApp slug={slug} />
    </>
  )
}
