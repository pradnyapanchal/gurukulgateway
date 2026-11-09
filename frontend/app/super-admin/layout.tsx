import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import SuperAdminShell from '@/components/super-admin/Shell'
import '@/components/admin/admin.css'

export const metadata: Metadata = {
  title: 'Super admin | GurukulGateway',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export default function SuperAdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <SuperAdminShell>{children}</SuperAdminShell>
}
