'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { browseSchools } from '@/lib/search'
import type { ListedSchool } from '@/components/schools/types'

export default function PublicComparePage() {
  const [allSchools, setAllSchools] = useState<ListedSchool[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    browseSchools('limit=24')
      .then((res) => {
        const schools = res.schools || []
        setAllSchools(schools)
        if (schools.length >= 2) {
          const firstTwo: number[] = []
          if (schools[0]?.id) firstTwo.push(schools[0].id)
          if (schools[1]?.id) firstTwo.push(schools[1].id)
          if (schools[2]?.id) firstTwo.push(schools[2].id)
          setSelectedIds(firstTwo)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const compared = allSchools.filter((s) => selectedIds.includes(s.id))

  const addSchool = (id: number) => {
    if (selectedIds.includes(id)) return
    if (selectedIds.length >= 4) {
      alert('You can compare up to 4 schools side-by-side.')
      return
    }
    setSelectedIds([...selectedIds, id])
    setQuery('')
  }

  const removeSchool = (id: number) => {
    setSelectedIds(selectedIds.filter((x) => x !== id))
  }

  const searchResults = query.trim()
    ? allSchools
        .filter(
          (s) =>
            !selectedIds.includes(s.id) &&
            (s.name.toLowerCase().includes(query.toLowerCase()) ||
              s.city.toLowerCase().includes(query.toLowerCase()))
        )
        .slice(0, 5)
    : []

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/home" className="font-semibold text-brand hover:underline">
              ← Home
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-800">Compare Schools</span>
          </div>

          <Link
            href="/explore-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            ← Back to Schools
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
              Side-by-Side Matrix
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
              Compare Schools & Campuses
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Inspect curriculum, fees, boarding options, ratings, and student-teacher ratios side-by-side.
            </p>
          </div>

          {/* Add School Search */}
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="+ Add school to compare..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 shadow-xs"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                {searchResults.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSchool(s.id)}
                    className="flex w-full items-center justify-between p-3 text-left text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <p className="font-bold text-[#0e1f4d]">{s.name}</p>
                      <p className="text-[10px] text-slate-500">{s.city}, {s.state}</p>
                    </div>
                    <span className="font-bold text-brand">+ Add</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Matrix Table */}
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent" />
          </div>
        ) : compared.length === 0 ? (
          <div className="mt-12 rounded-3xl bg-white p-12 text-center border border-slate-200/80 shadow-xs">
            <span className="text-4xl">⚖️</span>
            <h3 className="mt-3 text-base font-bold text-[#0e1f4d]">Select schools to compare</h3>
            <p className="mt-1 text-xs text-slate-500">
              Use the search box above or browse schools from the directory to start comparing.
            </p>
            <Link
              href="/explore-schools"
              className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white"
            >
              Explore Schools →
            </Link>
          </div>
        ) : (
          <div className="mt-8 overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(14,34,80,.04)]">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="p-4 font-bold text-slate-500 uppercase tracking-wider w-44">
                    School & Location
                  </th>
                  {compared.map((s) => (
                    <th key={s.id} className="p-4 font-bold text-slate-900 min-w-56 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-brand line-clamp-1">{s.name}</p>
                          <p className="text-[11px] font-normal text-slate-500">{s.city}, {s.state}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSchool(s.id)}
                          className="text-slate-400 hover:text-rose-600 font-bold text-sm"
                          title="Remove from comparison"
                        >
                          ✕
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Institution Type</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 font-semibold text-slate-800">{s.type}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Affiliation & Board</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700">{s.boards?.join(', ') || 'CBSE, ICSE'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Classes Offered</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700">{s.classes || 'Nursery - 12'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Gender</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700">{s.gender || 'Co-ed'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Verified Rating</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 font-bold text-amber-600">
                      ★ {s.rating ? s.rating.toFixed(1) : 'New'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Admissions Status</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        s.admissionsOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {s.admissionsOpen ? 'Open for 2026-27' : 'Closed / Enquire'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Action</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4">
                      <Link
                        href={`/schools/${encodeURIComponent(s.slug || s.id)}`}
                        className="inline-block rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white hover:bg-brand/90 transition"
                      >
                        View Profile →
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}
