'use client'
import dynamic from 'next/dynamic'

// The editor needs the browser and is never indexed, so it is not rendered on the server.
const Admin = dynamic(() => import('../../src/admin/Admin').then((m) => m.Admin), { ssr: false })
export default function AdminLoader() { return <Admin /> }
