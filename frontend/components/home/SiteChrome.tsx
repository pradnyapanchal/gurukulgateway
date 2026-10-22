'use client'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

/** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
const OWN_LAYOUT = ['/admin', '/login', '/register', '/account', '/school/register', '/owner/login', '/owner/dashboard']

export default function SiteChrome({ top, bottom, children }: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
  const pathname = usePathname()
  if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return <>{children}</>
  return (<>{top}<main>{children}</main>{bottom}</>)
}
