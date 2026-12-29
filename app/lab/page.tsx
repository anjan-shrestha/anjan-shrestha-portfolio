import { sectionMetadata } from '../../src/seo'
import SectionRoute from '../SectionRoute'

export const metadata = sectionMetadata('lab')
export default function Page() { return <SectionRoute section="lab" /> }
