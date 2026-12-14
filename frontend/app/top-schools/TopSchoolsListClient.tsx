'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import FeaturedListingCarousel from '@/components/schools/FeaturedListingCarousel'
import type { TopListConfig } from '@/lib/top-schools-data'
import { getStoredRankingPages, fetchPublicRankingSystem, type RankingPageConfig } from '@/lib/ranking-system'

export interface StoredCuratedList {
  id: string
  slug: string
  title: string
  shortTitle: string
  session: string
  eyebrow: string
  intro: string
  schoolCount?: number
  schools?: Array<{
    id: string | number
    slug?: string
    name: string
    city: string
    state?: string
    fee?: number
    rating?: number
    boardingType?: string
    board?: string
  }>
  sortCriteria?: string
  seoTitle?: string
  seoDescription?: string
  bottomContent?: string
  relatedTables?: Array<{ title: string; columns: string[]; rows: string[][] }>
}

const TOP_API_RAW = (
  process.env.NEXT_PUBLIC_API_URL || 'https://gurukul-backend-tgj8.onrender.com/api'
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const TOP_API_URL = TOP_API_RAW.endsWith('/api') ? TOP_API_RAW : `${TOP_API_RAW}/api`

export async function fetchPublicTopSchoolLists(): Promise<StoredCuratedList[] | null> {
  try {
    const res = await fetch(`${TOP_API_URL}/top-schools?_t=${Date.now()}`, {
      cache: 'no-store',
    })
    if (!res.ok) return null
    const json = await res.json()
    const arr = json?.data?.lists ?? json?.lists
    if (Array.isArray(arr) && arr.length > 0) {
      saveCustomTopSchoolLists(arr)
      return arr as StoredCuratedList[]
    }
    return null
  } catch {
    return null
  }
}

export async function saveRemoteTopSchoolLists(lists: StoredCuratedList[]): Promise<boolean> {
  saveCustomTopSchoolLists(lists)
  try {
    const res = await fetch(`${TOP_API_URL}/super-admin/top-schools`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' },
      body: JSON.stringify({ lists }),
    })
    return res.ok
  } catch {
    return false
  }
}

export function getCustomTopSchoolLists(): StoredCuratedList[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem('gg_top_schools_lists_v1')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {}
  return []
}

export function saveCustomTopSchoolLists(lists: StoredCuratedList[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem('gg_top_schools_lists_v1', JSON.stringify(lists))
    window.dispatchEvent(new CustomEvent('gg_top_schools_updated', { detail: lists }))
  } catch {}
}

export default function TopSchoolsListClient({ initialLists }: { initialLists: TopListConfig[] }) {
  const [lists, setLists] = useState<TopListConfig[]>(initialLists)
  const [isAdmin, setIsAdmin] = useState(false)

  const applyCustomLists = (customLists: StoredCuratedList[]) => {
    const mappedCustom: TopListConfig[] = customLists.map((c) => ({
      slug: c.slug,
      title: c.title,
      shortTitle: c.shortTitle || c.title,
      session: c.session || '2027-28',
      eyebrow: c.eyebrow || 'Curated Rankings',
      intro: c.intro || 'Carefully curated and verified ranking list.',
      metaTitle: c.title,
      metaDescription: c.intro,
      readMoreIntro: c.intro,
      faqs: [],
      relatedSlugs: [],
    }))
    setLists(mappedCustom)
  }

  const refreshLists = () => {
    try {
      // Check admin status
      const authRaw = localStorage.getItem('gurukul_auth')
      if (authRaw) {
        const parsed = JSON.parse(authRaw)
        if (parsed?.role === 'super_admin' || parsed?.role === 'admin') {
          setIsAdmin(true)
        }
      }

      // 1. Check custom admin top school lists cached locally
      const customLists = getCustomTopSchoolLists()
      if (customLists.length > 0) {
        applyCustomLists(customLists)
        return
      }

      // 2. Check for super-admin edited ranking pages
      const stored = getStoredRankingPages()
      if (Array.isArray(stored) && stored.length > 0) {
        const merged: TopListConfig[] = stored.map((p: RankingPageConfig, idx: number) => {
          const match = initialLists.find((l) => l.slug === p.slug)
          return {
            slug: p.slug,
            title: p.title || match?.title || `Top Schools ${idx + 1}`,
            shortTitle: p.title.replace(/ \d{4}-\d{2}:.*/, '') || match?.shortTitle || p.title,
            session: p.session || match?.session || '2027-28',
            eyebrow: p.eyebrow || match?.eyebrow || 'Curated Rankings',
            metaTitle: p.seo.metaTitle || match?.metaTitle || p.title,
            metaDescription: p.seo.metaDescription || match?.metaDescription || '',
            intro: p.introText || match?.intro || '',
            readMoreIntro: p.readMoreIntro || match?.readMoreIntro || '',
            faqs: p.faqs || match?.faqs || [],
            relatedSlugs: match?.relatedSlugs || [],
            filterType: match?.filterType,
            filterCity: match?.filterCity,
            filterBoard: match?.filterBoard,
            filterGender: match?.filterGender,
          }
        })
        setLists(merged)
      }
    } catch {}
  }

  useEffect(() => {
    refreshLists()
    // Always fetch live DB lists from PostgreSQL so every visitor sees Super Admin changes immediately
    let cancelled = false
    void fetchPublicRankingSystem().then(() => {
      if (!cancelled) refreshLists()
    })
    fetchPublicTopSchoolLists().then((remote) => {
      if (!cancelled && remote && remote.length > 0) {
        applyCustomLists(remote)
      }
    })
    const onSync = () => refreshLists()
    window.addEventListener('gg_top_schools_updated', onSync)
    return () => {
      cancelled = true
      window.removeEventListener('gg_top_schools_updated', onSync)
    }
  }, [initialLists])

  return (
    <>
      <div className="mb-8">
        <FeaturedListingCarousel />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0e1f4d] tracking-tight">Curated Rankings &amp; Top Lists</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Explore definitive rankings by category, board, city, and annual budget.</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              href="/super-admin/top-schools"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition shadow-2xs"
            >
              <span>⚙️ Manage Top Schools in Admin</span>
            </Link>
          )}
          <span className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200/60">
            {lists.length} Published Lists
          </span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {lists.map((list, idx) => (
          <article
            key={list.slug}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#3441d6] hover:shadow-lg"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-[0.7rem] font-bold text-[#3441d6] border border-blue-200/60">
                  {list.eyebrow}
                </span>
                <span className="text-xs font-bold text-slate-400 group-hover:text-[#3441d6] transition-colors">
                  #{idx + 1}
                </span>
              </div>

              <h3 className="mt-3.5 text-base sm:text-lg font-bold text-[#0e1f4d] leading-snug group-hover:text-[#3441d6] transition-colors">
                <Link href={`/top-schools/${list.slug}`}>
                  {list.shortTitle}
                </Link>
              </h3>

              <p className="mt-2.5 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                {list.intro}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
              <span className="text-[0.72rem] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60">
                Session {list.session}
              </span>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link
                    href="/super-admin/top-schools"
                    className="text-[11px] font-medium text-slate-400 hover:text-indigo-600 hover:underline mr-1"
                    title="Edit in Super Admin"
                  >
                    Edit
                  </Link>
                )}
                <Link
                  href={`/top-schools/${list.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3441d6] group-hover:translate-x-1 transition-transform"
                >
                  View Rankings →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
