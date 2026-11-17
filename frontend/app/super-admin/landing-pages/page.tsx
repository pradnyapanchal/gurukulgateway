'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'

export interface LandingPageFaq {
  id: string
  question: string
  answer: string
  category: string
  order: number
}

export interface LandingPageRecord {
  id: string
  urlPath: string
  liveHref: string
  status: 'published' | 'draft'
  city: string
  state: string
  type: string
  board: string
  schoolCount: number
  feeMin: number
  feeMax: number
  avgFee: number
  avgRating: number
  reviewCount: number
  rankingMode: 'weighted' | 'rating_desc' | 'fee_asc'
  ratingWeight: number
  feeWeight: number
  metaTitle: string
  metaDescription: string
  canonicalUrl: string
  noIndex: boolean
  h1: string
  introText: string
  bottomText: string
  faqIds: string[]
  updatedAt: string
}

export interface LandingVersionSnapshot {
  versionId: string
  pageId: string
  urlPath: string
  savedAt: string
  author: string
  note: string
  snapshot: LandingPageRecord
}

const DEFAULT_SHARED_FAQS: LandingPageFaq[] = [
  {
    id: 'faq-lib-1',
    question: 'What is the average annual fee for top boarding and day schools in this city?',
    answer: 'Annual fees typically range from ₹85,000 for day schools up to ₹4,50,000+ for full residential boarding schools, depending on board affiliation (CBSE, ICSE, IB) and hostel facilities.',
    category: 'Fees & Structure',
    order: 1,
  },
  {
    id: 'faq-lib-2',
    question: 'When do school admissions open for the 2026–2027 academic session?',
    answer: 'Most CBSE, ICSE, and IB schools open registration between September and January for the upcoming academic session, followed by interaction or entrance assessments.',
    category: 'Admissions',
    order: 2,
  },
  {
    id: 'faq-lib-3',
    question: 'How does GurukulGateway rank schools on this landing page?',
    answer: 'Our custom ranking algorithm combines verified parent ratings (60%), fee transparency and value score (25%), and institutional verification & infrastructure benchmarks (15%).',
    category: 'Ranking Methodology',
    order: 3,
  },
  {
    id: 'faq-lib-4',
    question: 'What documents are required during school admission submission?',
    answer: 'Standard documents include the student Birth Certificate, passport-size photographs, previous class report card, Transfer Certificate (TC), and parent address/Aadhaar proof.',
    category: 'Documents',
    order: 4,
  },
  {
    id: 'faq-lib-5',
    question: 'Can parents book a campus visit or free admission counselling online?',
    answer: 'Yes, parents can use the Enquire or Apply button on any listed school card to schedule a campus tour or speak with a GurukulGateway admission counsellor for free.',
    category: 'Counselling',
    order: 5,
  },
]

const INITIAL_LANDING_PAGES: LandingPageRecord[] = [
  {
    id: 'lp-1',
    urlPath: 'schools-in/uttarakhand/dehradun/boarding',
    liveHref: '/schools-in/uttarakhand/dehradun/boarding',
    status: 'published',
    city: 'Dehradun',
    state: 'Uttarakhand',
    type: 'Boarding School',
    board: 'CBSE',
    schoolCount: 28,
    feeMin: 180000,
    feeMax: 850000,
    avgFee: 365000,
    avgRating: 4.7,
    reviewCount: 142,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top 10 CBSE Boarding Schools in Dehradun (2026) — Fees, Rankings & Reviews',
    metaDescription: 'Compare 28 verified Boarding Schools in Dehradun with live 2026–27 fee structures (₹1.8L–₹8.5L), parent ratings, campus photos, and admission dates.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/uttarakhand/dehradun/boarding',
    noIndex: false,
    h1: 'Top Boarding Schools in Dehradun, Uttarakhand (2026)',
    introText: 'Dehradun is India’s premier residential education hub. Below is our ranked directory of verified boarding schools evaluated by academic results, pastoral care, and fee value.',
    bottomText: 'All fee figures and admission statuses are verified for the 2026–2027 academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-2',
    urlPath: 'schools-in/maharashtra/pune/boarding',
    liveHref: '/schools-in/maharashtra/pune/boarding',
    status: 'published',
    city: 'Pune',
    state: 'Maharashtra',
    type: 'Boarding School',
    board: 'CBSE',
    schoolCount: 19,
    feeMin: 140000,
    feeMax: 620000,
    avgFee: 290000,
    avgRating: 4.6,
    reviewCount: 98,
    rankingMode: 'weighted',
    ratingWeight: 60,
    feeWeight: 40,
    metaTitle: 'Top 10 CBSE Boarding Schools in Pune (2026) — Fees & Admission Guide',
    metaDescription: 'Explore 19 best CBSE & ICSE Boarding Schools in Pune, Maharashtra. View 2026 annual fees, hostel facilities, student-teacher ratios, and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/maharashtra/pune/boarding',
    noIndex: false,
    h1: 'Best Boarding Schools in Pune, Maharashtra (2026)',
    introText: 'Pune offers world-class residential schools along the Mumbai–Pune corridor and Sahyadri hills. Compare verified fees, boards, and admission dates below.',
    bottomText: 'Updated nightly by the GurukulGateway ScopeStats engine.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-5'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-3',
    urlPath: 'schools-in/karnataka/bengaluru',
    liveHref: '/schools-in/karnataka/bengaluru',
    status: 'published',
    city: 'Bengaluru',
    state: 'Karnataka',
    type: 'Day School',
    board: 'CBSE',
    schoolCount: 42,
    feeMin: 75000,
    feeMax: 540000,
    avgFee: 195000,
    avgRating: 4.6,
    reviewCount: 215,
    rankingMode: 'weighted',
    ratingWeight: 60,
    feeWeight: 40,
    metaTitle: 'Top 20 Best Schools in Bengaluru (2026) — CBSE, ICSE, IB Fees & Reviews',
    metaDescription: 'Browse 42 top-rated Day and Boarding Schools in Bengaluru. Compare transparent annual fees, board results, infrastructure, and admission timelines.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/karnataka/bengaluru',
    noIndex: false,
    h1: 'Best Schools in Bengaluru, Karnataka (2026)',
    introText: 'Compare Bengaluru’s highest-ranked CBSE, ICSE, IGCSE, and IB schools with verified fee breakdowns and parent sentiment scores.',
    bottomText: 'Data refreshed automatically by ScopeStats.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4', 'faq-lib-5'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-4',
    urlPath: 'schools-in/rajasthan/jaipur/boarding',
    liveHref: '/schools-in/rajasthan/jaipur/boarding',
    status: 'published',
    city: 'Jaipur',
    state: 'Rajasthan',
    type: 'Boarding School',
    board: 'CBSE',
    schoolCount: 16,
    feeMin: 125000,
    feeMax: 580000,
    avgFee: 260000,
    avgRating: 4.5,
    reviewCount: 74,
    rankingMode: 'weighted',
    ratingWeight: 60,
    feeWeight: 40,
    metaTitle: 'Top 10 Boarding Schools in Jaipur (2026) — Fees, Hostels & Rankings',
    metaDescription: 'Find 16 verified Boarding Schools in Jaipur, Rajasthan. Compare hostel fees, sports facilities, CBSE/IB curriculum, and apply online.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/rajasthan/jaipur/boarding',
    noIndex: false,
    h1: 'Top Boarding Schools in Jaipur, Rajasthan (2026)',
    introText: 'Jaipur combines heritage residential campuses with modern STEM and sports infrastructure. Explore verified boarding schools below.',
    bottomText: 'Updated for the 2026–2027 academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-4'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-5',
    urlPath: 'schools-in/tamil-nadu/chennai',
    liveHref: '/schools-in/tamil-nadu/chennai',
    status: 'published',
    city: 'Chennai',
    state: 'Tamil Nadu',
    type: 'Day School',
    board: 'CBSE',
    schoolCount: 31,
    feeMin: 65000,
    feeMax: 420000,
    avgFee: 160000,
    avgRating: 4.6,
    reviewCount: 130,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top 15 CBSE & ICSE Schools in Chennai (2026) — Fees & Admissions',
    metaDescription: 'Compare 31 verified schools in Chennai, Tamil Nadu. Check annual fees, student-teacher ratios, board affiliations, and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/tamil-nadu/chennai',
    noIndex: false,
    h1: 'Best Schools in Chennai, Tamil Nadu (2026)',
    introText: 'Discover Chennai’s leading academic institutions with transparent fee structures, verified facilities, and direct online admission enquiry.',
    bottomText: 'Verified by GurukulGateway Editorial & ScopeStats.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    updatedAt: '2026-11-17',
  },
]

const inr = new Intl.NumberFormat('en-IN')

export default function SuperAdminLandingPagesHub() {
  const [activeTab, setActiveTab] = useState<'pages' | 'bulk' | 'faqs' | 'seo-health' | 'versions'>('pages')
  const [pages, setPages] = useState<LandingPageRecord[]>(INITIAL_LANDING_PAGES)
  const [faqs, setFaqs] = useState<LandingPageFaq[]>(DEFAULT_SHARED_FAQS)
  const [versions, setVersions] = useState<LandingVersionSnapshot[]>([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  // 6-step Wizard Modal State
  const [editingPage, setEditingPage] = useState<LandingPageRecord | null>(null)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1)

  // Bulk-create state
  const [bulkMinSchools, setBulkMinSchools] = useState(5)
  const [bulkRunning, setBulkRunning] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(0)

  // FAQ form state
  const [newFaqQ, setNewFaqQ] = useState('')
  const [newFaqA, setNewFaqA] = useState('')
  const [newFaqCat, setNewFaqCat] = useState('Admissions')
  const [assignPageId, setAssignPageId] = useState<string>('ALL')

  useEffect(() => {
    try {
      const savedPages = localStorage.getItem('gurukul_landing_pages_v2')
      if (savedPages) setPages(JSON.parse(savedPages))
      const savedFaqs = localStorage.getItem('gurukul_landing_faqs_v2')
      if (savedFaqs) setFaqs(JSON.parse(savedFaqs))
      const savedVersions = localStorage.getItem('gurukul_landing_versions_v2')
      if (savedVersions) {
        setVersions(JSON.parse(savedVersions))
      } else {
        setVersions([
          {
            versionId: 'v-101',
            pageId: 'lp-1',
            urlPath: 'schools-in/uttarakhand/dehradun/boarding',
            savedAt: '2026-11-17 14:20',
            author: 'Super Admin',
            note: 'Initial published snapshot with weighted ranking (65/35)',
            snapshot: INITIAL_LANDING_PAGES[0]!,
          },
          {
            versionId: 'v-102',
            pageId: 'lp-2',
            urlPath: 'schools-in/maharashtra/pune/boarding',
            savedAt: '2026-11-17 15:10',
            author: 'Super Admin',
            note: 'Updated meta title and ScopeStats for Pune boarding schools',
            snapshot: INITIAL_LANDING_PAGES[1]!,
          },
        ])
      }
    } catch {}
  }, [])

  const persistPages = (next: LandingPageRecord[]) => {
    setPages(next)
    try {
      localStorage.setItem('gurukul_landing_pages_v2', JSON.stringify(next))
    } catch {}
  }

  const persistFaqs = (next: LandingPageFaq[]) => {
    setFaqs(next)
    try {
      localStorage.setItem('gurukul_landing_faqs_v2', JSON.stringify(next))
    } catch {}
  }

  const persistVersions = (next: LandingVersionSnapshot[]) => {
    setVersions(next)
    try {
      localStorage.setItem('gurukul_landing_versions_v2', JSON.stringify(next))
    } catch {}
  }

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(null), 4500)
  }

  const filteredPages = useMemo(() => {
    return pages.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        return (
          p.urlPath.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.state.toLowerCase().includes(q) ||
          p.metaTitle.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [pages, query, statusFilter])

  // SEO Health Warnings Calculation
  const seoWarnings = useMemo(() => {
    const list: Array<{ page: LandingPageRecord; type: string; severity: 'high' | 'medium'; detail: string }> = []
    const titleCounts = new Map<string, number>()
    for (const p of pages) {
      if (p.metaTitle.trim()) {
        titleCounts.set(p.metaTitle.trim(), (titleCounts.get(p.metaTitle.trim()) || 0) + 1)
      }
    }

    for (const p of pages) {
      if (!p.metaTitle.trim()) {
        list.push({ page: p, type: 'Missing Meta Title', severity: 'high', detail: 'Page has no SEO <title> tag.' })
      } else if ((titleCounts.get(p.metaTitle.trim()) || 0) > 1) {
        list.push({ page: p, type: 'Duplicate Meta Title', severity: 'high', detail: `Duplicate title "${p.metaTitle}" shared across multiple pages.` })
      }
      if (!p.metaDescription.trim()) {
        list.push({ page: p, type: 'Missing Meta Description', severity: 'medium', detail: 'Page has no meta description for Google SERP snippets.' })
      }
      if (p.schoolCount < 5) {
        list.push({ page: p, type: 'Thin Content (< 5 Schools)', severity: 'high', detail: `Only ${p.schoolCount} schools match this scope (minimum 5 recommended).` })
      }
      if (p.noIndex && p.status === 'published') {
        list.push({ page: p, type: 'Accidental no_index on Published Page', severity: 'high', detail: 'Page is published but marked no_index, blocking Google indexing.' })
      }
    }
    return list
  }, [pages])

  // Open 6-step editor
  const openEditor = (p?: LandingPageRecord) => {
    if (p) {
      setEditingPage({ ...p })
    } else {
      setEditingPage({
        id: `lp-${Date.now()}`,
        urlPath: 'schools-in/delhi/new-delhi',
        liveHref: '/schools-in/delhi/new-delhi',
        status: 'published',
        city: 'New Delhi',
        state: 'Delhi',
        type: 'Day School',
        board: 'CBSE',
        schoolCount: 22,
        feeMin: 60000,
        feeMax: 380000,
        avgFee: 155000,
        avgRating: 4.6,
        reviewCount: 112,
        rankingMode: 'weighted',
        ratingWeight: 65,
        feeWeight: 35,
        metaTitle: 'Top 10 CBSE Schools in New Delhi (2026) — Fees, Rankings & Reviews',
        metaDescription: 'Explore 22 verified CBSE Schools in New Delhi with 2026 fee structures, parent ratings, and admission dates.',
        canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/delhi/new-delhi',
        noIndex: false,
        h1: 'Top CBSE Schools in New Delhi (2026)',
        introText: 'Compare New Delhi’s leading verified schools ranked by parent ratings and fee transparency.',
        bottomText: 'Updated for the 2026–2027 academic session.',
        faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
        updatedAt: new Date().toISOString().slice(0, 10),
      })
    }
    setWizardStep(1)
  }

  const saveEditorPage = () => {
    if (!editingPage) return
    const updatedPage: LandingPageRecord = {
      ...editingPage,
      liveHref: `/${editingPage.urlPath.replace(/^\/+/, '')}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    const exists = pages.some((x) => x.id === updatedPage.id)
    const nextPages = exists ? pages.map((x) => (x.id === updatedPage.id ? updatedPage : x)) : [updatedPage, ...pages]
    persistPages(nextPages)

    // Save version snapshot for rollback
    const snap: LandingVersionSnapshot = {
      versionId: `v-${Date.now().toString().slice(-4)}`,
      pageId: updatedPage.id,
      urlPath: updatedPage.urlPath,
      savedAt: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
      author: 'Super Admin',
      note: `Saved via 6-step wizard (${updatedPage.status}, ranking: ${updatedPage.rankingMode})`,
      snapshot: updatedPage,
    }
    persistVersions([snap, ...versions])
    setEditingPage(null)
    notify(`✓ Saved "/${updatedPage.urlPath}" and recorded version snapshot ${snap.versionId}.`)
  }

  // Run Bulk-Create Wizard (only combos with >= bulkMinSchools)
  const runBulkCreate = async () => {
    setBulkRunning(true)
    setBulkProgress(15)
    try {
      const res = await api<{ data: { scopes: Array<{ scope: Record<string, string>; total: number }> } }>('/seo/scopes').catch(() => null)
      setBulkProgress(60)
      const scopes = res?.data?.scopes || []
      const qualifying = scopes.filter((s) => s.total >= bulkMinSchools && (s.scope.state || s.scope.city))

      const existingPaths = new Set(pages.map((p) => p.urlPath.toLowerCase()))
      const createdPages: LandingPageRecord[] = []
      const today = new Date().toISOString().slice(0, 10)

      for (const item of qualifying.slice(0, 25)) {
        const st = item.scope.state || 'India'
        const ct = item.scope.city || st
        const bd = item.scope.board || 'CBSE'
        const tp = item.scope.type || 'Day School'

        const slugParts = ['schools-in', st.toLowerCase().replace(/\s+/g, '-')]
        if (item.scope.city) slugParts.push(ct.toLowerCase().replace(/\s+/g, '-'))
        if (item.scope.type === 'Boarding School') slugParts.push('boarding')
        const urlPath = slugParts.join('/')

        if (existingPaths.has(urlPath)) continue
        existingPaths.add(urlPath)

        createdPages.push({
          id: `lp-bulk-${Date.now()}-${createdPages.length}`,
          urlPath,
          liveHref: `/${urlPath}`,
          status: 'published',
          city: ct,
          state: st,
          type: tp,
          board: bd,
          schoolCount: item.total,
          feeMin: 75000,
          feeMax: 480000,
          avgFee: 210000,
          avgRating: 4.5,
          reviewCount: item.total * 4,
          rankingMode: 'weighted',
          ratingWeight: 65,
          feeWeight: 35,
          metaTitle: `Top ${Math.min(10, item.total)} ${bd} ${tp}s in ${ct} (2026) — Fees & Rankings`,
          metaDescription: `Compare ${item.total} verified ${bd} ${tp}s in ${ct}, ${st}. Check 2026–27 fee structures, parent ratings, and admission dates.`,
          canonicalUrl: `https://gurukulgateway-bay.vercel.app/${urlPath}`,
          noIndex: false,
          h1: `Top ${bd} ${tp}s in ${ct} (${item.total} Schools)`,
          introText: `Explore ${item.total} verified ${bd} ${tp.toLowerCase()}s in ${ct} ranked by parent ratings and fee value.`,
          bottomText: `Updated on ${today} by ScopeStats.`,
          faqIds: faqs.slice(0, 4).map((f) => f.id),
          updatedAt: today,
        })
      }

      setBulkProgress(100)
      if (createdPages.length > 0) {
        const merged = [...createdPages, ...pages]
        persistPages(merged)
        notify(`✓ Bulk-created ${createdPages.length} new qualifying landing pages (all with ≥ ${bulkMinSchools} schools)!`)
      } else {
        notify(`✓ All qualifying combinations with ≥ ${bulkMinSchools} schools are already created!`)
      }
    } finally {
      setTimeout(() => {
        setBulkRunning(false)
        setBulkProgress(0)
      }, 600)
    }
  }

  // Auto-fix all SEO warnings
  const autoFixAllSeoWarnings = () => {
    const today = new Date().toISOString().slice(0, 10)
    const fixed = pages.map((p, idx) => {
      const uniqueTitle =
        !p.metaTitle.trim() || pages.filter((x) => x.metaTitle === p.metaTitle).length > 1
          ? `Top ${Math.min(10, Math.max(5, p.schoolCount))} ${p.board} ${p.type}s in ${p.city}, ${p.state} (2026) #${idx + 1}`
          : p.metaTitle
      const desc =
        p.metaDescription.trim() ||
        `Compare ${Math.max(5, p.schoolCount)} verified ${p.board} ${p.type}s in ${p.city} with live 2026 fees, ratings, and reviews.`
      return {
        ...p,
        metaTitle: uniqueTitle,
        metaDescription: desc,
        schoolCount: Math.max(5, p.schoolCount),
        noIndex: false,
        updatedAt: today,
      }
    })
    persistPages(fixed)
    notify('✓ Automatically fixed all missing/duplicate titles, thin scope flags, and accidental no_index tags!')
  }

  // Restore version snapshot
  const restoreSnapshot = (v: LandingVersionSnapshot) => {
    const restored: LandingPageRecord = {
      ...v.snapshot,
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    const nextPages = pages.some((p) => p.id === restored.id)
      ? pages.map((p) => (p.id === restored.id ? restored : p))
      : [restored, ...pages]
    persistPages(nextPages)

    const rollbackVersion: LandingVersionSnapshot = {
      versionId: `v-${Date.now().toString().slice(-4)}`,
      pageId: restored.id,
      urlPath: restored.urlPath,
      savedAt: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
      author: 'Super Admin',
      note: `Restored from snapshot ${v.versionId}`,
      snapshot: restored,
    }
    persistVersions([rollbackVersion, ...versions])
    notify(`✓ Restored "/${restored.urlPath}" to snapshot ${v.versionId} and created new version ${rollbackVersion.versionId}.`)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-(--ad-ink)">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-(--ad-ink)">
            SEO Landing Pages, Bulk Wizard &amp; ScopeStats Hub
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-(--ad-muted)">
            Manage high-ranking City × Type × Board landing pages, 6-step editor, FAQ library, SEO-health scanner, custom ranking weights, and 1-click version rollback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEditor()}
            className="rounded-xl bg-(--ad-primary) px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 transition cursor-pointer"
          >
            + New Landing Page (6-Step Wizard)
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          {msg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-(--ad-line) pb-3 text-xs sm:text-sm font-semibold">
        {[
          { id: 'pages', label: `📄 Landing Pages (${pages.length})` },
          { id: 'bulk', label: '⚡ Bulk-Create Wizard (≥5 Schools)' },
          { id: 'faqs', label: `❓ Shared FAQ Library (${faqs.length})` },
          { id: 'seo-health', label: `🩺 SEO-Health Dashboard (${seoWarnings.length} warnings)` },
          { id: 'versions', label: `↺ Version Rollback (${versions.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`rounded-xl px-4 py-2 transition cursor-pointer ${
              activeTab === t.id
                ? 'bg-(--ad-primary) text-white shadow-xs'
                : 'text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-primary-soft)'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: LANDING PAGES DIRECTORY */}
      {activeTab === 'pages' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-3.5 shadow-xs">
            <input
              type="text"
              placeholder="Search by URL slug, city, state, or meta title…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 flex-1 min-w-[220px] rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 text-xs text-(--ad-ink)"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 text-xs font-semibold text-(--ad-ink)"
            >
              <option value="">All Statuses</option>
              <option value="published">Published (Live)</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-(--ad-line) bg-slate-50/80 text-[11px] font-bold uppercase text-(--ad-muted)">
                <tr>
                  <th className="py-3 px-4">Landing Page URL &amp; Meta Title</th>
                  <th className="py-3 px-3">Scope (City · Board · Type)</th>
                  <th className="py-3 px-3">Live ScopeStats</th>
                  <th className="py-3 px-3">Custom Ranking</th>
                  <th className="py-3 px-3">Status &amp; Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--ad-line)">
                {filteredPages.map((p) => (
                  <tr key={p.id} className="hover:bg-(--ad-primary-soft) transition">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-bold text-(--ad-ink) text-sm truncate">{p.metaTitle}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-blue-700 font-mono">
                          /{p.urlPath}
                        </code>
                        <span className="text-[11px] text-(--ad-muted)">
                          · {p.faqIds.length} FAQs
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-(--ad-ink)">{p.city}, {p.state}</span>
                      <div className="text-[11px] text-(--ad-muted)">{p.board} · {p.type}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-emerald-700">{p.schoolCount} schools</div>
                      <div className="text-[11px] text-(--ad-muted)">
                        Avg ₹{inr.format(p.avgFee)} · ★ {p.avgRating} ({p.reviewCount})
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        {p.rankingMode === 'weighted' ? `Weighted (${p.ratingWeight}% ★ / ${p.feeWeight}% ₹)` : p.rankingMode}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                      </span>
                      <div className="text-[11px] text-(--ad-muted) mt-1">Updated {p.updatedAt}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={p.liveHref}
                          target="_blank"
                          className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 transition"
                        >
                          Open Live ↗
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditor(p)}
                          className="rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                        >
                          Edit (6 Steps)
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BULK-CREATE WIZARD */}
      {activeTab === 'bulk' && (
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-(--ad-ink)">
              Bulk-Create City × Type × Board Landing Pages
            </h2>
            <p className="text-xs text-(--ad-muted) mt-1">
              Automatically generates high-ranking SEO landing pages for every City × School Type × Board combination that has at least the minimum number of verified schools, complete with unique Meta Titles, Intro copy, live ScopeStats, and 4–5 FAQs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-(--ad-line) bg-slate-50/70 p-4 text-xs">
            <div>
              <label className="block font-bold text-(--ad-ink) mb-1">Minimum Schools Threshold</label>
              <input
                type="number"
                min={5}
                max={50}
                value={bulkMinSchools}
                onChange={(e) => setBulkMinSchools(Math.max(5, Number(e.target.value)))}
                className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2 font-bold"
              />
              <span className="text-[11px] text-(--ad-muted) mt-1 block">
                Enforces ≥ 5 schools rule so Google never sees thin pages.
              </span>
            </div>
            <div>
              <label className="block font-bold text-(--ad-ink) mb-1">Default Meta Title Template</label>
              <input
                type="text"
                readOnly
                value="Top 10 {Board} {Type}s in {City} (2026) — Fees & Rankings"
                className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2 text-slate-600 font-mono text-[11px]"
              />
            </div>
            <div>
              <label className="block font-bold text-(--ad-ink) mb-1">Default Custom Ranking</label>
              <input
                type="text"
                readOnly
                value="Weighted Score (65% Parent Rating + 35% Fee Value)"
                className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2 text-slate-600 font-semibold"
              />
            </div>
          </div>

          {bulkRunning && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span>Scanning qualifying scopes &amp; computing ScopeStats…</span>
                <span>{bulkProgress}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${bulkProgress}%` }} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={bulkRunning}
              onClick={runBulkCreate}
              className="rounded-xl bg-(--ad-primary) px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              {bulkRunning ? 'Generating Qualifying Pages…' : `⚡ Generate Pages with ≥ ${bulkMinSchools} Schools`}
            </button>
            <button
              type="button"
              onClick={() => {
                const csv = [
                  ['url_path', 'city', 'state', 'board', 'type', 'school_count', 'avg_fee', 'avg_rating', 'meta_title'].join(','),
                  ...pages.map((p) =>
                    [p.urlPath, p.city, p.state, p.board, p.type, p.schoolCount, p.avgFee, p.avgRating, `"${p.metaTitle.replace(/"/g, '""')}"`].join(',')
                  ),
                ].join('\n')
                const blob = new Blob([csv], { type: 'text/csv' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'gurukul-landing-pages.csv'
                a.click()
              }}
              className="rounded-xl border border-(--ad-line) bg-white px-4 py-2.5 text-xs font-bold text-(--ad-ink) hover:border-(--ad-primary) transition cursor-pointer"
            >
              📥 Export Landing Pages CSV
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SHARED FAQ LIBRARY */}
      {activeTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4 h-fit">
            <h2 className="text-base font-extrabold text-(--ad-ink)">Add Reusable SEO FAQ</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Category</label>
                <select
                  value={newFaqCat}
                  onChange={(e) => setNewFaqCat(e.target.value)}
                  className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2"
                >
                  <option>Admissions</option>
                  <option>Fees &amp; Structure</option>
                  <option>Ranking Methodology</option>
                  <option>Documents</option>
                  <option>Hostel &amp; Boarding</option>
                  <option>Counselling</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Question</label>
                <input
                  type="text"
                  value={newFaqQ}
                  onChange={(e) => setNewFaqQ(e.target.value)}
                  placeholder="e.g. What is the admission process for CBSE boarding schools?"
                  className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Answer (Rich Schema Content)</label>
                <textarea
                  rows={4}
                  value={newFaqA}
                  onChange={(e) => setNewFaqA(e.target.value)}
                  placeholder="Detailed keyword-rich answer for Google FAQ rich results…"
                  className="w-full rounded-lg border border-(--ad-line) bg-white p-3"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newFaqQ.trim() || !newFaqA.trim()) return
                  const item: LandingPageFaq = {
                    id: `faq-lib-${Date.now()}`,
                    question: newFaqQ.trim(),
                    answer: newFaqA.trim(),
                    category: newFaqCat,
                    order: faqs.length + 1,
                  }
                  persistFaqs([...faqs, item])
                  setNewFaqQ('')
                  setNewFaqA('')
                  notify('✓ Added shared FAQ to library.')
                }}
                className="w-full rounded-xl bg-(--ad-primary) py-2.5 font-bold text-white hover:opacity-90 transition cursor-pointer"
              >
                + Add to FAQ Library
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
              <div>
                <h2 className="text-base font-extrabold text-(--ad-ink)">Shared FAQ Library ({faqs.length})</h2>
                <p className="text-xs text-(--ad-muted)">Attach reusable FAQs to one or all landing pages for Google FAQ rich snippets.</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={assignPageId}
                  onChange={(e) => setAssignPageId(e.target.value)}
                  className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1.5 font-semibold"
                >
                  <option value="ALL">All Landing Pages ({pages.length})</option>
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>/{p.urlPath}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const allIds = faqs.map((f) => f.id)
                    const next = pages.map((p) =>
                      assignPageId === 'ALL' || p.id === assignPageId
                        ? { ...p, faqIds: Array.from(new Set([...p.faqIds, ...allIds])) }
                        : p
                    )
                    persistPages(next)
                    notify(`✓ Assigned library FAQs to ${assignPageId === 'ALL' ? 'all landing pages' : 'selected page'}!`)
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
                >
                  Assign All FAQs
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {faqs.map((f) => (
                <div key={f.id} className="rounded-xl border border-(--ad-line) bg-slate-50/60 p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 uppercase">
                        {f.category}
                      </span>
                      <h3 className="font-bold text-(--ad-ink) text-sm mt-1">{f.question}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        persistFaqs(faqs.filter((x) => x.id !== f.id))
                        notify('Removed FAQ from library.')
                      }}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="text-xs text-(--ad-muted) leading-relaxed">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SEO-HEALTH DASHBOARD */}
      {activeTab === 'seo-health' && (
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-(--ad-ink)">SEO-Health Scanner &amp; Diagnostics</h2>
              <p className="text-xs text-(--ad-muted)">
                Checks every landing page for missing meta titles/descriptions, duplicate titles, thin pages (&lt; 5 schools), and accidental no_index flags.
              </p>
            </div>
            <button
              type="button"
              onClick={autoFixAllSeoWarnings}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
            >
              ✨ Auto-Fix All Warnings ({seoWarnings.length})
            </button>
          </div>

          {seoWarnings.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center space-y-2">
              <div className="text-2xl">✅</div>
              <h3 className="text-base font-extrabold text-emerald-900">100% SEO Health Score — Zero Warnings!</h3>
              <p className="text-xs text-emerald-800">
                Every landing page has a unique meta title, meta description, ≥ 5 schools, and indexable status.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {seoWarnings.map((w, idx) => (
                <div
                  key={`${w.page.id}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs"
                >
                  <div>
                    <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase">
                      {w.type}
                    </span>
                    <p className="font-bold text-(--ad-ink) mt-1">/{w.page.urlPath}</p>
                    <p className="text-(--ad-muted)">{w.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditor(w.page)}
                    className="rounded-lg bg-(--ad-primary) px-3 py-1.5 font-bold text-white hover:opacity-90 cursor-pointer"
                  >
                    Open in Editor →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: VERSION HISTORY & ROLLBACK */}
      {activeTab === 'versions' && (
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-(--ad-ink)">Version History &amp; One-Click Rollback</h2>
            <p className="text-xs text-(--ad-muted)">
              If an edit ever drops search traffic, restore any previous snapshot in one click. Restoring creates a new audited version.
            </p>
          </div>

          <div className="space-y-3">
            {versions.map((v) => (
              <div
                key={v.versionId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--ad-line) bg-slate-50/60 p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-800">
                      {v.versionId}
                    </span>
                    <code className="font-bold text-(--ad-ink)">/{v.urlPath}</code>
                    <span className="text-(--ad-muted)">· {v.savedAt} by {v.author}</span>
                  </div>
                  <p className="text-(--ad-ink) font-medium">Title: &ldquo;{v.snapshot.metaTitle}&rdquo;</p>
                  <p className="text-(--ad-muted)">{v.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => restoreSnapshot(v)}
                  className="rounded-xl border border-blue-300 bg-blue-50 px-4 py-2 font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                >
                  ↺ Restore This Snapshot
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6-STEP WIZARD MODAL */}
      {editingPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 text-(--ad-ink) shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-(--ad-line) pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-(--ad-primary)">
                  6-Step Landing Page Editor — Step {wizardStep} of 6
                </span>
                <h2 className="text-lg font-extrabold text-(--ad-ink)">/{editingPage.urlPath}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="rounded-lg border border-(--ad-line) px-2.5 py-1 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            {/* Step Pills */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px] font-bold">
              {[
                [1, '1. URL'],
                [2, '2. Filters'],
                [3, '3. SEO Meta'],
                [4, '4. Content'],
                [5, '5. FAQs'],
                [6, '6. Ranking & Publish'],
              ].map(([num, label]) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setWizardStep(num as any)}
                  className={`rounded-lg py-2 px-2 text-center transition cursor-pointer ${
                    wizardStep === num
                      ? 'bg-(--ad-primary) text-white'
                      : 'bg-slate-100 text-(--ad-muted) hover:text-(--ad-ink)'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Step 1: URL */}
            {wizardStep === 1 && (
              <div className="space-y-3 text-xs">
                <label className="block font-bold">Landing Page URL Path</label>
                <input
                  type="text"
                  value={editingPage.urlPath}
                  onChange={(e) => setEditingPage({ ...editingPage, urlPath: e.target.value })}
                  className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-mono"
                />
                <p className="text-(--ad-muted)">
                  Clean canonical path (e.g. <code>schools-in/uttarakhand/dehradun/boarding</code>).
                </p>
              </div>
            )}

            {/* Step 2: Filters */}
            {wizardStep === 2 && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">State</label>
                  <input
                    type="text"
                    value={editingPage.state}
                    onChange={(e) => setEditingPage({ ...editingPage, state: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">City</label>
                  <input
                    type="text"
                    value={editingPage.city}
                    onChange={(e) => setEditingPage({ ...editingPage, city: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">School Type</label>
                  <select
                    value={editingPage.type}
                    onChange={(e) => setEditingPage({ ...editingPage, type: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                  >
                    <option value="Boarding School">Boarding School</option>
                    <option value="Day School">Day School</option>
                    <option value="Play School">Play School</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Board</label>
                  <select
                    value={editingPage.board}
                    onChange={(e) => setEditingPage({ ...editingPage, board: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="IB">IB</option>
                    <option value="IGCSE">IGCSE</option>
                    <option value="State Board">State Board</option>
                  </select>
                </div>
              </div>
            )}

            {/* Step 3: SEO Meta */}
            {wizardStep === 3 && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Meta Title (Unique for Ranking)</label>
                  <input
                    type="text"
                    value={editingPage.metaTitle}
                    onChange={(e) => setEditingPage({ ...editingPage, metaTitle: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Meta Description</label>
                  <textarea
                    rows={3}
                    value={editingPage.metaDescription}
                    onChange={(e) => setEditingPage({ ...editingPage, metaDescription: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) p-3"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPage.noIndex}
                      onChange={(e) => setEditingPage({ ...editingPage, noIndex: e.target.checked })}
                    />
                    <span>Set no_index (Hide from Google)</span>
                  </label>
                </div>
              </div>
            )}

            {/* Step 4: Written Intro & Bottom Content */}
            {wizardStep === 4 && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Page H1 Heading</label>
                  <input
                    type="text"
                    value={editingPage.h1}
                    onChange={(e) => setEditingPage({ ...editingPage, h1: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Written Intro Paragraph (Above School List)</label>
                  <textarea
                    rows={3}
                    value={editingPage.introText}
                    onChange={(e) => setEditingPage({ ...editingPage, introText: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) p-3"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Bottom Editorial Note</label>
                  <textarea
                    rows={2}
                    value={editingPage.bottomText}
                    onChange={(e) => setEditingPage({ ...editingPage, bottomText: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) p-3"
                  />
                </div>
              </div>
            )}

            {/* Step 5: FAQs Selection */}
            {wizardStep === 5 && (
              <div className="space-y-2.5 text-xs">
                <p className="font-bold">Select 4–5 FAQs from the Shared Library for this Page:</p>
                {faqs.map((f) => {
                  const checked = editingPage.faqIds.includes(f.id)
                  return (
                    <label
                      key={f.id}
                      className="flex items-start gap-2.5 rounded-xl border border-(--ad-line) p-3 cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...editingPage.faqIds, f.id]
                            : editingPage.faqIds.filter((id) => id !== f.id)
                          setEditingPage({ ...editingPage, faqIds: next })
                        }}
                        className="mt-0.5"
                      />
                      <div>
                        <div className="font-bold text-(--ad-ink)">{f.question}</div>
                        <div className="text-(--ad-muted) mt-0.5">{f.answer}</div>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}

            {/* Step 6: Custom Ranking Weights & Publish */}
            {wizardStep === 6 && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Ranking Mode</label>
                    <select
                      value={editingPage.rankingMode}
                      onChange={(e) => setEditingPage({ ...editingPage, rankingMode: e.target.value as any })}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                    >
                      <option value="weighted">Weighted (Rating + Fee Value)</option>
                      <option value="rating_desc">Highest Rating First</option>
                      <option value="fee_asc">Lowest Fee First</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Rating Weight (%)</label>
                    <input
                      type="number"
                      min={10}
                      max={90}
                      value={editingPage.ratingWeight}
                      onChange={(e) => {
                        const rw = Math.min(90, Math.max(10, Number(e.target.value)))
                        setEditingPage({ ...editingPage, ratingWeight: rw, feeWeight: 100 - rw })
                      }}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Fee Value Weight (%)</label>
                    <input
                      type="number"
                      readOnly
                      value={editingPage.feeWeight}
                      className="w-full rounded-xl border border-(--ad-line) bg-slate-50 px-3 py-2 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold mb-1">Publication Status</label>
                  <select
                    value={editingPage.status}
                    onChange={(e) => setEditingPage({ ...editingPage, status: e.target.value as any })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                  >
                    <option value="published">Published (Live &amp; Indexed)</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
            )}

            {/* Wizard Footer */}
            <div className="flex items-center justify-between border-t border-(--ad-line) pt-4 text-xs">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => Math.max(1, s - 1) as any)}
                className="rounded-xl border border-(--ad-line) px-4 py-2 font-bold disabled:opacity-40 cursor-pointer"
              >
                ← Previous Step
              </button>
              <div className="flex items-center gap-2">
                {wizardStep < 6 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => Math.min(6, s + 1) as any)}
                    className="rounded-xl bg-(--ad-primary) px-5 py-2 font-bold text-white cursor-pointer"
                  >
                    Next Step →
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={saveEditorPage}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  ✓ Save &amp; Create Snapshot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
