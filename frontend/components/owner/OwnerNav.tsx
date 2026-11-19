'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import NotificationBell from '@/components/ui/NotificationBell'
import { api } from '@/lib/admin-api'

interface OwnerNavProps {
  readonly email?: string | undefined
  readonly ownerStatus?: string | undefined
}

const NAV_ITEMS = [
  { href: '/owner/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/owner/enquiries', label: 'Enquiries', icon: '📬' },
  { href: '/owner/visits', label: 'Campus Visits', icon: '🏫' },
  { href: '/owner/admissions', label: 'Admissions', icon: '🎓' },
  { href: '/owner/reviews', label: 'Reviews', icon: '⭐' },
  { href: '/owner/analytics', label: 'Analytics', icon: '📈' },
  { href: '/owner/subscription', label: 'Plan & Usage', icon: '💎' },
  { href: '/owner/billing', label: 'Billing & GST', icon: '🧾' },
  { href: '/owner/announcements', label: 'Announcements', icon: '📢' },
  { href: '/owner/approvals', label: 'Approvals', icon: '🕒' },
  { href: '/owner/support', label: 'Support & Help', icon: '💬' },
]

export default function OwnerNav({ email, ownerStatus }: OwnerNavProps) {
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    await api('/auth/logout', 'POST').catch(() => null)
    router.replace('/owner/login')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/owner/dashboard" className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-navy text-base font-black text-white shadow-xs">
              G
            </span>
            <div className="hidden sm:block">
              <span className="text-base font-bold text-navy leading-none">GurukulGateway</span>
              <span className="block text-[10px] font-semibold text-brand tracking-wider uppercase">Owner Console</span>
            </div>
          </Link>

          {ownerStatus && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                ownerStatus === 'approved'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : ownerStatus === 'rejected'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {ownerStatus.replace('_', ' ')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <NotificationBell />
          {email && (
            <span className="hidden md:inline text-xs text-slate-500 font-medium truncate max-w-[180px]">
              {email}
            </span>
          )}
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-navy transition shadow-2xs"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Navigation Links Bar */}
      <nav className="mx-auto flex max-w-7xl overflow-x-auto px-4 sm:px-6 border-t border-slate-100 no-scrollbar">
        <ul className="flex items-center gap-1 py-1 text-xs font-semibold text-slate-600">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || (item.href !== '/owner/dashboard' && pathname.startsWith(item.href))
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition ${
                    active
                      ? 'bg-blue-50 text-brand font-bold shadow-2xs'
                      : 'hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="text-sm">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </header>
  )
}
