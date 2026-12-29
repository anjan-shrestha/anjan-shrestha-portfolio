import { sectionMetadata } from '../../src/seo'
import SectionRoute from '../SectionRoute'

export const metadata = sectionMetadata('projects')
export default function Page() { return <SectionRoute section="projects" /> }
