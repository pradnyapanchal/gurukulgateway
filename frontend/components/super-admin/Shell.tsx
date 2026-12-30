'use client'

import Link from 'next/link'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'

import PageLoader from '@/components/ui/Loading'

import { api, type Stats } from '@/lib/admin-api'
import { getThemeById, applyThemeToDom } from '@/lib/admin-theme'

import { IconBell, IconClipboard, IconClock, IconDashboard, IconFileText, IconInfo, IconLayers, IconLogout, IconMenu, IconPalette, IconPhoto, IconSchool, IconSearch, IconSettings, IconShield, IconStar, IconUpload, IconUsers, IconChevronsLeft, IconChevronsRight } from '@/components/admin/icons'
import DirectPortalLoginModal from './DirectPortalLoginModal'
import NotificationBell from '@/components/ui/NotificationBell'

export type SaUser = { id: string; firstName: string; lastName: string; email: string; role: 'admin'; permissions?: string[]; staffRoleLabel?: string; isSuperRoot?: boolean; lastLoginAt: string | null; idleMinutes: number }

type Counts = {
  pendingRegistrations: number
  pendingSubmissions: number
  pendingPhotos: number
  newEnquiries: number
  pendingOwners?: number
  pendingEdits?: number
  pendingReviews?: number
}

type NavItem = { href: string; label: string; Icon: ComponentType<{ className?: string }>; count?: keyof Counts }

export type NavGroup = {
  id: string
  title: string
  items: ReadonlyArray<NavItem>
  defaultOpen?: boolean
}

function LiveClockWidget({
  collapsed,
  onHover,
  onLeave,
}: {
  collapsed: boolean
  onHover: (label: string, top: number) => void
  onLeave: () => void
}) {
  const [clockTime, setClockTime] = useState('')
  const [clockDate, setClockDate] = useState('')

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setClockTime(now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }))
      setClockDate(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }))
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      className="rounded-xl border border-white/10 bg-white/5 p-2 backdrop-blur-xs flex items-center justify-center cursor-default"
      title={`${clockTime} — ${clockDate}`}
      onMouseEnter={(e) => {
        if (collapsed) {
          const rect = e.currentTarget.getBoundingClientRect()
          onHover(`${clockTime} (IST)`, rect.top + rect.height / 2)
        }
      }}
      onMouseLeave={onLeave}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-white">
        <IconClock className="h-5 w-5" />
      </span>
      {!collapsed && (
        <div className="min-w-0 flex-1 leading-tight ml-3">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <p className="font-mono text-xs font-bold text-white tabular-nums tracking-wide">
              {clockTime || '--:--:--'}
            </p>
          </div>
          <p className="truncate text-[0.68rem] text-white/60 mt-0.5">
            {clockDate || 'Local time'}
          </p>
        </div>
      )}
    </div>
  )
}

const GROUPS: ReadonlyArray<NavGroup> = [
  {
    id: 'overview',
    title: 'Dashboard & Activity History',
    defaultOpen: true,
    items: [
      { href: '/super-admin', label: 'Overview & Dashboard', Icon: IconDashboard },
      { href: '/super-admin/notifications', label: 'Notification History', Icon: IconBell },
      { href: '/super-admin/audit', label: 'Change History & Revert', Icon: IconFileText },
    ],
  },
  {
    id: 'leads',
    title: 'Students, Enquiries & Counselling',
    defaultOpen: true,
    items: [
      { href: '/super-admin/enquiries', label: 'All Parent Enquiries', Icon: IconBell, count: 'newEnquiries' },
      { href: '/super-admin/leads', label: 'Profile Counselling Leads (Paid / Unpaid)', Icon: IconUsers },
      { href: '/super-admin/bdm-leads', label: 'BDM Outreach Leads', Icon: IconUsers },
      { href: '/super-admin/counsellor-leads', label: 'Counsellor Desk Leads', Icon: IconUsers },
      { href: '/super-admin/users', label: 'Registered Parents & Students', Icon: IconUsers },
      { href: '/super-admin/support', label: 'Support Tickets', Icon: IconInfo },
      { href: '/super-admin/admissions', label: 'Admission Applications', Icon: IconClipboard },
      { href: '/super-admin/admission-dates', label: 'Admission Dates Directory', Icon: IconClock },
    ],
  },
  {
    id: 'approvals',
    title: 'School Profile Owners & Approvals',
    defaultOpen: true,
    items: [
      { href: '/super-admin/owners', label: 'School Profile Owners & Plans', Icon: IconUsers },
      { href: '/super-admin/school-registrations', label: 'Registration & Claim Approvals', Icon: IconClipboard, count: 'pendingRegistrations' },
      { href: '/super-admin/submissions', label: 'Approval Inbox (All)', Icon: IconClipboard, count: 'pendingSubmissions' },
      { href: '/super-admin/submissions?tab=submissions', label: 'School Profile Submissions', Icon: IconSchool, count: 'pendingSubmissions' },
      { href: '/super-admin/submissions?tab=edits', label: 'Profile Data Changes', Icon: IconFileText, count: 'pendingEdits' },
      { href: '/super-admin/review-queue', label: 'Profile Data Review Queue', Icon: IconInfo },
      { href: '/super-admin/photos', label: 'Photos & Media Approvals', Icon: IconPhoto, count: 'pendingPhotos' },
      { href: '/super-admin/reviews?section=reviews', label: 'Manage Parent Reviews', Icon: IconStar, count: 'pendingReviews' },
    ],
  },
  {
    id: 'directory',
    title: 'Schools Directory',
    items: [
      { href: '/super-admin/schools', label: 'Schools Directory (Boarding, Day & Play)', Icon: IconSchool },
      { href: '/super-admin/all-schools', label: 'All School Data (Incl. Hidden)', Icon: IconLayers },
      { href: '/super-admin/rank-schools', label: 'Rank Schools', Icon: IconStar },
      { href: '/super-admin/duplicates', label: 'Duplicates Manager', Icon: IconSearch },
    ],
  },
  {
    id: 'email-studio',
    title: 'Email Studio & Gmail SMTP',
    items: [
      { href: '/super-admin/email-templates', label: 'Email Templates, Gmail SMTP & DNS', Icon: IconFileText },
      { href: '/super-admin/broadcast', label: 'School Profile Owner Campaigns', Icon: IconBell },
      { href: '/super-admin/notification-settings', label: 'Notification & Bell Controls', Icon: IconBell },
    ],
  },
  {
    id: 'billing',
    title: 'Plans, Billing & Staff',
    items: [
      { href: '/super-admin/plans', label: 'Subscription Plans', Icon: IconStar },
      { href: '/super-admin/plan-settings', label: 'Plan Quotas & Feature Rules', Icon: IconSettings },
      { href: '/super-admin/subscriptions', label: 'Active Subscriptions', Icon: IconStar },
      { href: '/super-admin/payments', label: 'Payments & Transactions', Icon: IconClipboard },
      { href: '/super-admin/invoices', label: 'Coupons & Invoices', Icon: IconFileText },
      { href: '/super-admin/staff', label: 'Staff Roles & Permissions', Icon: IconUsers },
      { href: '/super-admin/institutions', label: 'Admin Users & Roles', Icon: IconUsers },
    ],
  },
  {
    id: 'seo-content',
    title: 'SEO, Blogs & Site Content',
    items: [
      { href: '/super-admin/landing-pages', label: 'Listing & Landing Page SEO Content', Icon: IconLayers },
      { href: '/super-admin/listing-guide', label: 'Listing Guide & Contact Numbers', Icon: IconFileText },
      { href: '/super-admin/seo', label: 'School Meta & URL SEO', Icon: IconSearch },
      { href: '/super-admin/seo-health', label: 'SEO Health & CWV Suite', Icon: IconSearch },
      { href: '/super-admin/top-schools', label: 'Top Schools & Curated Lists', Icon: IconStar },
      { href: '/super-admin/reviews?section=featured', label: 'Featured Schools', Icon: IconStar },
      { href: '/super-admin/reviews?section=counts', label: 'Featured Views & Counts', Icon: IconLayers },
      { href: '/super-admin/reviews?section=history', label: 'Featured History & Revert', Icon: IconClipboard },
      { href: '/super-admin/placements', label: 'Featured Placements', Icon: IconStar },
      { href: '/super-admin/news-desk', label: 'Blogs & News Desk', Icon: IconFileText },
      { href: '/super-admin/our-story', label: 'Our Story & Wallpaper', Icon: IconFileText },
      { href: '/super-admin/why-us', label: 'Videos & Parent Stories', Icon: IconStar },
      { href: '/super-admin/videos', label: 'School Video Showcase', Icon: IconPhoto },
      { href: '/super-admin/results', label: 'Board Results Moderator', Icon: IconClipboard },
      { href: '/super-admin/admission-process', label: 'Admission Process Steps', Icon: IconLayers },
      { href: '/super-admin/faqs', label: 'FAQs Manager', Icon: IconClipboard },
      { href: '/super-admin/pages', label: 'Legal Pages (Privacy, Terms & Refund)', Icon: IconFileText },
      { href: '/super-admin/careers', label: 'Careers & Hiring', Icon: IconFileText },
    ],
  },
  {
    id: 'site-settings',
    title: 'Platform Appearance & Security',
    items: [
      { href: '/super-admin/homepage-brand', label: 'Website Studio (Brand & Theme)', Icon: IconPalette },
      { href: '/super-admin/appearance', label: 'Admin Appearance & Themes', Icon: IconPalette },
      { href: '/super-admin/category-contacts', label: 'Category Helpline Contacts', Icon: IconBell },
      { href: '/super-admin/fee-tiers', label: 'Fee Tiers (Low / Average / Elite)', Icon: IconSettings },
      { href: '/super-admin/watermark', label: 'Watermark Studio', Icon: IconPhoto },
      { href: '/super-admin/media', label: 'Photo Library', Icon: IconPhoto },
      { href: '/super-admin/settings', label: 'Platform Controls & Limits', Icon: IconSettings },
      { href: '/super-admin/home-sections', label: 'Locations & Home Sections', Icon: IconLayers },
      { href: '/super-admin/register-prompt', label: 'Entry Popup & Register Prompt', Icon: IconBell },
      { href: '/super-admin/security', label: 'Security & Audit', Icon: IconShield },
      { href: '/super-admin/account', label: 'Super Admin Account & System Health', Icon: IconClock },
      { href: '/super-admin/import', label: 'Exports & Imports', Icon: IconUpload },
    ],
  },
]

const TITLES = new Map<string, string>(
  GROUPS.flatMap((g) => g.items.map((i) => [i.href.split('?')[0] ?? i.href, i.label] as const))
)

const titleFor = (path: string) => {
  const cleanPath = path.split('?')[0] ?? path
  const match = TITLES.get(cleanPath)
  if (match) return match
  const matches = [...TITLES.entries()].filter(([h]) => h !== '/super-admin' && cleanPath.startsWith(h))
  matches.sort((a, b) => b[0].length - a[0].length)
  return matches[0]?.[1] ?? 'Super admin'
}



/** Gate + layout for every /super-admin page. The real protection is on the server; this only avoids showing an empty shell. */

export default function SuperAdminShell({ children }: Readonly<{ children: ReactNode }>) {

  const path = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [me, setMe] = useState<SaUser | null>(null)

  const [counts, setCounts] = useState<Counts>({ pendingRegistrations: 0, pendingSubmissions: 0, pendingPhotos: 0, newEnquiries: 0 })

  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [hoveredNav, setHoveredNav] = useState<{ label: string; count?: number; top: number } | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    approvals: true,
    'site-settings': true,
  })

  // When path changes, auto-expand the active section group
  useEffect(() => {
    const activeGroup = GROUPS.find((g) =>
      g.items.some((item) => (item.href === '/super-admin' ? path === item.href : path.startsWith(item.href.split('?')[0] ?? item.href)))
    )
    if (activeGroup) {
      setExpandedGroups((prev) => ({
        ...prev,
        [activeGroup.id]: true,
      }))
    }
  }, [path])

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('gurukul_superadmin_sidebar_collapsed', String(next))
      } catch {}
      return next
    })
  }

  const [theme, setTheme] = useState<string>('executive-light')
  const [accent, setAccent] = useState<string>('blue')
  const [showDirectLoginModal, setShowDirectLoginModal] = useState(false)



  const isLogin = path === '/super-admin/login'

  const lastPing = useRef(0)

  const lastActive = useRef(Date.now())



  useEffect(() => {
    const applySavedCustomVars = () => {
      try {
        const savedThemeId = localStorage.getItem('gurukul_admin_theme') || 'executive-light'
        setTheme(savedThemeId)
        const savedAccent = localStorage.getItem('gurukul_admin_accent') || 'blue'
        setAccent(savedAccent)

        const root = document.documentElement
        const customFont = localStorage.getItem('gurukul_admin_font')
        if (customFont) {
          root.style.fontFamily = customFont
          root.style.setProperty('--ad-font', customFont)
          if (document.body) document.body.style.fontFamily = customFont

          const gFonts = ['Inter', 'Plus Jakarta Sans', 'DM Sans', 'Roboto', 'Outfit', 'Poppins', 'Montserrat', 'Space Grotesk', 'Nunito', 'Source Serif 4', 'Playfair Display', 'Lora', 'Merriweather', 'Cinzel', 'Fira Code']
          const found = gFonts.find((gf) => customFont.includes(gf))
          if (found) {
            const id = `gfont-${found.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
            if (!document.getElementById(id)) {
              const link = document.createElement('link')
              link.id = id
              link.rel = 'stylesheet'
              link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(found)}:wght@400;500;600;700;800&display=swap`
              document.head.appendChild(link)
            }
          }
        }

        const customBg = localStorage.getItem('gurukul_admin_custom_bg') || undefined
        const customCard = localStorage.getItem('gurukul_admin_custom_card') || undefined
        const customInk = localStorage.getItem('gurukul_admin_custom_ink') || undefined
        const customLine = localStorage.getItem('gurukul_admin_custom_line') || undefined
        const customPrimary = localStorage.getItem('gurukul_admin_custom_primary') || undefined

        const themeObj = getThemeById(savedThemeId)
        applyThemeToDom(themeObj, {
          bg: customBg,
          card: customCard,
          ink: customInk,
          line: customLine,
          primary: customPrimary,
        })
      } catch {}
    }

    applySavedCustomVars()

    const syncTheme = () => {
      applySavedCustomVars()
    }

    window.addEventListener('storage', syncTheme)

    window.addEventListener('admin-theme-changed', syncTheme)

    return () => {

      window.removeEventListener('storage', syncTheme)

      window.removeEventListener('admin-theme-changed', syncTheme)

    }

  }, [])



  useEffect(() => {

    if (isLogin) return

    api<{ data: SaUser }>('/super-admin/me').then((r) => setMe(r.data)).catch(() => router.replace('/super-admin/login'))

  }, [isLogin, router])

  useEffect(() => {
    if (!me) return
    api<{ data: { theme: string; accent: string } }>('/super-admin/account/preferences')
      .then((r) => {
        if (r.data?.theme) {
          setTheme(r.data.theme)
          try {
            localStorage.setItem('gurukul_admin_theme', r.data.theme)
            document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', r.data.theme))
          } catch {}
        }
        if (r.data?.accent) {
          setAccent(r.data.accent)
          try {
            localStorage.setItem('gurukul_admin_accent', r.data.accent)
            document.querySelectorAll('[data-admin-accent]').forEach((el) => el.setAttribute('data-admin-accent', r.data.accent))
          } catch {}
        }
      })
      .catch(() => null)
  }, [me])



  useEffect(() => {
    if (!me) return
    api<{ data: Stats }>('/admin/stats').then((r) => {
      let localEdits = 0
      try {
        const edits = JSON.parse(localStorage.getItem('gurukul_pending_approvals_v2') || '[]')
        localEdits = Array.isArray(edits) ? edits.filter((e: any) => e.status === 'pending').length : 0
      } catch {}

      setCounts({
        pendingRegistrations: r.data.pendingRegistrations ?? 0,
        pendingSubmissions: (r.data.pendingSubmissions ?? 0) + localEdits,
        pendingPhotos: r.data.pendingPhotos ?? 0,
        newEnquiries: r.data.newEnquiries ?? 0,
        pendingEdits: (r.data.pendingSubmissions ?? 0) + localEdits,
        pendingReviews: 0,
      })
    }).catch(() => null)
  }, [me, path])



  const logout = useCallback(async (reason?: string) => {
    setMe(null)
    await api('/super-admin/logout', 'POST').catch(() => null)
    router.replace(`/super-admin/login${reason ? `?${reason}=1` : ''}`)
  }, [router])



  // Inactivity sign-out. Activity keeps the server session alive (a tiny request at most every 4 minutes);

  // with no activity for `idleMinutes` the browser signs out and the server cookie expires on its own.

  useEffect(() => {
    if (isLogin || !me) return undefined

    const idleMs = me.idleMinutes * 60_000

    const touch = () => {

      lastActive.current = Date.now()

      if (Date.now() - lastPing.current > 240_000) { lastPing.current = Date.now(); api('/super-admin/me').catch(() => null) }

    }

    const events = ['pointerdown', 'keydown', 'scroll'] as const

    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))

    const timer = setInterval(() => { if (Date.now() - lastActive.current > idleMs) void logout('idle') }, 15_000)

    return () => { events.forEach((e) => window.removeEventListener(e, touch)); clearInterval(timer) }

  }, [me, logout])



  if (isLogin) return <div className="admin-surface min-h-screen">{children}</div>

  if (!me) return <div className="admin-surface"><PageLoader label="Checking your session" minHeight="100vh" /></div>



  return (

    <div className="admin-surface min-h-screen md:flex" data-admin-theme={theme} data-admin-accent={accent}>

      {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-[#0f1b3d]/40 md:hidden" onClick={() => setOpen(false)} />}

      <aside className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex transform flex-col overflow-hidden text-white transition-all duration-200 ease-in-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'md:w-[72px] p-3' : 'w-[272px] md:w-[272px] p-4'}`}>

        {/* Brand header & collapse toggle (No logo images) */}
        {!collapsed ? (
          <div className="mb-6 flex shrink-0 items-center justify-between gap-3 px-1">
            <Link href="/super-admin" className="min-w-0 transition hover:opacity-90">
              <p className="text-base font-bold truncate text-white tracking-tight">GurukulGateway</p>
              <p className="text-[11px] text-white/60 truncate font-medium">Super Admin</p>
            </Link>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden md:grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition cursor-pointer"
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

        <nav aria-label="Main navigation" className={`flex-1 space-y-3 overflow-y-auto ${collapsed ? "no-scrollbar px-1" : "ad-scroll pr-1"}`}>

          {GROUPS.map((g, gIdx) => {
            const perms = me?.permissions || []
            const filteredItems = !me?.isSuperRoot && perms.length > 0 && !perms.includes('*')
              ? g.items.filter((it) => perms.includes(it.href) || perms.includes(it.href.split('?')[0] || it.href))
              : g.items
            if (!filteredItems.length) return null
            const groupCountTotal = filteredItems.reduce((acc, item) => acc + (item.count ? (counts[item.count] ?? 0) : 0), 0)
            const isGroupOpen = Boolean(expandedGroups[g.id])

            return (
              <div key={g.id || g.title} className="space-y-1">
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(g.id)}
                    className="sticky top-0 z-10 w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0d1c44]/95 backdrop-blur-xs text-[0.68rem] font-bold uppercase tracking-[0.12em] text-white/60 hover:text-white transition cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 leading-snug">
                      <span>{g.title}</span>
                      {groupCountTotal > 0 && (
                        <span className="rounded-full bg-(--ad-rose) px-1.5 py-0.2 text-[9px] font-bold text-white shadow-2xs">
                          {groupCountTotal}
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-white/40">
                      {isGroupOpen ? '▾' : '▸'}
                    </span>
                  </button>
                ) : (
                  gIdx > 0 && <div className="my-2 h-px bg-white/10" />
                )}

                {(isGroupOpen || collapsed) && (
                  <div className="space-y-1 pl-0.5">
                    {filteredItems.map(({ href, label, Icon, count }) => {
                      const cleanHref = href.split('?')[0] || ''
                      const currentTab = searchParams?.get('tab') || ''
                      let active = false

                      if (href === '/super-admin') {
                        active = path === '/super-admin'
                      } else if (href === '/super-admin/submissions') {
                        // Approval inbox: ONLY active when on /super-admin/submissions AND tab is NOT submissions AND tab is NOT edits
                        active = path === '/super-admin/submissions' && (!currentTab || currentTab === 'inbox' || currentTab === 'all')
                      } else if (href === '/super-admin/submissions?tab=submissions') {
                        // School submissions: ONLY active when on /super-admin/submissions AND tab === 'submissions'
                        active = path === '/super-admin/submissions' && currentTab === 'submissions'
                      } else if (href === '/super-admin/submissions?tab=edits') {
                        // Profile changes: ONLY active when on /super-admin/submissions AND tab === 'edits'
                        active = path === '/super-admin/submissions' && currentTab === 'edits'
                      } else if (href === '/super-admin/reviews?section=counts') {
                        const currentSec = searchParams?.get('section') || ''
                        active = path === '/super-admin/reviews' && currentSec === 'counts'
                      } else if (href === '/super-admin/reviews?section=reviews') {
                        const currentSec = searchParams?.get('section') || ''
                        active = path === '/super-admin/reviews' && currentSec !== 'counts'
                      } else if (href.includes('?')) {
                        const currentSearch = searchParams?.toString()
                        const currentFull = currentSearch ? `${path}?${currentSearch}` : path
                        active = currentFull === href
                      } else {
                        active = path === cleanHref || (path.startsWith(cleanHref + '/') && cleanHref !== '/super-admin')
                      }
                      const n = count ? (counts[count] ?? 0) : 0

                      return (
                        <div key={href} className="relative group/item flex justify-center">
                          <Link
                            href={href}
                            onClick={() => { setOpen(false); setHoveredNav(null) }}
                            aria-current={active ? 'page' : undefined}
                            aria-label={label}
                            title={label}
                            onMouseEnter={(e) => {
                              if (collapsed) {
                                const rect = e.currentTarget.getBoundingClientRect()
                                setHoveredNav({ label, count: n, top: rect.top + rect.height / 2 })
                              }
                            }}
                            onMouseLeave={() => setHoveredNav(null)}
                            className={`ad-nav-link flex items-center rounded-xl text-[0.88rem] font-medium transition ${
                              collapsed ? 'h-11 w-11 justify-center' : 'gap-2.5 px-3 py-2 w-full'
                            } ${
                              active
                                ? 'bg-white/14 text-white shadow-inner font-semibold'
                                : 'text-white/70 hover:bg-white/8 hover:text-white'
                            }`}
                          >
                            <div className="relative flex items-center justify-center">
                              <Icon className={`${collapsed ? 'h-6 w-6' : 'h-4.5 w-4.5'} shrink-0`} />
                              {collapsed && n > 0 && (
                                <span className="absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full bg-(--ad-rose) ring-2 ring-slate-900" />
                              )}
                            </div>
                            {!collapsed && (
                              <>
                                <span className="flex-1 leading-snug break-words text-left">{label}</span>
                                {n > 0 && (
                                  <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-(--ad-rose) px-1 text-[0.6rem] font-bold text-white shadow-2xs">
                                    {n}
                                  </span>
                                )}
                              </>
                            )}
                          </Link>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}

        </nav>



        {/* Sidebar Normal Real-World Clock Card */}

        <div className="mt-auto shrink-0 pt-4 border-t border-white/10">

          <LiveClockWidget
            collapsed={collapsed}
            onHover={(label, top) => setHoveredNav({ label, top })}
            onLeave={() => setHoveredNav(null)}
          />

        </div>

      </aside>



      <div className="min-w-0 flex-1 transition-all duration-200">

        <header className="ad-glass sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-(--ad-line) px-3 py-2.5 md:px-5">

          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">

            <button className="rounded-xl border border-(--ad-line) p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><IconMenu className="h-5 w-5" /></button>

            <p className="text-sm sm:text-base font-bold text-(--ad-ink) truncate">{titleFor(path)}</p>

          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">

            <button
              type="button"
              onClick={() => setShowDirectLoginModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-amber-900 transition shadow-2xs cursor-pointer whitespace-nowrap"
              title="Sign in directly to any School Owner panel or Parent portal"
            >
              <span className="sm:hidden">🔑 Switch Portal</span>
              <span className="hidden sm:inline">🔑 Login as Owner / Parent</span>
            </button>

            <a href="/home" target="_blank" rel="noreferrer" className="hidden rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-2 text-sm font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 active:bg-(--ad-primary-soft)/50 active:scale-[0.98] sm:inline-block">View website ↗</a>

            <NotificationBell historyHref="/super-admin/notifications" />

            <Link href="/super-admin/account" className="flex items-center gap-2.5 rounded-2xl border border-(--ad-line) bg-(--ad-card) py-1.5 pl-1.5 pr-3 transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/20 active:bg-(--ad-primary-soft)/40 active:scale-[0.98]">

              <span className="grid h-9 w-9 place-items-center rounded-xl bg-(--ad-primary-soft) text-sm font-bold text-(--ad-primary)">{me.firstName[0]}{me.lastName[0]}</span>

              <span className="hidden leading-tight sm:block"><span className="block text-sm font-semibold text-(--ad-ink)">{me.firstName} {me.lastName}</span><span className="block text-xs text-(--ad-muted)">Super admin</span></span>

            </Link>

            <button onClick={() => void logout()} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-(--ad-card) text-(--ad-muted) transition hover:border-rose-400 hover:text-(--ad-rose) hover:bg-rose-500/10 active:bg-rose-500/20 active:scale-[0.98]"><IconLogout className="h-5 w-5" /></button>

          </div>

        </header>

        <main className="ad-fade min-w-0 overflow-x-hidden p-3 sm:p-4 md:p-5 w-full max-w-none">{children}</main>

      </div>

      {/* Floating Hover Name Tooltip (Only for Sidebar Buttons) */}
      {hoveredNav && collapsed && (
        <div
          style={{ top: hoveredNav.top }}
          className="fixed left-[76px] -translate-y-1/2 z-[9999] pointer-events-none flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xl ring-1 ring-white/20 whitespace-nowrap animate-in fade-in duration-75 select-none"
        >
          <span>{hoveredNav.label}</span>
          {typeof hoveredNav.count === 'number' && hoveredNav.count > 0 && (
            <span className="rounded-full bg-(--ad-rose) px-1.5 py-0.2 text-[10px] font-bold text-white">
              {hoveredNav.count}
            </span>
          )}
          <span className="absolute -left-1 top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-900" />
        </div>
      )}

      {/* Super Admin Direct Portal Login Modal */}
      <DirectPortalLoginModal
        isOpen={showDirectLoginModal}
        onClose={() => setShowDirectLoginModal(false)}
      />

    </div>

  )

}

