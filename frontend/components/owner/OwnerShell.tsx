'use client'

import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import PageLoader from '@/components/ui/Loading'
import NotificationBell from '@/components/ui/NotificationBell'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { OwnerProvider, useOwner } from './OwnerContext'
import { api } from '@/lib/admin-api'
import {
  IconBell,
  IconClipboard,
  IconDashboard,
  IconLogout,
  IconMenu,
  IconPhoto,
  IconSchool,
  IconStar,
  IconUsers,
  IconChevronsLeft,
  IconChevronsRight,
} from '@/components/admin/icons'

type NavItem = {
  href: string
  label: string
  Icon: ComponentType<{ className?: string }>
  badge?: string
}

const OWNER_GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> = [
  {
    title: 'Overview',
    items: [
      { href: '/owner/dashboard', label: 'Dashboard', Icon: IconDashboard },
      { href: '/owner/analytics', label: 'Performance & Analytics', Icon: IconStar },
    ],
  },
  {
    title: 'Admissions & Inquiries',
    items: [
      { href: '/owner/enquiries', label: 'Parent Enquiries', Icon: IconBell },
      { href: '/owner/admissions', label: 'Admission Applications', Icon: IconClipboard },
    ],
  },
  {
    title: 'School Profile & Content',
    items: [
      { href: '/owner/dashboard#schools', label: 'Profile Editor & Photos', Icon: IconPhoto },
      { href: '/owner/announcements', label: 'Announcements & Events', Icon: IconSchool },
      { href: '/owner/reviews', label: 'Parent Reviews', Icon: IconStar },
    ],
  },
  {
    title: 'Governance & Approvals',
    items: [
      { href: '/owner/approvals', label: 'Approval History & Diff', Icon: IconClipboard },
    ],
  },
  {
    title: 'Account & Subscriptions',
    items: [
      { href: '/owner/subscription', label: 'Plans & Usage Limits', Icon: IconStar },
      { href: '/owner/billing', label: 'Billing & GST Invoices', Icon: IconUsers },
      { href: '/owner/support', label: 'Help & Support Desk', Icon: IconClipboard },
    ],
  },
]

const TITLES = new Map(OWNER_GROUPS.flatMap((g) => g.items.map((i) => [i.href, i.label] as const)))

const titleFor = (path: string) =>
  TITLES.get(path) ??
  [...TITLES]
    .filter(([h]) => h !== '/owner/dashboard' && path.startsWith(h))
    .sort((a, b) => b[0].length - a[0].length)[0]?.[1] ??
  'Owner Panel'

function OwnerShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { owner, primarySchool, loading } = useOwner()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try {
      const savedCollapsed = localStorage.getItem('gurukul_owner_sidebar_collapsed')
      if (savedCollapsed === 'true') setCollapsed(true)
    } catch {}
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('gurukul_owner_sidebar_collapsed', String(next))
      } catch {}
      return next
    })
  }

  const isLogin = pathname === '/owner/login'

  if (isLogin) {
    return <div className="admin-surface min-h-screen">{children}</div>
  }

  if (loading || !owner) {
    return (
      <div className="admin-surface min-h-screen grid place-items-center">
        <PageLoader label="Loading your school workspace..." minHeight="100vh" />
      </div>
    )
  }

  async function handleSignOut() {
    await api('/auth/logout', 'POST').catch(() => null)
    router.replace('/owner/login')
  }

  const schoolStatus = primarySchool?.status ?? owner.ownerStatus ?? 'pending'
  const schoolPublicUrl = primarySchool?.slug ? `/schools/${primarySchool.slug}` : null

  return (
    <div className="admin-surface min-h-screen md:flex bg-slate-50 text-slate-900">
      <ImpersonationBanner />

      {/* Mobile backdrop */}
      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-[#0f1b3d]/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar matching Super Admin executive appearance */}
      <aside
        className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex transform flex-col overflow-hidden bg-[#0e172a] text-white transition-all duration-200 ease-in-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'md:w-[72px] p-3' : 'md:w-72 p-5'}`}
      >
        {/* Brand header & collapse toggle */}
        {!collapsed ? (
          <div className="mb-6 flex shrink-0 items-center justify-between gap-3">
            <Link href="/owner/dashboard" className="flex items-center gap-3 min-w-0 transition hover:opacity-90">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20 overflow-hidden p-1.5 shadow-sm">
                <Image src="/G.png" alt="GurukulGateway" width={36} height={36} className="h-full w-full object-contain" />
              </span>
              <div className="leading-tight min-w-0">
                <p className="text-base font-bold text-white tracking-tight truncate">GurukulGateway</p>
                <p className="text-[11px] text-slate-400 truncate font-medium">School Owner Portal</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden md:grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition"
            >
              <IconChevronsLeft className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mb-6 flex shrink-0 flex-col items-center gap-3">
            <Link href="/owner/dashboard" title="GurukulGateway School Owner Portal" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20 overflow-hidden p-1.5 transition hover:scale-105 shadow-sm">
              <Image src="/G.png" alt="GurukulGateway" width={36} height={36} className="h-full w-full object-contain" />
            </Link>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden md:grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition"
            >
              <IconChevronsRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Primary School Card / Status Badge in Sidebar */}
        {!collapsed ? (
          <div className="mb-5 rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Assigned School
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  schoolStatus === 'approved'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : schoolStatus === 'rejected'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {schoolStatus.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs font-bold text-white truncate">
              {primarySchool?.name || owner.institutionName || 'Your School'}
            </p>
            {schoolPublicUrl && (
              <Link
                href={schoolPublicUrl}
                target="_blank"
                className="text-[11px] font-semibold text-brand hover:underline inline-flex items-center gap-1 text-blue-300"
              >
                View live profile ↗
              </Link>
            )}
          </div>
        ) : (
          <div className="mb-5 rounded-xl bg-white/5 border border-white/10 p-2 text-center" title={`${primarySchool?.name || 'Your School'} (${schoolStatus})`}>
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${
              schoolStatus === 'approved' ? 'bg-emerald-400' : schoolStatus === 'rejected' ? 'bg-rose-400' : 'bg-amber-400'
            }`} />
          </div>
        )}

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto no-scrollbar space-y-5 text-xs">
          {OWNER_GROUPS.map((grp, gIdx) => (
            <div key={grp.title}>
              {!collapsed ? (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {grp.title}
                </p>
              ) : (
                gIdx > 0 && <div className="my-2 h-px bg-white/10" />
              )}
              <ul className="space-y-1">
                {grp.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== '/owner/dashboard' && pathname.startsWith(item.href))
                  const ItemIcon = item.Icon

                  return (
                    <li key={item.href} className="relative group/item">
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-label={item.label}
                        className={`flex items-center rounded-xl font-medium transition ${
                          collapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'
                        } ${
                          active
                            ? 'bg-blue-600 font-bold text-white shadow-xs'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <div className="relative">
                          <ItemIcon className="h-4 w-4 shrink-0 opacity-80" />
                          {collapsed && item.badge && (
                            <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-blue-300 ring-2 ring-slate-900" />
                          )}
                        </div>
                        {!collapsed && (
                          <>
                            <span className="truncate flex-1">{item.label}</span>
                            {item.badge && (
                              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </Link>

                      {/* Instant hover tooltip for collapsed sidebar button */}
                      {collapsed && (
                        <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3.5 z-50 hidden group-hover/item:flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl ring-1 ring-white/15 whitespace-nowrap animate-in fade-in duration-100">
                          <span>{item.label}</span>
                          {item.badge && (
                            <span className="rounded-full bg-blue-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                              {item.badge}
                            </span>
                          )}
                          <span className="absolute -left-1 top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-900" />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer sign out */}
        <div className={`mt-4 pt-4 border-t border-white/10 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
          {!collapsed && (
            <div className="truncate min-w-0 pr-2">
              <p className="text-xs font-bold text-white truncate">
                {[owner.firstName, owner.lastName].filter(Boolean).join(' ') || owner.email}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{owner.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <IconLogout className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-200">
        {/* Executive Topbar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs md:px-8">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              className="grid size-9 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
            >
              <IconMenu className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={toggleCollapsed}
              className="hidden md:grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-navy transition shadow-2xs active:scale-95"
            >
              {collapsed ? <IconChevronsRight className="h-4 w-4" /> : <IconChevronsLeft className="h-4 w-4" />}
            </button>

            {/* Responsive Logo: visible across all screen sizes */}
            <Link href="/owner/dashboard" className="flex items-center gap-2 transition hover:opacity-90 shrink-0">
              <Image
                src="/G.png"
                alt="GurukulGateway Logo"
                width={32}
                height={32}
                className="h-7 w-7 sm:h-8 sm:w-8 object-contain"
              />
              <span className="hidden sm:inline-block font-bold text-sm text-navy tracking-tight">
                GurukulGateway
              </span>
            </Link>

            <span className="hidden sm:inline-block h-4 w-px bg-slate-200" />

            <div className="min-w-0">
              <h1 className="text-xs sm:text-base font-bold text-navy leading-tight truncate">
                {titleFor(pathname)}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-400 font-medium truncate">
                GurukulGateway Owner Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {schoolPublicUrl && (
              <Link
                href={schoolPublicUrl}
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-navy transition shadow-2xs"
              >
                <span>View website</span>
                <span className="text-[10px]">↗</span>
              </Link>
            )}

            <NotificationBell />

            {/* User pill */}
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1 pr-3 shadow-2xs">
              <span className="grid size-7 place-items-center rounded-full bg-navy text-xs font-bold text-white">
                {(owner.firstName?.[0] || owner.email[0] || 'O').toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-navy max-w-[140px] truncate">
                {[owner.firstName, owner.lastName].filter(Boolean).join(' ') || owner.email}
              </span>
            </div>
          </div>
        </header>

        {/* Content body */}
        <main className="flex-1 overflow-x-hidden p-3 sm:p-5 md:p-8 w-full max-w-none">
          <div className="w-full transition-all duration-200">{children}</div>
        </main>
      </div>
    </div>
  )
}

export default function OwnerShell({ children }: { children: ReactNode }) {
  return (
    <OwnerProvider>
      <OwnerShellContent>{children}</OwnerShellContent>
    </OwnerProvider>
  )
}
