'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { api, type AppUser } from '@/lib/admin-api'
import { parentApi, type Child } from '@/lib/parent-api'

interface ParentContextType {
  user: AppUser | null
  activeChild: Child | null
  children: Child[]
  basketCount: number
  refreshData: () => Promise<void>
  switchChild: (childId: string) => Promise<void>
  logout: () => Promise<void>
}

const ParentContext = createContext<ParentContextType>({
  user: null,
  activeChild: null,
  children: [],
  basketCount: 0,
  refreshData: async () => {},
  switchChild: async () => {},
  logout: async () => {},
})

export const useParent = () => useContext(ParentContext)

export default function ParentShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()

  const [user, setUser] = useState<AppUser | null>(null)
  const [childList, setChildList] = useState<Child[]>([])
  const [activeChildId, setActiveChildId] = useState<string | null>(null)
  const [basketCount, setBasketCount] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [showChildPicker, setShowChildPicker] = useState(false)
  const [showAddChildModal, setShowAddChildModal] = useState(false)
  const [notifications, setNotifications] = useState<Array<{ id: string; title: string; body: string; link?: string; readAt?: string; createdAt: string }>>([])
  const [showNotifMenu, setShowNotifMenu] = useState(false)

  const [showUserMenu, setShowUserMenu] = useState(false)

  // Add child modal state
  const [newChildName, setNewChildName] = useState('')
  const [newChildClass, setNewChildClass] = useState('Class 6')
  const [newChildGender, setNewChildGender] = useState('Co-ed')
  const [newChildBoard, setNewChildBoard] = useState('CBSE')
  const [savingChild, setSavingChild] = useState(false)

  const activeChild = childList.find((c) => c.id === activeChildId) || childList[0] || null

  const refreshData = async () => {
    try {
      const uRes = await api<{ data: AppUser }>('/auth/me')
      if (!uRes.data) {
        router.replace('/login')
        return
      }
      setUser(uRes.data)

      // Fetch children
      const chRes = await parentApi.getChildren()
      const list = chRes.data?.children || []
      setChildList(list)
      const currentActive = chRes.data?.activeChildId || (list.length > 0 ? (list[0]?.id ?? null) : null)
      setActiveChildId(currentActive)

      // Fetch basket count
      const bRes = await parentApi.getBasket(currentActive || undefined).catch(() => null)
      if (bRes) setBasketCount(bRes.data?.count || 0)

      // Fetch notifications
      const nRes = await api<{ data: any[] }>('/notifications').catch(() => null)
      if (nRes) setNotifications(nRes.data || [])
    } catch {
      router.replace('/login')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshData()
  }, [])

  const switchChild = async (childId: string) => {
    try {
      await parentApi.setActiveChild(childId)
      setActiveChildId(childId)
      setShowChildPicker(false)
      const bRes = await parentApi.getBasket(childId).catch(() => null)
      if (bRes) setBasketCount(bRes.data?.count || 0)
    } catch (e) {
      console.error('Failed to switch child', e)
    }
  }

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newChildName.trim()) return
    setSavingChild(true)
    try {
      const res = await parentApi.createChild({
        name: newChildName.trim(),
        classApplying: newChildClass,
        gender: newChildGender,
        board: newChildBoard,
        typePreference: 'boarding',
      })
      const created = res.data.child
      setChildList((prev) => [...prev, created])
      setActiveChildId(created.id)
      setNewChildName('')
      setShowAddChildModal(false)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add child')
    } finally {
      setSavingChild(false)
    }
  }

  const logout = async () => {
    await api('/auth/logout', 'POST').catch(() => null)
    router.replace('/login')
  }

  // Track portal navigation for SmartBackButton
  useEffect(() => {
    if (typeof window !== 'undefined' && pathname.startsWith('/account')) {
      sessionStorage.setItem('last_portal_path', pathname)
    }
  }, [pathname])

  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})

  const toggleSection = (sectionTitle: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle],
    }))
  }

  const navSections = [
    {
      title: 'Overview',
      icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z',
      items: [
        { href: '/account', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
        { href: '/explore-schools', label: 'Search Schools', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
      ],
    },
    {
      title: 'Admissions & Applications',
      icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
      items: [
        { href: '/account/basket', label: 'Application Basket', icon: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z', badge: basketCount > 0 ? basketCount : undefined },
        { href: '/account/applications', label: 'Applications Tracker', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
        { href: '/account/offers', label: 'My Offers', icon: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z' },
      ],
    },
    {
      title: 'Communication & Visits',
      icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
      items: [
        { href: '/account/enquiries', label: 'Enquiries & Replies', icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z' },
        { href: '/account/visits', label: 'Campus Visits', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
        { href: '/account/counselling', label: 'Admissions Counselling', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
      ],
    },
    {
      title: 'Shortlists & Vault',
      icon: 'M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z',
      items: [
        { href: '/account/saved', label: 'Saved Schools', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' },
        { href: '/account/compare', label: 'Compare Schools', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
        { href: '/account/documents', label: 'Documents Vault', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
        { href: '/account/calendar', label: 'Admission Calendar', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
      ],
    },
    {
      title: 'Family & Settings',
      icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
      items: [
        { href: '/account/children', label: 'My Children', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
        { href: '/account/reviews', label: 'My Reviews', icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z' },
        { href: '/account/appearance', label: 'Appearance & Themes', icon: 'M7 21a4 4 0 01-4-4 5 5 0 015-5c.34 0 .67.04 1 .1A8.99 8.99 0 0119 7a9 9 0 013 7 5 5 0 01-5 5h-1a3 3 0 00-3 3 1 1 0 01-1 1H7z' },
        { href: '/account/profile', label: 'Profile & Privacy', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
        { href: '/account/support', label: 'Help & Support', icon: 'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z' },
      ],
    },
  ]

  const mobileNav = [
    { href: '/account', label: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { href: '/explore-schools', label: 'Schools', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
    { href: '/account/basket', label: 'Basket', icon: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z', badge: basketCount > 0 ? basketCount : undefined },
    { href: '/account/applications', label: 'Applied', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
    { href: '/account/profile', label: 'Profile', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
  ]

  const unreadNotifs = notifications.filter((n) => !n.readAt).length

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Loading Student & Parent Portal...</p>
        </div>
      </div>
    )
  }

  return (
    <ParentContext.Provider value={{ user, activeChild, children: childList, basketCount, refreshData, switchChild, logout }}>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-64 flex-col bg-slate-900 text-slate-100 border-r border-slate-800 shrink-0 sticky top-0 h-screen">
          {/* Logo & Portal Tag */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <Link href="/home" className="flex items-center gap-2 group">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-black shadow-md shadow-blue-500/20 group-hover:scale-105 transition">
                G
              </span>
              <div>
                <span className="block text-sm font-bold tracking-tight text-white leading-tight">GurukulGateway</span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-blue-400">Student & Parent</span>
              </div>
            </Link>
          </div>

          {/* Grouped & Collapsible Sidebar Nav with Ultra-Thin Auto-Hiding Scrollbar */}
          <nav className="ad-scroll flex-1 px-3 py-3 space-y-3 overflow-y-auto">
            {navSections.map((sec) => {
              const isCollapsed = Boolean(collapsedSections[sec.title])
              const hasActiveItem = sec.items.some((item) => pathname === item.href)
              return (
                <div key={sec.title} className="space-y-1">
                  {/* Collapsible Group Header Button */}
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.title)}
                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-200 transition cursor-pointer select-none"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${hasActiveItem ? 'bg-blue-400' : 'bg-slate-600'}`} />
                      <span>{sec.title}</span>
                    </span>
                    <svg
                      className={`w-3 h-3 text-slate-500 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Section items list */}
                  {!isCollapsed && (
                    <div className="space-y-0.5 animate-in fade-in duration-150">
                      {sec.items.map((link) => {
                        const active = pathname === link.href
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                              active
                                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={link.icon} />
                              </svg>
                              <span>{link.label}</span>
                            </div>
                            {link.badge !== undefined && (
                              <span className="px-2 py-0.2 text-[10px] font-bold rounded-full bg-blue-500 text-white">
                                {link.badge}
                              </span>
                            )}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* Quick Sign Out Footer */}
          <div className="p-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="truncate">
              <p className="font-semibold text-slate-200 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
          {/* Top Header */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-xs">
            {/* Child Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowChildPicker(!showChildPicker)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 transition"
              >
                <span className="text-slate-400 font-normal">Applying for:</span>
                <span className="font-bold text-blue-700 flex items-center gap-1">
                  {activeChild ? activeChild.name : 'Select Student'}
                  <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
                {activeChild && (
                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                    {activeChild.classApplying}
                  </span>
                )}
              </button>

              {/* Child Switcher Popover */}
              {showChildPicker && (
                <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Child Profiles</p>
                  </div>
                  <div className="py-1 max-h-56 overflow-y-auto space-y-1">
                    {childList.map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => switchChild(ch.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition ${
                          activeChildId === ch.id ? 'bg-blue-50 text-blue-700 font-bold' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <p className="font-bold">{ch.name}</p>
                          <p className="text-[10px] text-slate-500">{ch.classApplying} · {ch.board || 'Any Board'}</p>
                        </div>
                        {activeChildId === ch.id && (
                          <span className="text-blue-600 font-black">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setShowChildPicker(false)
                        setShowAddChildModal(true)
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
                    >
                      <span>+</span> Add Child Profile
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Tools: Bell Notifications + User */}
            <div className="flex items-center gap-2">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifMenu(!showNotifMenu)}
                  className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
                  aria-label="Notifications"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {unreadNotifs > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white" />
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifMenu && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-slate-200 shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-800">Notifications ({unreadNotifs})</p>
                      <Link
                        href="/account/notifications"
                        onClick={() => setShowNotifMenu(false)}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    <div className="py-2 max-h-64 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <div key={n.id} className="p-2 rounded-xl bg-slate-50 text-xs">
                            <p className="font-bold text-slate-800">{n.title}</p>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{n.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Dropdown Menu matching Reference */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 pl-2 border-l border-slate-200 cursor-pointer"
                  aria-label="User account menu"
                >
                  <div className="h-8 w-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                    {user?.firstName?.[0] || 'P'}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-700">
                    {user?.firstName || 'Account'} ▾
                  </span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-800">{user?.firstName} {user?.lastName}</p>
                      <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                    </div>
                    <div className="py-1 space-y-0.5 text-xs font-semibold text-slate-700">
                      <Link
                        href="/account"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
                      >
                        <span>📊</span>
                        <span>My Dashboard</span>
                      </Link>
                      <Link
                        href="/account/profile"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
                      >
                        <span>⚙️</span>
                        <span>My Account Settings</span>
                      </Link>
                      <Link
                        href="/account/counselling"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
                      >
                        <span>💬</span>
                        <span>Admission &amp; Chat</span>
                      </Link>
                      <Link
                        href="/account/profile"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
                      >
                        <span>💳</span>
                        <span>Current Membership</span>
                      </Link>
                      <Link
                        href="/account/support"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
                      >
                        <span>📞</span>
                        <span>Contact Us</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false)
                          logout()
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition text-left cursor-pointer"
                      >
                        <span>🚪</span>
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Body */}
          <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
            {children}
          </main>

          {/* Required Platform Disclaimer Footer */}
          <footer className="border-t border-slate-200/80 bg-white py-3 px-4 text-center text-xs text-slate-500">
            <p>
              GurukulGateway Student &amp; Parent Workspace · <span className="font-semibold text-slate-700">The platform does not decide admission or promise a seat.</span> All admissions remain subject to school policies, eligibility criteria, and verification.
            </p>
          </footer>
        </div>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40 px-2 py-1.5 flex items-center justify-around shadow-lg">
          {mobileNav.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
                  active ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <div className="relative">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={active ? 2.2 : 1.8} d={link.icon} />
                  </svg>
                  {link.badge !== undefined && (
                    <span className="absolute -top-1 -right-2 h-4 min-w-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-black flex items-center justify-center">
                      {link.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] leading-none">{link.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Add Child Modal */}
        {showAddChildModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-1">Add Child Profile</h2>
              <p className="text-xs text-slate-500 mb-4">Child profiles automatically pre-fill your common application forms.</p>
              <form onSubmit={handleAddChild} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Child Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newChildName}
                    onChange={(e) => setNewChildName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Class Applying For *</label>
                    <select
                      value={newChildClass}
                      onChange={(e) => setNewChildClass(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                    >
                      {['Playgroup', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                    <select
                      value={newChildGender}
                      onChange={(e) => setNewChildGender(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="Boys">Boy</option>
                      <option value="Girls">Girl</option>
                      <option value="Co-ed">Co-ed</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Board Preference</label>
                  <select
                    value={newChildBoard}
                    onChange={(e) => setNewChildBoard(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="IB">IB (International Baccalaureate)</option>
                    <option value="Cambridge (IGCSE)">Cambridge (IGCSE)</option>
                    <option value="State Board">State Board</option>
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddChildModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingChild}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingChild ? 'Saving...' : 'Save Child Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ParentContext.Provider>
  )
}
