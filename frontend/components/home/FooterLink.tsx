import Link from 'next/link'
import type { ReactNode } from 'react'

interface FooterLinkProps {
  href: string
  className?: string
  children: ReactNode
}

/** Internal routes use next/link; mailto: and external URLs use a plain anchor. */
export default function FooterLink({ href, className, children }: Readonly<FooterLinkProps>) {
  if (/^(mailto:|https?:)/.test(href)) {
    return <a href={href} className={className}>{children}</a>
  }
  return <Link href={href} className={className}>{children}</Link>
}
