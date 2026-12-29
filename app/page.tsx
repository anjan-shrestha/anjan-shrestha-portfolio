import type { Metadata } from 'next'
import { homeMetadata } from '../src/seo'
import ClientApp from './ClientApp'

export const metadata: Metadata = homeMetadata
export default function Home() { return <ClientApp slug="" /> }
