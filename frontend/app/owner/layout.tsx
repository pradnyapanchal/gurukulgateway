import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@/components/admin/admin.css'

export const metadata: Metadata = { title: 'Owner panel | GurukulGateway', robots: { index: false, follow: false } }

export default function OwnerLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
