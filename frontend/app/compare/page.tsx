'use client'

import { Suspense, useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { browseSchools } from '@/lib/search'
import { api, type AppUser } from '@/lib/admin-api'
import type { ListedSchool } from '@/components/schools/types'

function CompareContent() {
  const searchParams = useSearchParams()
  const [user, setUser] = useState<AppUser | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [allSchools, setAllSchools] = useState<ListedSchool[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // 1. Auth check: Compare page is only visible if the user is logged in
  useEffect(() => {
    let active = true
    try {
      const cached = localStorage.getItem('gg_user')
      if (cached) {
        const parsed = JSON.parse(cached)
        if (parsed && (parsed.id || parsed._id || parsed.email)) {
          setUser(parsed)
        }
      }
    } catch {}

    api<{ data: AppUser | null }>('/auth/me')
      .then((res) => {
        if (!active) return
        setUser(res.data)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthChecked(true)
      })

    return () => {
      active = false
    }
  }, [])

  // 2. Load schools
  useEffect(() => {
    browseSchools('light=1&limit=200')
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

  const compared = useMemo(() => allSchools.filter((s) => selectedIds.includes(s.id)), [allSchools, selectedIds])

  // Points / Category scoring logic: who wins in each metric
  const pointsMap = useMemo(() => {
    if (compared.length < 2) return {}

    // 1. Highest rating
    let bestRating = -1
    let bestRatingId: number | null = null
    compared.forEach((s) => {
      const r = s.rating || 0
      if (r > bestRating) {
        bestRating = r
        bestRatingId = s.id
      }
    })

    // 2. Fee Value (lowest fee > 0)
    let lowestFee = Infinity
    let lowestFeeId: number | null = null
    compared.forEach((s) => {
      const f = s.feeMax || s.feeMin || 0
      if (f > 0 && f < lowestFee) {
        lowestFee = f
        lowestFeeId = s.id
      }
    })

    // 3. Boarding / Hostel
    const hostelWinnerIds = compared.filter((s) => s.hostel || (s.type && s.type.toLowerCase().includes('boarding'))).map((s) => s.id)

    // 4. Admissions Open
    const admissionsOpenIds = compared.filter((s) => s.admissionsOpen).map((s) => s.id)

    // 5. Board Options count
    let maxBoards = 0
    let maxBoardsId: number | null = null
    compared.forEach((s) => {
      const count = s.boards?.length || 1
      if (count > maxBoards) {
        maxBoards = count
        maxBoardsId = s.id
      }
    })

    // Aggregate score per school
    const scores: Record<number, { total: number; wins: Record<string, boolean> }> = {}
    compared.forEach((s) => {
      scores[s.id] = { total: 0, wins: {} }
    })

    if (bestRatingId !== null && bestRating > 0) {
      const target = scores[bestRatingId]
      if (target) {
        target.total += 1
        target.wins['rating'] = true
      }
    }
    if (lowestFeeId !== null && lowestFee < Infinity) {
      const target = scores[lowestFeeId]
      if (target) {
        target.total += 1
        target.wins['fee'] = true
      }
    }
    hostelWinnerIds.forEach((id) => {
      const target = scores[id]
      if (target) {
        target.total += 1
        target.wins['hostel'] = true
      }
    })
    admissionsOpenIds.forEach((id) => {
      const target = scores[id]
      if (target) {
        target.total += 1
        target.wins['admissions'] = true
      }
    })
    if (maxBoardsId !== null) {
      const target = scores[maxBoardsId]
      if (target) {
        target.total += 1
        target.wins['boards'] = true
      }
    }

    return scores
  }, [compared])

  const maxPoints = useMemo(() => {
    let max = 0
    Object.values(pointsMap).forEach((p) => {
      if (p.total > max) max = p.total
    })
    return max
  }, [pointsMap])

  const winningSchool = useMemo(() => {
    if (maxPoints === 0 || compared.length < 2) return null
    return compared.find((s) => pointsMap[s.id]?.total === maxPoints)
  }, [compared, pointsMap, maxPoints])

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

  // Not logged in: Show gate and do NOT show compare page!
  if (authChecked && !user) {
    return (
      <main className="min-h-screen bg-[#f8fafc] flex flex-col relative p-4 sm:p-6">
        <div className="w-full max-w-7xl mx-auto pt-2 sm:pt-4 px-2 sm:px-4 flex justify-start">
          <SmartBackButton variant="light" fallbackHref="/home" />
        </div>
        <div className="flex-1 flex items-center justify-center -mt-8 sm:-mt-12">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 sm:p-10 shadow-2xl border border-slate-200/80 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-700 text-3xl flex items-center justify-center font-bold shadow-inner">
              ⚖️
            </div>
            <h1 className="mt-5 text-2xl font-black text-[#0e1f4d]">Sign In to Compare Schools</h1>
            <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Side-by-side metric comparison, fee analysis, and point winner scoring are available exclusively to registered parents and students.
            </p>
            <div className="mt-7 flex flex-col gap-3">
              <Link
                href="/login?next=/compare"
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-700 transition"
              >
                Sign In to Continue →
              </Link>
              <Link
                href="/register"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Create Free Parent Account
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SmartBackButton variant="light" fallbackHref="/home" />
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="font-medium text-slate-800">Compare Schools</span>
            </div>
          </div>

          <Link
            href="/top-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            Top Ranked Schools →
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700">
              ⚖️ Side-by-Side Points Comparison Matrix
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
              Compare Schools &amp; Winner by Points
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Inspect verified fees, boarding amenities, parent ratings, and curriculum options. Each metric awards points to determine the highest-scoring institution.
            </p>
          </div>

          {/* Add School Search */}
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="+ Add school to compare..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 shadow-xs"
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
                    <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md text-[11px]">+ Add</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Winner Highlight Banner if 2+ schools compared */}
        {winningSchool && compared.length >= 2 && (
          <div className="mt-6 rounded-2xl bg-gradient-to-r from-amber-500/15 via-blue-500/10 to-emerald-500/15 p-4 sm:p-5 border border-amber-300/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="size-12 rounded-xl bg-amber-400 text-amber-950 font-black text-2xl grid place-items-center shadow-sm shrink-0">
                🏆
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Points Leader</span>
                <h3 className="text-base sm:text-lg font-black text-[#0e1f4d]">
                  {winningSchool.name} wins with {pointsMap[winningSchool.id]?.total} points!
                </h3>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-600">
              Scored highest across {pointsMap[winningSchool.id]?.total} evaluated key categories.
            </span>
          </div>
        )}

        {/* Matrix Table */}
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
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
              className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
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
                    School &amp; Score
                  </th>
                  {compared.map((s) => {
                    const score = pointsMap[s.id]?.total || 0
                    const isWinner = score === maxPoints && maxPoints > 0 && compared.length >= 2
                    return (
                      <th key={s.id} className={`p-4 font-bold text-slate-900 min-w-64 align-top ${isWinner ? 'bg-amber-50/40' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {isWinner ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider mb-1.5 shadow-xs">
                                🏆 Points Winner · {score} Pts
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-slate-200 text-slate-800 px-2.5 py-0.5 text-[10px] font-bold mb-1.5">
                                {score} Points
                              </span>
                            )}
                            <p className="text-sm font-bold text-blue-700 line-clamp-1">{s.name}</p>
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
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {/* 1. Fee */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Indicative Annual Fee</td>
                  {compared.map((s) => {
                    const wonFee = Boolean(pointsMap[s.id]?.wins['fee'])
                    return (
                      <td key={s.id} className={`p-4 font-extrabold text-[#0e1f4d] text-sm ${wonFee ? 'bg-emerald-50/30' : ''}`}>
                        <div className="flex items-center gap-2">
                          <span>{formatFee(s)}</span>
                          {wonFee && (
                            <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              ✓ +1 pt (Best Fee)
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* 2. Rating */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Verified Parent Rating</td>
                  {compared.map((s) => {
                    const wonRating = Boolean(pointsMap[s.id]?.wins['rating'])
                    return (
                      <td key={s.id} className={`p-4 font-bold text-amber-600 ${wonRating ? 'bg-emerald-50/30' : ''}`}>
                        <div className="flex items-center gap-2">
                          <span>{Number(s.rating) > 0 ? `★ ${Number(s.rating).toFixed(1)}` : 'No reviews yet'}</span>
                          {wonRating && (
                            <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              ✓ +1 pt (Top Rating)
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* 3. Boarding */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Boarding &amp; Hostel</td>
                  {compared.map((s) => {
                    const wonHostel = Boolean(pointsMap[s.id]?.wins['hostel'])
                    return (
                      <td key={s.id} className={`p-4 text-slate-700 ${wonHostel ? 'bg-emerald-50/30' : ''}`}>
                        <div className="flex items-center gap-2">
                          <span>{s.hostel ? 'Hostel Available (Residential)' : s.boardingType || 'Day Cum Boarding'}</span>
                          {wonHostel && (
                            <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              ✓ +1 pt (Boarding)
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* 4. Admissions */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Admissions Status</td>
                  {compared.map((s) => {
                    const wonAdmissions = Boolean(pointsMap[s.id]?.wins['admissions'])
                    return (
                      <td key={s.id} className={`p-4 ${wonAdmissions ? 'bg-emerald-50/30' : ''}`}>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            s.admissionsOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {s.admissionsOpen ? 'Open for 2027-28' : 'Session 2027-28'}
                          </span>
                          {wonAdmissions && (
                            <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              ✓ +1 pt (Open)
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* 5. Boards */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Affiliation &amp; Board</td>
                  {compared.map((s) => {
                    const wonBoards = Boolean(pointsMap[s.id]?.wins['boards'])
                    return (
                      <td key={s.id} className={`p-4 text-slate-700 font-medium ${wonBoards ? 'bg-emerald-50/30' : ''}`}>
                        <div className="flex items-center gap-2">
                          <span>{s.boards?.join(', ') || 'CBSE, ICSE'}</span>
                          {wonBoards && (
                            <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              ✓ +1 pt
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {/* Institution Type */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Institution Type</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 font-semibold text-slate-800">{s.type}</td>
                  ))}
                </tr>

                {/* Classes */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Classes Offered</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700">{s.classes || 'Nursery - 12'}</td>
                  ))}
                </tr>

                {/* Gender */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Gender</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-700">{s.gender || 'Co-ed'}</td>
                  ))}
                </tr>

                {/* Overview */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">About &amp; Overview</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4 text-slate-600 text-[11px] leading-relaxed line-clamp-3">
                      {s.description || s.about || 'Premier educational campus recognized for academic rigor and pastoral care.'}
                    </td>
                  ))}
                </tr>

                {/* Actions */}
                <tr>
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">Actions</td>
                  {compared.map((s) => (
                    <td key={s.id} className="p-4">
                      <div className="flex flex-col gap-1.5">
                        <Link
                          href={`/enquire?school=${encodeURIComponent(s.slug || String(s.id))}`}
                          className="inline-block text-center rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition shadow-xs"
                        >
                          Enquire Now →
                        </Link>
                        <Link
                          href={`/schools/${encodeURIComponent(s.slug || String(s.id))}`}
                          className="inline-block text-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
                        >
                          View Full Profile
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
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  )
}
