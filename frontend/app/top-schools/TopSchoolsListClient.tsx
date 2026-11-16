'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { TopListConfig } from '@/lib/top-schools-data'
import { getStoredRankingPages, type RankingPageConfig } from '@/lib/ranking-system'

export default function TopSchoolsListClient({ initialLists }: { initialLists: TopListConfig[] }) {
  const [lists, setLists] = useState<TopListConfig[]>(initialLists)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    try {
      // Check admin status
      const authRaw = localStorage.getItem('gurukul_auth')
      if (authRaw) {
        const parsed = JSON.parse(authRaw)
        if (parsed?.role === 'super_admin' || parsed?.role === 'admin') {
          setIsAdmin(true)
        }
      }

      // Check for super-admin edited ranking lists
      const stored = getStoredRankingPages()
      if (Array.isArray(stored) && stored.length > 0) {
        // Map stored pages into top list configs or merge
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
  }, [initialLists])

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#0e1f4d]">Curated Rankings &amp; Top Lists</h2>
          <p className="text-xs text-slate-500 mt-0.5">Explore definitive rankings by category, board, city, and annual budget.</p>
        </div>
        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <Link
              href="/super-admin/seo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition shadow-2xs"
            >
              <span>⚙️ Edit in Super Admin</span>
            </Link>
          )}
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {lists.length} Published Lists
          </span>
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {lists.map((list, idx) => (
          <article
            key={list.slug}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:border-[#3441d6] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-[0.7rem] font-bold text-[#3441d6] border border-blue-200/60">
                  {list.eyebrow}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  #{idx + 1}
                </span>
              </div>

              <h3 className="mt-3.5 text-base sm:text-lg font-bold text-[#0e1f4d] leading-snug">
                <Link href={`/top-schools/${list.slug}`} className="hover:text-[#3441d6] transition-colors">
                  {list.shortTitle}
                </Link>
              </h3>

              <p className="mt-2.5 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {list.intro}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
              <span className="text-[0.72rem] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                Session {list.session}
              </span>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Link
                    href="/super-admin/seo"
                    className="text-[11px] font-medium text-slate-400 hover:text-indigo-600 hover:underline"
                    title="Edit this list in Super Admin panel"
                  >
                    Edit
                  </Link>
                )}
                <Link
                  href={`/top-schools/${list.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3441d6] hover:underline"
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
