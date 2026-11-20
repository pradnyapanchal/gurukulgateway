'use client'

import { useEffect, useState, useMemo, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import PageLoader from '@/components/ui/Loading'
import NotificationBell from '@/components/ui/NotificationBell'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { OwnerProvider, useOwner } from './OwnerContext'
import { api } from '@/lib/admin-api'
import { useSchoolSubscription } from '@/lib/subscription'
import {
  IconBell,
  IconClipboard,
  IconClock,
  IconDashboard,
  IconFileText,
  IconInfo,
  IconLogout,
  IconMenu,
  IconPalette,
  IconPhoto,
  IconSchool,
  IconShield,
  IconStar,
  IconUsers,
  IconChevronsLeft,
  IconChevronsRight,
  IconChevronDown,
  IconActivity,
  IconSettings,
} from '@/components/admin/icons'

export type NavItem = {
  href: string
  label: string
  Icon: ComponentType<{ className?: string }>
  badge?: string
  tag?: 'approval' | 'instant'
}

export type NavGroup = {
  id: string
  title: string
  items: ReadonlyArray<NavItem>
  allowedRoles?: string[]
}

const NAV_GROUPS: ReadonlyArray<NavGroup> = [
  {
    id: 'leads',
    title: 'Leads & admissions',
    allowedRoles: ['owner', 'manager', 'staff'],
    items: [
      { href: '/owner/leads', label: 'Leads & enquiries', Icon: IconUsers, badge: 'Live' },
      { href: '/owner/admissions', label: 'Applications', Icon: IconClipboard },
      { href: '/owner/selection', label: 'Selection board', Icon: IconStar },
      { href: '/owner/visits', label: 'Campus visits', Icon: IconClock, badge: 'Live' },
    ],
  },
  {
    id: 'insights',
    title: 'Insights',
    allowedRoles: ['owner', 'manager', 'viewer'],
    items: [
      { href: '/owner/reviews', label: 'Reviews', Icon: IconStar },
      { href: '/owner/analytics', label: 'Analytics', Icon: IconActivity },
    ],
  },
  {
    id: 'approvals',
    title: 'Approvals & history',
    allowedRoles: ['owner', 'manager', 'viewer'],
    items: [
      { href: '/owner/approvals', label: 'Approval status', Icon: IconClipboard, badge: 'Track' },
      { href: '/owner/approvals#history', label: 'School history', Icon: IconClock },
    ],
  },
  {
    id: 'billing',
    title: 'Plan & billing',
    allowedRoles: ['owner'], // Manager has no Plan & billing per policy
    items: [
      { href: '/owner/subscription', label: 'Plan & lead quota', Icon: IconStar },
      { href: '/owner/billing', label: 'Invoices & billing details', Icon: IconFileText },
    ],
  },
]

// Pinned bottom block "Settings" (separated by a divider, always visible)
const PINNED_SETTINGS_ITEMS: ReadonlyArray<NavItem> = [
  { href: '/owner/leads#auto-reply', label: 'Enquiry alerts & auto-reply', Icon: IconBell, tag: 'instant' },
  { href: '/owner/appearance', label: 'Appearance & theme', Icon: IconPalette, tag: 'instant' },
  { href: '/owner/team', label: 'Team members', Icon: IconUsers },
  { href: '/owner/team#notifications', label: 'Notifications', Icon: IconBell },
  { href: '/owner/profile?tab=leadership#credentials', label: 'Account & security', Icon: IconShield },
  { href: '/owner/support', label: 'Help & support', Icon: IconInfo },
]

const ALL_NAV_ITEMS = [
  { href: '/owner/dashboard', label: 'Dashboard', Icon: IconDashboard },
  { href: '/owner/profile', label: 'School profile', Icon: IconSchool, tag: 'approval' as const },
  ...NAV_GROUPS.flatMap((g) => g.items),
  ...PINNED_SETTINGS_ITEMS,
]

const TITLES = new Map(ALL_NAV_ITEMS.map((i) => [i.href.split(/[?#]/)[0] ?? i.href, i.label] as const))

const titleFor = (path: string) => {
  const cleanPath = path.split(/[?#]/)[0] ?? path
  const match = TITLES.get(cleanPath)
  if (match) return match
  const matches = [...TITLES.entries()].filter(([h]) => h !== '/owner/dashboard' && cleanPath.startsWith(h))
  if (matches.length > 0) {
    const first = matches.sort((a, b) => b[0].length - a[0].length)[0]
    return first ? first[1] : 'Owner Panel'
  }
  return 'Owner Panel'
}

function OwnerShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { owner, schools, primarySchool, activeSchoolId, setActiveSchoolId, loading } = useOwner()
  const sub = useSchoolSubscription(primarySchool?.id)
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [hoveredNav, setHoveredNav] = useState<{
    label: string
    badge?: string | undefined
    tag?: 'approval' | 'instant' | undefined
    top: number
  } | null>(null)

  // Active Tab State (syncs with ?tab= and hash on /owner/profile)
  const [currentTab, setCurrentTab] = useState('basic')
  const [currentSearch, setCurrentSearch] = useState('')
  const [currentHash, setCurrentHash] = useState('')
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0)

  useEffect(() => {
    const checkPending = () => {
      try {
        const list = JSON.parse(localStorage.getItem('gurukul_pending_approvals_v2') || '[]')
        setPendingApprovalCount(Array.isArray(list) ? list.filter((i: any) => i.status === 'pending').length : 0)
      } catch {}
    }
    checkPending()
    window.addEventListener('storage', checkPending)
    window.addEventListener('gurukul_approval_updated', checkPending)
    return () => {
      window.removeEventListener('storage', checkPending)
      window.removeEventListener('gurukul_approval_updated', checkPending)
    }
  }, [pathname])

  useEffect(() => {
    const syncLocation = () => {
      if (typeof window === 'undefined') return
      setCurrentSearch(window.location.search)
      setCurrentHash(window.location.hash)

      const params = new URLSearchParams(window.location.search)
      const t = params.get('tab')
      if (t) {
        setCurrentTab(t)
        return
      }
      const hash = window.location.hash.replace('#', '')
      if (hash === 'basic-info') setCurrentTab('basic')
      else if (hash === 'campus-details' || hash === 'campus') setCurrentTab('campus')
      else if (hash === 'leadership' || hash === 'credentials') setCurrentTab('leadership')
      else if (hash === 'fee-structure' || hash === 'fees') setCurrentTab('fees')
      else if (hash === 'facilities') setCurrentTab('facilities')
      else if (hash === 'faqs') setCurrentTab('faqs')
      else setCurrentTab('basic')
    }

    syncLocation()
    window.addEventListener('popstate', syncLocation)
    window.addEventListener('hashchange', syncLocation)
    window.addEventListener('gurukul_owner_nav_changed', syncLocation)
    window.addEventListener('gurukul_owner_tab_changed', syncLocation)
    return () => {
      window.removeEventListener('popstate', syncLocation)
      window.removeEventListener('hashchange', syncLocation)
      window.removeEventListener('gurukul_owner_nav_changed', syncLocation)
      window.removeEventListener('gurukul_owner_tab_changed', syncLocation)
    }
  }, [pathname])

  const handleNavClick = (href: string) => {
    setOpen(false)
    setHoveredNav(null)
    if (typeof window !== 'undefined') {
      const qIndex = href.indexOf('?')
      const hIndex = href.indexOf('#')
      let newSearch = ''
      let newHash = ''
      if (qIndex !== -1) {
        newSearch = hIndex !== -1 && hIndex > qIndex ? href.slice(qIndex, hIndex) : href.slice(qIndex)
      }
      if (hIndex !== -1) {
        newHash = href.slice(hIndex)
      }
      setCurrentSearch(newSearch)
      setCurrentHash(newHash)
      window.dispatchEvent(
        new CustomEvent('gurukul_owner_nav_changed', {
          detail: { href, search: newSearch, hash: newHash },
        })
      )
    }
  }

  // Exact mutually-exclusive active check for every nav item
  const isNavItemActive = (href: string): boolean => {
    const pathPart = href.split(/[?#]/)[0]
    const hasQuery = href.includes('?')
    const hasHash = href.includes('#')

    // 1. Dashboard
    if (pathPart === '/owner/dashboard') {
      return pathname === '/owner/dashboard'
    }

    // 2. School Profile
    if (pathPart === '/owner/profile') {
      if (pathname !== '/owner/profile') return false
      if (href.includes('tab=leadership') || href.includes('#credentials')) {
        return currentTab === 'leadership' && currentHash === '#credentials'
      }
      return currentHash !== '#credentials'
    }

    // 3. Admissions vs Visits & tests (mutually exclusive)
    if (pathPart === '/owner/admissions') {
      if (pathname !== '/owner/admissions') return false
      const isVisitsTab = currentSearch.includes('tab=visits')
      if (hasQuery && href.includes('tab=visits')) {
        return isVisitsTab
      }
      return !isVisitsTab
    }

    // 4. Approvals vs School History (mutually exclusive)
    if (pathPart === '/owner/approvals') {
      if (pathname !== '/owner/approvals') return false
      const isHistory = currentHash === '#history' || currentSearch.includes('tab=history')
      if (hasHash && href.includes('#history')) {
        return isHistory
      }
      return !isHistory
    }

    // 5. Leads vs Enquiry alerts & auto-reply (mutually exclusive)
    if (pathPart === '/owner/leads') {
      if (pathname !== '/owner/leads') return false
      const isAutoReply = currentHash === '#auto-reply'
      if (hasHash && href.includes('#auto-reply')) {
        return isAutoReply
      }
      return !isAutoReply
    }

    // 6. Team vs Notifications (mutually exclusive)
    if (pathPart === '/owner/team') {
      if (pathname !== '/owner/team') return false
      const isNotifications = currentHash === '#notifications'
      if (hasHash && href.includes('#notifications')) {
        return isNotifications
      }
      return !isNotifications
    }

    // Default route match
    return pathname === pathPart || (pathPart !== '/owner/dashboard' && pathname.startsWith(pathPart + '/'))
  }

  // Track open/closed states for collapsible groups
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return { leads: true }
    try {
      const saved = localStorage.getItem('gurukul_owner_open_groups')
      const parsed = saved ? JSON.parse(saved) : {}
      parsed.settings = false
      return parsed
    } catch {
      return { leads: true }
    }
  })

  // Live Owner Theme State (syncs with Appearance Studio & localStorage)
  const [themeConfig, setThemeConfig] = useState<{
    accentColor: string
    backgroundColor: string
    cardColor: string
    fontColor: string
    inputBg: string
    inputBorder: string
    fontFamily: string
    sidebarBg?: string
  }>({
    accentColor: '#2563eb',
    backgroundColor: '#f8fafc',
    cardColor: '#ffffff',
    fontColor: '#0e1f4d',
    inputBg: '#f8fafc',
    inputBorder: '#cbd5e1',
    fontFamily: 'Inter, sans-serif',
  })

  // Dynamic Sidebar Theme Palette: Automatically derived from theme accent & background
  // Engineered to match the theme harmoniously: not too dark (never pitch black #000000),
  // not too light (font always 100% visible & crisp with AAA contrast)
  const sidebarTheme = useMemo(() => {
    const hex = themeConfig.accentColor || '#2563eb'
    let clean = hex.replace('#', '').trim()
    if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('')
    const r = parseInt(clean.substring(0, 2), 16) / 255 || 0
    const g = parseInt(clean.substring(2, 4), 16) / 255 || 0
    const b = parseInt(clean.substring(4, 6), 16) / 255 || 0

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    let h = 0
    let s = 0
    const l = (max + min) / 2

    if (max !== min) {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0)
          break
        case g:
          h = (b - r) / d + 2
          break
        case b:
          h = (r - g) / d + 4
          break
      }
      h = Math.round(h * 60)
    }
    const sat = Math.round(s * 100)
    // Moderate saturation between 36% and 52% for a refined, non-garish premium appearance
    const clampedS = Math.min(Math.max(sat, 36), 52)
    // Lightness kept strictly at 14% at top, 10% at bottom:
    // Balances depth so white typography and icons remain razor-sharp and legible
    const topL = 14
    const bottomL = 10

    const customBg = themeConfig.sidebarBg
    const background =
      customBg ||
      `linear-gradient(180deg, hsl(${h}, ${clampedS}%, ${topL}%) 0%, hsl(${h}, ${Math.max(
        clampedS - 6,
        26
      )}%, ${bottomL}%) 100%)`
    const borderRight = `hsla(${h}, ${clampedS}%, 28%, 0.45)`

    return {
      background,
      borderRight,
      textPrimary: '#ffffff',
      textMuted: 'rgba(255, 255, 255, 0.72)',
      cardBg: 'rgba(255, 255, 255, 0.08)',
      cardBorder: 'rgba(255, 255, 255, 0.15)',
      divider: 'rgba(255, 255, 255, 0.12)',
      hoverBg: 'rgba(255, 255, 255, 0.12)',
      activeItemGlow: `0 2px 10px ${hex}40`,
    }
  }, [themeConfig.accentColor, themeConfig.sidebarBg])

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

  // Auto-expand group containing current route by default
  useEffect(() => {
    const cleanPath = pathname.split(/[?#]/)[0]
    for (const grp of NAV_GROUPS) {
      const containsRoute = grp.items.some((it) => it.href.split(/[?#]/)[0] === cleanPath)
      if (containsRoute) {
        setOpenGroups((prev) => {
          if (prev[grp.id]) return prev
          const next = { ...prev, [grp.id]: true }
          try {
            localStorage.setItem('gurukul_owner_open_groups', JSON.stringify(next))
          } catch {}
          return next
        })
        break
      }
    }
  }, [pathname])

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] }
      try {
        localStorage.setItem('gurukul_owner_open_groups', JSON.stringify(next))
      } catch {}
      return next
    })
  }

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

  // Determine user team role: 'owner' | 'manager' | 'staff' | 'viewer'
  const userRole = (owner.role === 'school_owner' ? (owner as unknown as { teamRole?: string }).teamRole || 'owner' : owner.role).toLowerCase()

  // Filter groups according to user team role
  const visibleGroups = NAV_GROUPS.filter((g) => {
    if (!g.allowedRoles) return true
    if (userRole === 'owner') return true
    if (userRole === 'manager' && g.id === 'billing') return false
    if (userRole === 'staff') return g.id === 'leads'
    if (userRole === 'viewer') return ['profile', 'insights', 'approvals'].includes(g.id)
    return true
  })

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

      {/* Sidebar with pinned header, independently scrolling nav, and pinned bottom Settings block */}
      <aside
        style={{
          background: sidebarTheme.background,
          borderColor: sidebarTheme.borderRight,
        }}
        className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex transform flex-col overflow-hidden text-white transition-all duration-300 ease-in-out md:sticky md:top-0 md:h-screen md:translate-x-0 border-r ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'md:w-[72px] p-2.5' : 'md:w-72 p-4'}`}
      >
        {/* Top Pinned Block 1: Brand & Sidebar Collapse Toggle */}
        <div className="shrink-0 mb-3">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-3 px-1 py-1">
              <Link href="/owner/dashboard" className="min-w-0 transition hover:opacity-90">
                <p className="text-base font-bold text-white tracking-tight truncate">GurukulGateway</p>
                <p className="text-[11px] truncate font-medium" style={{ color: sidebarTheme.textMuted }}>
                  School Owner Portal
                </p>
              </Link>
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                style={{
                  backgroundColor: sidebarTheme.cardBg,
                  borderColor: sidebarTheme.cardBorder,
                  color: sidebarTheme.textPrimary,
                }}
                className="hidden md:grid h-7 w-7 shrink-0 place-items-center rounded-lg border hover:bg-white/20 transition cursor-pointer"
              >
                <IconChevronsLeft className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect()
                  setHoveredNav({ label: 'Expand sidebar', top: rect.top + rect.height / 2 })
                }}
                onMouseLeave={() => setHoveredNav(null)}
                style={{
                  backgroundColor: sidebarTheme.cardBg,
                  borderColor: sidebarTheme.cardBorder,
                  color: sidebarTheme.textPrimary,
                }}
                className="hidden md:grid h-10 w-10 shrink-0 place-items-center rounded-xl border hover:bg-white/20 transition cursor-pointer"
              >
                <IconChevronsRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        {/* Top Pinned Block 2: School Switcher (Dropdown of owner's schools) */}
        {!collapsed ? (
          <div
            style={{
              backgroundColor: sidebarTheme.cardBg,
              borderColor: sidebarTheme.cardBorder,
            }}
            className="shrink-0 mb-3 rounded-xl border p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider">
              <span style={{ color: sidebarTheme.textMuted }}>Active Institution</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[8.5px] font-bold uppercase tracking-wider ${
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

            {schools.length > 1 ? (
              <div className="relative">
                <select
                  value={activeSchoolId || primarySchool?.id || ''}
                  onChange={(e) => setActiveSchoolId(Number(e.target.value))}
                  style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.45)',
                    borderColor: sidebarTheme.cardBorder,
                    color: '#ffffff',
                  }}
                  className="w-full appearance-none rounded-lg border px-2.5 py-1.5 pr-7 text-xs font-bold outline-none focus:border-blue-400 cursor-pointer"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300" />
              </div>
            ) : (
              <p className="text-xs font-bold text-white truncate py-0.5">
                {primarySchool?.name || owner.institutionName || 'Your School'}
              </p>
            )}

            {schoolPublicUrl && (
              <div
                style={{ borderColor: sidebarTheme.divider }}
                className="flex items-center justify-between text-[10.5px] pt-1 border-t"
              >
                <Link
                  href={schoolPublicUrl}
                  target="_blank"
                  className="text-blue-300 font-semibold hover:underline inline-flex items-center gap-1"
                >
                  View live profile ↗
                </Link>
                <span style={{ color: sidebarTheme.textMuted }} className="text-[9.5px]">
                  {sub.plan.name}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              backgroundColor: sidebarTheme.cardBg,
              borderColor: sidebarTheme.cardBorder,
            }}
            className="shrink-0 mb-3 rounded-lg border p-2 text-center"
            title={`${primarySchool?.name || 'Your School'} (${schoolStatus})`}
          >
            <span
              className={`inline-block size-2.5 rounded-full ${
                schoolStatus === 'approved'
                  ? 'bg-emerald-400'
                  : schoolStatus === 'rejected'
                  ? 'bg-rose-400'
                  : 'bg-amber-400'
              }`}
            />
          </div>
        )}

        {/* Top Pinned Block 3: Dashboard & School Profile links */}
        <div className="shrink-0 mb-2 space-y-1">
          {(() => {
            const active = isNavItemActive('/owner/dashboard')
            return (
              <Link
                href="/owner/dashboard"
                onClick={() => handleNavClick('/owner/dashboard')}
                style={{
                  backgroundColor: active ? themeConfig.accentColor : undefined,
                  boxShadow: active ? sidebarTheme.activeItemGlow : undefined,
                }}
                className={`flex items-center rounded-xl font-medium transition ${
                  collapsed ? 'h-10 w-10 justify-center mx-auto' : 'gap-2.5 px-3 py-2 w-full text-xs'
                } ${
                  active
                    ? 'font-bold text-white shadow-xs'
                    : 'text-white/90 hover:bg-white/12 hover:text-white'
                }`}
              >
                <IconDashboard className={`${collapsed ? 'h-5 w-5' : 'h-4 w-4'} shrink-0`} />
                {!collapsed && <span className="font-bold">Dashboard</span>}
              </Link>
            )
          })()}

          {(() => {
            const active = isNavItemActive('/owner/profile')
            return (
              <Link
                href="/owner/profile"
                onClick={() => handleNavClick('/owner/profile')}
                style={{
                  backgroundColor: active ? themeConfig.accentColor : undefined,
                  boxShadow: active ? sidebarTheme.activeItemGlow : undefined,
                }}
                className={`flex items-center rounded-xl font-medium transition ${
                  collapsed ? 'h-10 w-10 justify-center mx-auto' : 'gap-2.5 px-3 py-2 w-full text-xs'
                } ${
                  active
                    ? 'font-bold text-white shadow-xs'
                    : 'text-white/90 hover:bg-white/12 hover:text-white'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <IconSchool className={`${collapsed ? 'h-5 w-5' : 'h-4 w-4'} shrink-0`} />
                  {collapsed && (
                    <span className="absolute -bottom-0.5 -right-1 size-1.5 rounded-full bg-amber-400 ring-1 ring-slate-900" />
                  )}
                </div>
                {!collapsed && (
                  <div className="flex items-center justify-between flex-1 min-w-0">
                    <span className="font-bold truncate">School profile</span>
                    <span className="rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 text-[8.5px] font-bold uppercase tracking-wide">
                      approval
                    </span>
                  </div>
                )}
              </Link>
            )
          })()}
        </div>

        {/* Middle Navigation: Scrolls independently (overflow-y-auto, min-h-0) */}
        <nav className={`ad-scroll flex-1 min-h-0 overflow-y-auto space-y-3.5 ${collapsed ? 'px-0.5' : 'pr-1'} text-xs`}>
          {visibleGroups.map((grp) => {
            const isOpen = Boolean(openGroups[grp.id])
            const hasActiveRoute = grp.items.some((it) => {
              const cleanHref = it.href.split(/[?#]/)[0]
              return pathname === cleanHref || pathname.startsWith(cleanHref + '/')
            })

            return (
              <div key={grp.id} className="space-y-1">
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(grp.id)}
                    aria-expanded={isOpen}
                    style={{ color: sidebarTheme.textMuted }}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider hover:text-white transition cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <span>{grp.title}</span>
                      {hasActiveRoute && (
                        <span className="size-1.5 rounded-full bg-blue-400" />
                      )}
                    </span>
                    <span className="text-[10px]">
                      {isOpen ? '▾' : '▸'}
                    </span>
                  </button>
                ) : (
                  <div style={{ backgroundColor: sidebarTheme.divider }} className="my-1.5 h-px" />
                )}

                {(isOpen || collapsed) && (
                  <ul className="space-y-0.5">
                    {grp.items.map((item) => {
                      const active = isNavItemActive(item.href)
                      const ItemIcon = item.Icon

                      return (
                        <li key={item.href} className="relative group/item flex justify-center">
                          <Link
                            href={item.href}
                            onClick={() => handleNavClick(item.href)}
                            aria-label={item.label}
                            title={item.label}
                            onMouseEnter={(e) => {
                              if (collapsed) {
                                const rect = e.currentTarget.getBoundingClientRect()
                                setHoveredNav({
                                   label: item.label,
                                   badge: item.badge,
                                   tag: item.tag,
                                   top: rect.top + rect.height / 2,
                                 })
                              }
                            }}
                            onMouseLeave={() => setHoveredNav(null)}
                            style={{
                              backgroundColor: active ? themeConfig.accentColor : undefined,
                              boxShadow: active ? sidebarTheme.activeItemGlow : undefined,
                            }}
                            className={`flex items-center rounded-xl font-medium transition ${
                              collapsed ? 'h-10 w-10 justify-center' : 'gap-2.5 px-3 py-1.5 w-full text-[11.5px]'
                            } ${
                              active
                                ? 'font-bold text-white shadow-xs'
                                : 'text-white/90 hover:bg-white/12 hover:text-white'
                            }`}
                          >
                            <div className="relative flex items-center justify-center">
                              <ItemIcon className={`${collapsed ? 'h-5 w-5' : 'h-4 w-4'} shrink-0 opacity-90`} />
                              {collapsed && item.badge && (
                                <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-blue-400 ring-2 ring-slate-900" />
                              )}
                              {collapsed && item.tag === 'approval' && (
                                <span className="absolute -bottom-0.5 -right-1 size-1.5 rounded-full bg-amber-400 ring-1 ring-slate-900" />
                              )}
                              {collapsed && item.tag === 'instant' && (
                                <span className="absolute -bottom-0.5 -right-1 size-1.5 rounded-full bg-emerald-400 ring-1 ring-slate-900" />
                              )}
                            </div>

                            {!collapsed && (
                              <>
                                <span className="truncate flex-1">{item.label}</span>
                                {item.href === '/owner/approvals' && pendingApprovalCount > 0 && (
                                  <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[0.6rem] font-bold text-white shadow-2xs">
                                    {pendingApprovalCount}
                                  </span>
                                )}
                                {item.badge && (
                                  <span className="rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/40 px-1.5 py-0.2 text-[9px] font-bold">
                                    {item.badge}
                                  </span>
                                )}
                                {item.tag === 'approval' && (
                                  <span className="rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 text-[8.5px] font-bold uppercase tracking-wide">
                                    approval
                                  </span>
                                )}
                                {item.tag === 'instant' && (
                                  <span className="rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 text-[8.5px] font-bold uppercase tracking-wide">
                                    instant
                                  </span>
                                )}
                              </>
                            )}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </nav>

        {/* Bottom Pinned Block 4: Settings (Collapsible Dropdown, separated by divider) */}
        <div style={{ borderColor: sidebarTheme.divider }} className="shrink-0 pt-2 mt-2 border-t space-y-1">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => toggleGroup('settings')}
              aria-expanded={Boolean(openGroups['settings'])}
              style={{ color: sidebarTheme.textMuted }}
              className="w-full flex items-center justify-between px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider hover:text-white transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <IconSettings className="h-3 w-3 opacity-80" />
                <span>Settings</span>
                {PINNED_SETTINGS_ITEMS.some((it) => pathname === it.href.split(/[?#]/)[0]) && (
                  <span className="size-1.5 rounded-full bg-blue-400" />
                )}
              </span>
              <span className="text-[10px]">
                {openGroups['settings'] ? '▾' : '▸'}
              </span>
            </button>
          ) : (
            <div style={{ backgroundColor: sidebarTheme.divider }} className="my-1 h-px" />
          )}

          {(openGroups['settings'] || collapsed) && (
            <ul className="space-y-0.5 text-xs max-h-52 overflow-y-auto ad-scroll pr-0.5">
              {PINNED_SETTINGS_ITEMS.map((item) => {
                const active = isNavItemActive(item.href)
                const ItemIcon = item.Icon

                return (
                  <li key={item.href} className="relative group/item flex justify-center">
                    <Link
                      href={item.href}
                      onClick={() => handleNavClick(item.href)}
                      aria-label={item.label}
                      title={item.label}
                      onMouseEnter={(e) => {
                        if (collapsed) {
                          const rect = e.currentTarget.getBoundingClientRect()
                          setHoveredNav({
                            label: item.label,
                            badge: undefined,
                            tag: item.tag,
                            top: rect.top + rect.height / 2,
                          })
                        }
                      }}
                      onMouseLeave={() => setHoveredNav(null)}
                      style={{
                        backgroundColor: active ? themeConfig.accentColor : undefined,
                        boxShadow: active ? sidebarTheme.activeItemGlow : undefined,
                      }}
                      className={`flex items-center rounded-xl font-medium transition ${
                        collapsed ? 'h-9 w-9 justify-center' : 'gap-2.5 px-3 py-1.5 w-full text-[11px]'
                      } ${
                        active
                          ? 'font-bold text-white shadow-xs'
                          : 'text-white/90 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <ItemIcon className={`${collapsed ? 'h-4.5 w-4.5' : 'h-3.5 w-3.5'} shrink-0 opacity-85`} />
                        {collapsed && item.tag === 'instant' && (
                          <span className="absolute -bottom-0.5 -right-1 size-1.5 rounded-full bg-emerald-400" />
                        )}
                      </div>

                      {!collapsed && (
                        <>
                          <span className="truncate flex-1">{item.label}</span>
                          {item.tag === 'instant' && (
                            <span className="rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1 py-0.1 text-[8px] font-bold uppercase tracking-wide">
                              instant
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Bottom Pinned Block 5: User Sign Out Footer */}
        <div
          style={{ borderColor: sidebarTheme.divider }}
          className={`shrink-0 mt-2 pt-2 border-t flex items-center ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!collapsed && (
            <div className="truncate min-w-0 pr-2">
              <p className="text-[11px] font-bold text-white truncate">
                {[owner.firstName, owner.lastName].filter(Boolean).join(' ') || owner.email}
              </p>
              <p className="text-[9.5px] truncate" style={{ color: sidebarTheme.textMuted }}>
                {owner.email}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            style={{ color: sidebarTheme.textMuted }}
            className="p-1.5 rounded-lg hover:text-white hover:bg-white/12 transition cursor-pointer"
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

      {/* Floating Hover Name Tooltip (Only for collapsed icon sidebar) */}
      {hoveredNav && collapsed && (
        <div
          style={{ top: hoveredNav.top }}
          className="fixed left-[76px] -translate-y-1/2 z-[9999] pointer-events-none flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xl ring-1 ring-white/20 whitespace-nowrap animate-in fade-in duration-75 select-none"
        >
          <span>{hoveredNav.label}</span>
          {hoveredNav.badge && (
            <span className="rounded-full bg-blue-500 px-1.5 py-0.2 text-[9px] font-bold text-white">
              {hoveredNav.badge}
            </span>
          )}
          {hoveredNav.tag === 'approval' && (
            <span className="rounded bg-amber-500/30 text-amber-300 px-1.5 py-0.2 text-[8px] font-bold uppercase">
              approval
            </span>
          )}
          {hoveredNav.tag === 'instant' && (
            <span className="rounded bg-emerald-500/30 text-emerald-300 px-1.5 py-0.2 text-[8px] font-bold uppercase">
              instant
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
