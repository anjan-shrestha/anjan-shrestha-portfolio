import type { Metadata } from 'next'
import { adminMetadata } from '../../src/seo'
import AdminLoader from './AdminLoader'

export const metadata: Metadata = adminMetadata
export default function AdminPage() { return <AdminLoader /> }
