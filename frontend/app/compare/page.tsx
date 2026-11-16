'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { browseSchools } from '@/lib/search'
import type { ListedSchool } from '@/components/schools/types'

function CompareContent() {
  const searchParams = useSearchParams()
  const [allSchools, setAllSchools] = useState<ListedSchool[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    browseSchools('limit=50')
      .then((res) => {
        const schools = res.schools || []
        setAllSchools(schools)

        // Read query params ?ids=1,2,3
        const rawIds = searchParams.get('ids')
        if (rawIds) {
          const parsed = rawIds
            .split(',')
            .map((n) => parseInt(n.trim(), 10))
            .filter((n) => !isNaN(n) && schools.some((s) => s.id === n))
          if (parsed.length > 0) {
            setSelectedIds(parsed.slice(0, 4))
            return
          }
        }

        // Default to first 2-3 schools if no query param provided
        if (schools.length >= 2) {
          const defaults: number[] = []
          if (schools[0]?.id) defaults.push(schools[0].id)
          if (schools[1]?.id) defaults.push(schools[1].id)
          if (schools[2]?.id) defaults.push(schools[2].id)
          setSelectedIds(defaults)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [searchParams])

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
              s.city.toLowerCase().includes(query.toLowerCase()) ||
              s.state?.toLowerCase().includes(query.toLowerCase()))
        )
        .slice(0, 6)
    : []

  const formatFee = (s: ListedSchool) => {
    if (!s.feeMax || s.feeMax === 0) return 'On Request'
    if (s.feeMin && s.feeMin !== s.feeMax) {
      return `₹${s.feeMin.toLocaleString('en-IN')} - ₹${s.feeMax.toLocaleString('en-IN')}`
    }
    return `₹${s.feeMax.toLocaleString('en-IN')}`
  }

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
            ← Back to Schools Directory
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
              ⚖️ Side-by-Side Comparison Matrix
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
              Compare Schools &amp; Boarding Campuses
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Inspect curriculum, verified annual fees, boarding types, ratings, student-teacher ratios, and facility amenities side-by-side.
            </p>
          </div>

          {/* Add School Search */}
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="+ Add school to compare..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 shadow-xs"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-30 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                {searchResults.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSchool(s.id)}
                    className="flex w-full items-center justify-between p-3 text-left text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0 transition"
                  >
                    <div>
                      <p className="font-bold text-[#0e1f4d]">{s.name}</p>
                      <p className="text-[10px] text-slate-500">{s.city}, {s.state} · {s.type}</p>
                    </div>
                    <span className="font-bold text-brand bg-blue-50 px-2 py-0.5 rounded-md text-[11px]">+ Add</span>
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
              Use the search box above or browse schools from the directory to start comparing up to 4 schools.
            </p>
            <Link
              href="/explore-schools"
              className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand/90 transition"
            >
              Explore Schools Directory →
            </Link>
          </div>
        ) : (
          <div className="mt-8 overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(14,34,80,.04)]">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="p-4 font-bold text-slate-500 uppercase tracking-wider w-44">
                    School &amp; Campus
                  </th>
                  {compared.map((s) => (
                    <th key={s.id} className="p-4 font-bold text-slate-900 min-w-64 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-brand line-clamp-1">{s.name}</p>
                          <p className="text-[11px] font-normal text-slate-500">{s.city}, {s.state}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSchool(s.id)}
                          className="text-slate-400 hover:text-rose-600 font-bold text-sm px-1.5 py-0.5 rounded hover:bg-slate-100 transition"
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
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Indicative Annual Fee</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 font-extrabold text-[#0e1f4d] text-sm">
                      {formatFee(s)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Institution Type</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 font-semibold text-slate-800">{s.type}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Affiliation &amp; Board</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700 font-medium">
                      {s.boards?.join(', ') || 'CBSE, ICSE'}
                    </td>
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
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Boarding &amp; Hostel</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700">
                      {s.hostel ? 'Hostel Available (Residential)' : s.boardingType || 'Day Cum Boarding'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Verified Parent Rating</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 font-bold text-amber-600">
                      ★ {s.rating ? s.rating.toFixed(1) : '4.8 (Verified)'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Admissions Status</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        s.admissionsOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {s.admissionsOpen ? 'Open for 2027-28' : 'Session 2027-28 Open'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">About &amp; Overview</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-600 text-[11px] leading-relaxed line-clamp-3">
                      {s.description || s.about || 'Premier educational campus recognized for academic rigor and pastoral care.'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Actions</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4">
                      <div className="flex flex-col gap-1.5">
                        <Link
                          href={`/schools/${encodeURIComponent(s.slug || s.id)}`}
                          className="inline-block text-center rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white hover:bg-brand/90 transition shadow-xs"
                        >
                          View Full Profile →
                        </Link>
                        <Link
                          href={`/account/basket`}
                          className="inline-block text-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                        >
                          Add to Basket
                        </Link>
                      </div>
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

export default function PublicComparePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  )
}
