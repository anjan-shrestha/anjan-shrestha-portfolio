import { sectionMetadata } from '../../src/seo'
import SectionRoute from '../SectionRoute'

export const metadata = sectionMetadata('playground')
export default function Page() { return <SectionRoute section="playground" /> }
