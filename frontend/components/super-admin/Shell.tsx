'use client'

import Link from 'next/link'

import { usePathname, useRouter } from 'next/navigation'

import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'

import PageLoader from '@/components/ui/Loading'

import { api, type Stats } from '@/lib/admin-api'

import { IconBell, IconClipboard, IconClock, IconDashboard, IconFileText, IconLayers, IconLogout, IconMenu, IconPalette, IconPhoto, IconSchool, IconSearch, IconSettings, IconShield, IconStar, IconUpload, IconUsers } from '@/components/admin/icons'



export type SaUser = { id: string; firstName: string; lastName: string; email: string; role: 'admin'; lastLoginAt: string | null; idleMinutes: number }

type Counts = { pendingRegistrations: number; pendingSubmissions: number; pendingPhotos: number; newEnquiries: number }

type NavItem = { href: string; label: string; Icon: ComponentType<{ className?: string }>; count?: keyof Counts }



const GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> = [

  { title: 'Overview', items: [

    { href: '/super-admin', label: 'Dashboard', Icon: IconDashboard },

    { href: '/super-admin/appearance', label: 'Appearance & Themes', Icon: IconPalette },

  ] },

  { title: 'Review Queue', items: [

    { href: '/super-admin/school-registrations', label: 'School registrations', Icon: IconClipboard, count: 'pendingRegistrations' },

    { href: '/super-admin/submissions', label: 'School submissions', Icon: IconSchool, count: 'pendingSubmissions' },

    { href: '/super-admin/photos', label: 'Photo approvals', Icon: IconPhoto, count: 'pendingPhotos' },

    { href: '/super-admin/enquiries', label: 'Parent enquiries', Icon: IconBell, count: 'newEnquiries' },

    { href: '/super-admin/admissions', label: 'Admissions', Icon: IconClipboard },

    { href: '/super-admin/support', label: 'Support tickets', Icon: IconClipboard },

  ] },

  { title: 'Website Content', items: [

    { href: '/super-admin/schools', label: 'Schools', Icon: IconSchool },

    { href: '/super-admin/import', label: 'Import from file', Icon: IconUpload },

    { href: '/super-admin/home-sections', label: 'Home sections', Icon: IconLayers },

    { href: '/super-admin/placements', label: 'Featured & pinned', Icon: IconStar },

    { href: '/super-admin/seo', label: 'SEO manager', Icon: IconSearch },

  ] },

  { title: 'People', items: [

    { href: '/super-admin/users', label: 'Users & parents', Icon: IconUsers },

    { href: '/super-admin/owners', label: 'School owners', Icon: IconUsers },

  ] },

  { title: 'System', items: [

    { href: '/super-admin/subscriptions', label: 'Subscriptions & revenue', Icon: IconStar },

    { href: '/super-admin/broadcast', label: 'Broadcast notices', Icon: IconBell },

    { href: '/super-admin/duplicates', label: 'Duplicate schools', Icon: IconSearch },

    { href: '/super-admin/settings', label: 'Site settings', Icon: IconSettings },

    { href: '/super-admin/audit', label: 'Audit log', Icon: IconFileText },

    { href: '/super-admin/security', label: 'Security & auth', Icon: IconShield },

    { href: '/super-admin/account', label: 'My account', Icon: IconUsers },

  ] },

]

const TITLES = new Map(GROUPS.flatMap((g) => g.items.map((i) => [i.href, i.label] as const)))

const titleFor = (path: string) => TITLES.get(path) ?? [...TITLES].filter(([h]) => h !== '/super-admin' && path.startsWith(h)).sort((a, b) => b[0].length - a[0].length)[0]?.[1] ?? 'Super admin'



/** Gate + layout for every /super-admin page. The real protection is on the server; this only avoids showing an empty shell. */

export default function SuperAdminShell({ children }: Readonly<{ children: ReactNode }>) {

  const path = usePathname()

  const router = useRouter()

  const [me, setMe] = useState<SaUser | null>(null)

  const [counts, setCounts] = useState<Counts>({ pendingRegistrations: 0, pendingSubmissions: 0, pendingPhotos: 0, newEnquiries: 0 })

  const [open, setOpen] = useState(false)

  const [theme, setTheme] = useState<string>('executive-light')

  const [accent, setAccent] = useState<string>('blue')

  const [clockTime, setClockTime] = useState<string>('')

  const [clockDate, setClockDate] = useState<string>('')



  const isLogin = path === '/super-admin/login'

  const lastPing = useRef(0)

  const lastActive = useRef(Date.now())



  useEffect(() => {

    try {

      const savedTheme = localStorage.getItem('gurukul_admin_theme')

      if (savedTheme) setTheme(savedTheme)

      const savedAccent = localStorage.getItem('gurukul_admin_accent')

      if (savedAccent) setAccent(savedAccent)

    } catch {}



    const syncTheme = () => {

      try {

        const savedTheme = localStorage.getItem('gurukul_admin_theme')

        if (savedTheme) setTheme(savedTheme)

        const savedAccent = localStorage.getItem('gurukul_admin_accent')

        if (savedAccent) setAccent(savedAccent)

      } catch {}

    }



    const tick = () => {

      const now = new Date()

      setClockTime(now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }))

      setClockDate(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }))

    }

    tick()

    const timer = setInterval(tick, 1000)



    window.addEventListener('storage', syncTheme)

    window.addEventListener('admin-theme-changed', syncTheme)

    return () => {

      clearInterval(timer)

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

    api<{ data: Stats }>('/admin/stats').then((r) => setCounts({

      pendingRegistrations: r.data.pendingRegistrations, pendingSubmissions: r.data.pendingSubmissions ?? 0,

      pendingPhotos: r.data.pendingPhotos ?? 0, newEnquiries: r.data.newEnquiries ?? 0 })).catch(() => null)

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

      <aside className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col overflow-hidden p-5 text-white transition md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>

        <div className="mb-6 flex shrink-0 items-center gap-3">

          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20"><IconShield className="h-6 w-6" /></span>

          <div className="leading-tight"><p className="text-lg font-bold">GurukulGateway</p><p className="text-xs text-white/60">Super admin</p></div>

        </div>

        <nav aria-label="Main navigation" className="ad-scroll flex-1 space-y-5 overflow-y-auto pr-1">

          {GROUPS.map((g) => (

            <div key={g.title}>

              <p className="mb-1.5 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/40">{g.title}</p>

              <div className="space-y-0.5">

                {g.items.map(({ href, label, Icon, count }) => {

                  const active = href === '/super-admin' ? path === href : path.startsWith(href)

                  const n = count ? counts[count] : 0

                  return (

                    <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined}

                      className={`ad-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.9rem] font-medium transition ${active ? 'bg-white/12 text-white shadow-inner font-semibold' : 'text-white/70 hover:bg-white/8 hover:text-white'}`}>

                      <Icon className="h-5 w-5" />{label}

                      {n > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1.5 text-[0.65rem] font-bold text-white">{n}</span>}

                    </Link>

                  )

                })}

              </div>

            </div>

          ))}

        </nav>



        {/* Sidebar Normal Real-World Clock Card (Matching Reference Layout) */}

        <div className="mt-auto shrink-0 pt-4 border-t border-white/10">

          <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-xs">

            <div className="flex items-center gap-3">

              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-white">

                <IconClock className="h-4 w-4" />

              </span>

              <div className="min-w-0 flex-1 leading-tight">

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

            </div>

          </div>

        </div>

      </aside>



      <div className="min-w-0 flex-1">

        <header className="ad-glass sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-(--ad-line) px-4 py-3 md:px-8">

          <div className="flex items-center gap-3">

            <button className="rounded-xl border border-(--ad-line) p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><IconMenu className="h-5 w-5" /></button>

            <p className="text-sm font-semibold text-(--ad-ink)">{titleFor(path)}</p>

          </div>

          <div className="flex items-center gap-2 sm:gap-3">

            <a href="/home" target="_blank" rel="noreferrer" className="hidden rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-2 text-sm font-medium text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 active:bg-(--ad-primary-soft)/50 active:scale-[0.98] sm:inline-block">View website ↗</a>

            <Link href="/super-admin/submissions" aria-label={`${counts.pendingSubmissions} submissions waiting for review`} className="relative grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-(--ad-card) text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/30 active:bg-(--ad-primary-soft)/50 active:scale-[0.98]">

              <IconBell className="h-5 w-5" />

              {counts.pendingSubmissions > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">{counts.pendingSubmissions}</span>}

            </Link>

            <Link href="/super-admin/account" className="flex items-center gap-2.5 rounded-2xl border border-(--ad-line) bg-(--ad-card) py-1.5 pl-1.5 pr-3 transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)/20 active:bg-(--ad-primary-soft)/40 active:scale-[0.98]">

              <span className="grid h-9 w-9 place-items-center rounded-xl bg-(--ad-primary-soft) text-sm font-bold text-(--ad-primary)">{me.firstName[0]}{me.lastName[0]}</span>

              <span className="hidden leading-tight sm:block"><span className="block text-sm font-semibold text-(--ad-ink)">{me.firstName} {me.lastName}</span><span className="block text-xs text-(--ad-muted)">Super admin</span></span>

            </Link>

            <button onClick={() => void logout()} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-(--ad-card) text-(--ad-muted) transition hover:border-rose-400 hover:text-(--ad-rose) hover:bg-rose-500/10 active:bg-rose-500/20 active:scale-[0.98]"><IconLogout className="h-5 w-5" /></button>

          </div>

        </header>

        <main className="ad-fade p-4 md:p-8">{children}</main>

      </div>

    </div>

  )

}

