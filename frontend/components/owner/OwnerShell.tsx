'use client'

import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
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
  IconPalette,
} from '@/components/admin/icons'

type NavItem = {
  href: string
  label: string
  Icon: ComponentType<{ className?: string }>
  badge?: string
}

const OWNER_GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> = [
  {
    title: 'Admissions Core',
    items: [
      { href: '/owner/dashboard', label: 'Dashboard', Icon: IconDashboard },
      { href: '/owner/leads', label: 'Leads', Icon: IconUsers, badge: 'New' },
      { href: '/owner/admissions', label: 'Applications', Icon: IconClipboard },
      { href: '/owner/selection', label: 'Offers & Seats', Icon: IconStar },
      { href: '/owner/team', label: 'Team', Icon: IconUsers },
      { href: '/owner/subscription', label: 'Plan & Usage', Icon: IconStar },
    ],
  },
  {
    title: 'School Profile & Content',
    items: [
      { href: '/owner/profile', label: 'Profile, DP & Enquiry', Icon: IconPhoto },
      { href: '/owner/media', label: 'Photos, Videos & Resources', Icon: IconPhoto },
      { href: '/owner/results', label: 'Board Results & Scores', Icon: IconStar },
      { href: '/owner/dashboard#schools', label: 'Campus Details & Verification', Icon: IconSchool },
      { href: '/owner/announcements', label: 'Announcements & Events', Icon: IconBell },
      { href: '/owner/reviews', label: 'Parent Reviews', Icon: IconStar },
    ],
  },
  {
    title: 'Appearance & Governance',
    items: [
      { href: '/owner/appearance', label: 'Appearance & Themes', Icon: IconPalette },
      { href: '/owner/approvals', label: 'Approval History & Diff', Icon: IconClipboard },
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
  const [hoveredNav, setHoveredNav] = useState<{ label: string; badge?: string | undefined; top: number } | null>(null)

  // Live Owner Theme State (syncs with Appearance Studio & localStorage)
  const [themeConfig, setThemeConfig] = useState<{
    accentColor: string
    backgroundColor: string
    cardColor: string
    fontColor: string
    inputBg: string
    inputBorder: string
    fontFamily: string
  }>({
    accentColor: '#2563eb',
    backgroundColor: '#f8fafc',
    cardColor: '#ffffff',
    fontColor: '#0e1f4d',
    inputBg: '#f8fafc',
    inputBorder: '#cbd5e1',
    fontFamily: 'Inter, sans-serif',
  })

  useEffect(() => {
    try {
      const savedCollapsed = localStorage.getItem('gurukul_owner_sidebar_collapsed')
      if (savedCollapsed === 'true') setCollapsed(true)
    } catch {}

    const syncTheme = () => {
      try {
        const saved = localStorage.getItem('gurukul_owner_theme_config')
        if (saved) {
          const parsed = JSON.parse(saved)
          setThemeConfig(parsed)
        }
      } catch {}
    }
    syncTheme()
    window.addEventListener('owner-theme-changed', syncTheme)
    window.addEventListener('storage', syncTheme)
    return () => {
      window.removeEventListener('owner-theme-changed', syncTheme)
      window.removeEventListener('storage', syncTheme)
    }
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
    <div
      className="admin-surface min-h-screen md:flex bg-slate-50 text-slate-900 transition-colors duration-200"
      style={{
        backgroundColor: themeConfig.backgroundColor,
        color: themeConfig.fontColor,
        fontFamily: themeConfig.fontFamily,
      }}
    >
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
        {/* Brand header & collapse toggle (No logo images) */}
        {!collapsed ? (
          <div className="mb-6 flex shrink-0 items-center justify-between gap-3 px-1">
            <Link href="/owner/dashboard" className="min-w-0 transition hover:opacity-90">
              <p className="text-base font-bold text-white tracking-tight truncate">GurukulGateway</p>
              <p className="text-[11px] text-slate-400 truncate font-medium">School Owner Portal</p>
            </Link>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden md:grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <IconChevronsLeft className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mb-4 flex shrink-0 flex-col items-center">
            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                setHoveredNav({ label: "Expand sidebar", top: rect.top + rect.height / 2 })
              }}
              onMouseLeave={() => setHoveredNav(null)}
              className="hidden md:grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <IconChevronsRight className="h-5 w-5" />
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
        <nav className={`ad-scroll flex-1 space-y-4 overflow-y-auto ${collapsed ? "px-1" : "pr-1"} text-xs`}>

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
                    <li key={item.href} className="relative group/item flex justify-center">
                      <Link
                        href={item.href}
                        onClick={() => { setOpen(false); setHoveredNav(null) }}
                        aria-label={item.label}
                        title={item.label}
                        onMouseEnter={(e) => {
                          if (collapsed) {
                            const rect = e.currentTarget.getBoundingClientRect()
                            setHoveredNav({ label: item.label, badge: item.badge, top: rect.top + rect.height / 2 })
                          }
                        }}
                        onMouseLeave={() => setHoveredNav(null)}
                        style={{
                          backgroundColor: active ? themeConfig.accentColor : undefined,
                        }}
                        className={`flex items-center rounded-xl font-medium transition ${
                          collapsed ? 'h-11 w-11 justify-center' : 'gap-3 px-3.5 py-2.5 w-full'
                        } ${
                          active
                            ? 'font-bold text-white shadow-xs'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <div className="relative flex items-center justify-center">
                          <ItemIcon className={`${collapsed ? 'h-6 w-6' : 'h-5 w-5'} shrink-0 opacity-95`} />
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
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-3 sm:px-4 md:px-5 backdrop-blur-xs">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              className="grid size-9 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
            >
              <IconMenu className="h-5 w-5" />
            </button>

            {/* Universal Back Button */}
            {pathname !== '/owner/dashboard' && (
              <button
                type="button"
                onClick={() => router.back()}
                title="Go back"
                aria-label="Go back"
                className="grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-navy transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
              >
                <span className="text-sm font-bold">←</span>
              </button>
            )}

            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={toggleCollapsed}
              className="hidden md:grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-navy transition shadow-2xs active:scale-95 cursor-pointer"
            >
              {collapsed ? <IconChevronsRight className="h-4 w-4" /> : <IconChevronsLeft className="h-4 w-4" />}
            </button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-navy leading-tight truncate">
                {titleFor(pathname)}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-400 font-medium truncate">
                GurukulGateway Owner Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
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

            {/* User pill linking to profile */}
            <Link
              href="/owner/profile"
              title="View and edit profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1 pr-3 shadow-2xs hover:bg-slate-100 transition"
            >
              <span
                className="grid size-7 place-items-center rounded-full text-xs font-bold text-white shadow-xs"
                style={{ backgroundColor: themeConfig.accentColor }}
              >
                {(owner.firstName?.[0] || owner.email[0] || 'O').toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-navy max-w-[140px] truncate">
                {[owner.firstName, owner.lastName].filter(Boolean).join(' ') || owner.email}
              </span>
            </Link>
          </div>
        </header>

        {/* Content body */}
        <main className="flex-1 overflow-x-hidden p-2.5 sm:p-4 md:p-5 w-full max-w-none pb-20 md:pb-6">
          <div className="w-full transition-all duration-200">{children}</div>
        </main>

        {/* Mobile Bottom Navigation Bar (Visible only on mobile) */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-slate-200/90 bg-white/95 px-2 backdrop-blur-md md:hidden shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
          <Link
            href="/owner/dashboard"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl transition ${
              pathname === '/owner/dashboard' ? 'text-[#2563eb] font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <IconDashboard className="size-4.5" />
            <span className="text-[10px]">Dashboard</span>
          </Link>
          <Link
            href="/owner/leads"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl transition relative ${
              pathname.startsWith('/owner/leads') ? 'text-[#2563eb] font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <div className="relative">
              <IconUsers className="size-4.5" />
              <span className="absolute -top-1 -right-1 size-2 rounded-full bg-blue-600" />
            </div>
            <span className="text-[10px]">Leads</span>
          </Link>
          <Link
            href="/owner/admissions"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl transition ${
              pathname.startsWith('/owner/admissions') ? 'text-[#2563eb] font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <IconClipboard className="size-4.5" />
            <span className="text-[10px]">Apps</span>
          </Link>
          <Link
            href="/owner/profile"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl transition ${
              pathname.startsWith('/owner/profile') ? 'text-[#2563eb] font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <IconPhoto className="size-4.5" />
            <span className="text-[10px]">Profile</span>
          </Link>
          <Link
            href="/owner/appearance"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl transition ${
              pathname.startsWith('/owner/appearance') ? 'text-[#2563eb] font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <IconPalette className="size-4.5" />
            <span className="text-[10px]">Themes</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl text-slate-500 hover:text-slate-900"
          >
            <IconMenu className="size-4.5" />
            <span className="text-[10px]">Menu</span>
          </button>
        </nav>
      </div>

      {/* Floating Hover Name Tooltip (Only for Sidebar Buttons) */}
      {hoveredNav && collapsed && (
        <div
          style={{ top: hoveredNav.top }}
          className="fixed left-[76px] -translate-y-1/2 z-[9999] pointer-events-none flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xl ring-1 ring-white/20 whitespace-nowrap animate-in fade-in duration-75 select-none"
        >
          <span>{hoveredNav.label}</span>
          {hoveredNav.badge && (
            <span className="rounded-full bg-blue-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
              {hoveredNav.badge}
            </span>
          )}
          <span className="absolute -left-1 top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-900" />
        </div>
      )}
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
