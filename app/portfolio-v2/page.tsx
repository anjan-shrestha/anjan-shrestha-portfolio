import type { Metadata } from 'next'
import PortfolioV2 from '../../src/components/v2/PortfolioV2'

// A design preview: kept out of search results so it does not compete with the main site.
export const metadata: Metadata = { title: 'Portfolio v2', description: 'A lighter design preview of this portfolio.', robots: { index: false, follow: false }, alternates: { canonical: '/' } }
export default function Page() { return <PortfolioV2 /> }
