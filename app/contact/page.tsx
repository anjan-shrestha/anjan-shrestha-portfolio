import { sectionMetadata } from '../../src/seo'
import SectionRoute from '../SectionRoute'

export const metadata = sectionMetadata('contact')
export default function Page() { return <SectionRoute section="contact" /> }
