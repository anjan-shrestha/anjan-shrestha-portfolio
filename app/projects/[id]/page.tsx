import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import raw from '../../../content/site.json'
import type { Site } from '../../../src/schema'
import { jsonLdString, projectMetadata, projectPage } from '../../../src/seo'
import ClientApp from '../../ClientApp'

const projects = (raw as unknown as Site).projects
// One page per featured project, built ahead of time. Anything else is a 404.
export const dynamicParams = false
export const generateStaticParams = () => projects.map((p) => ({ id: p.id }))

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const project = projects.find((p) => p.id === id)
  return project ? projectMetadata(project) : {}
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id
  const project = projects.find((p) => p.id === id)
  if (!project) notFound()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(projectPage(project)) }} />
      <ClientApp slug={`projects/${id}`} />
    </>
  )
}
