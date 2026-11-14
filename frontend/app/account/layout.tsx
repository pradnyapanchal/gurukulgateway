
import ParentShell from '@/components/account/ParentShell'

export const metadata = {
  title: 'Student & Parent Portal - GurukulGateway',
  description: 'Search schools, manage applications, track selection offers, and book campus visits.',
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <ParentShell>{children}</ParentShell>
}
