import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import AdminShell from '@/components/admin/AdminShell'
import '@/components/admin/admin.css'

export const metadata: Metadata = { title: 'Admin | GurukulGateway', robots: { index: false, follow: false } }

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AdminShell>{children}</AdminShell>
}
