import type { Metadata } from 'next'
import { notFoundMetadata } from '../src/seo'
import ClientApp from './ClientApp'

export const metadata: Metadata = notFoundMetadata
export default function NotFound() { return <ClientApp slug="404" /> }
