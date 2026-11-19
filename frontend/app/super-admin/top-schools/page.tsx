'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  getCustomTopSchoolLists,
  saveCustomTopSchoolLists,
  type StoredCuratedList,
} from '@/app/top-schools/TopSchoolsListClient'
import { TOP_LISTS } from '@/lib/top-schools-data'

interface DirectorySchool {
  id: string | number
  name: string
  city: string
  state: string
  annualFee: number
  rating: number
  boardingType: string
}

const DEFAULT_DIRECTORY_SCHOOLS: DirectorySchool[] = [
  { id: 1, name: 'The Doon School', city: 'Dehradun', state: 'Uttarakhand', annualFee: 1150000, rating: 4.9, boardingType: 'Boarding School' },
  { id: 2, name: 'Welham Girls School', city: 'Dehradun', state: 'Uttarakhand', annualFee: 920000, rating: 4.8, boardingType: 'Boarding School' },
  { id: 3, name: 'Scindia School', city: 'Gwalior', state: 'Madhya Pradesh', annualFee: 780000, rating: 4.7, boardingType: 'Boarding School' },
  { id: 4, name: 'Mayo College', city: 'Ajmer', state: 'Rajasthan', annualFee: 850000, rating: 4.8, boardingType: 'Boarding School' },
  { id: 5, name: 'Woodstock School', city: 'Mussoorie', state: 'Uttarakhand', annualFee: 1800000, rating: 4.9, boardingType: 'International Boarding' },
  { id: 6, name: 'Jawahar Navodaya Vidyalaya', city: 'Pune', state: 'Maharashtra', annualFee: 15000, rating: 4.6, boardingType: 'Boarding School' },
  { id: 7, name: 'Sainik School Ghorakhal', city: 'Nainital', state: 'Uttarakhand', annualFee: 145000, rating: 4.7, boardingType: 'Boarding School' },
  { id: 8, name: 'Rashtriya Military School', city: 'Belgaum', state: 'Karnataka', annualFee: 120000, rating: 4.8, boardingType: 'Boarding School' },
  { id: 9, name: 'Dhruv Global School', city: 'Pune', state: 'Maharashtra', annualFee: 220000, rating: 4.7, boardingType: 'Day & Boarding' },
  { id: 10, name: 'Bishop Cotton School', city: 'Shimla', state: 'Himachal Pradesh', annualFee: 650000, rating: 4.7, boardingType: 'Boarding School' },
  { id: 11, name: 'Lawrence School Sanawar', city: 'Kasauli', state: 'Himachal Pradesh', annualFee: 890000, rating: 4.8, boardingType: 'Boarding School' },
  { id: 12, name: 'Delhi Public School R.K. Puram', city: 'New Delhi', state: 'Delhi', annualFee: 210000, rating: 4.8, boardingType: 'Day School' },
  { id: 13, name: 'Bhartiya Vidya Bhavan', city: 'Mumbai', state: 'Maharashtra', annualFee: 180000, rating: 4.6, boardingType: 'Day School' },
  { id: 14, name: 'Shri Ram School Aravali', city: 'Gurugram', state: 'Haryana', annualFee: 320000, rating: 4.9, boardingType: 'Day School' },
]

export default function SuperAdminTopSchoolsPage() {
  const [lists, setLists] = useState<StoredCuratedList[]>([])
  const [editingList, setEditingList] = useState<StoredCuratedList | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // School selector state inside editor
  const [schoolSort, setSchoolSort] = useState<'lowest_fee' | 'highest_fee' | 'rating' | 'name'>('lowest_fee')
  const [schoolSearch, setSchoolSearch] = useState('')
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<Set<string | number>>(new Set())

  // Initialize with existing custom lists or default top lists
  useEffect(() => {
    const existing = getCustomTopSchoolLists()
    if (existing.length > 0) {
      setLists(existing)
    } else {
      const defaults: StoredCuratedList[] = TOP_LISTS.map((t, idx) => ({
        id: `list-${idx + 1}`,
        slug: t.slug,
        title: t.title,
        shortTitle: t.shortTitle,
        session: t.session,
        eyebrow: t.eyebrow,
        intro: t.intro,
        schoolCount: 10,
        sortCriteria: 'rating',
      }))
      setLists(defaults)
      saveCustomTopSchoolLists(defaults)
    }
  }, [])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  // Sorted and filtered schools for selector
  const availableSchools = useMemo(() => {
    let result = [...DEFAULT_DIRECTORY_SCHOOLS]

    if (schoolSearch.trim()) {
      const q = schoolSearch.toLowerCase()
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.state.toLowerCase().includes(q)
      )
    }

    if (schoolSort === 'lowest_fee') {
      result.sort((a, b) => a.annualFee - b.annualFee)
    } else if (schoolSort === 'highest_fee') {
      result.sort((a, b) => b.annualFee - a.annualFee)
    } else if (schoolSort === 'rating') {
      result.sort((a, b) => b.rating - a.rating)
    } else if (schoolSort === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name))
    }

    return result
  }, [schoolSearch, schoolSort])

  const openNewModal = (presetTitle = 'Low Fees Schools in India') => {
    const isLowFee = presetTitle.toLowerCase().includes('low') || presetTitle.toLowerCase().includes('fee')
    const initialSort = isLowFee ? 'lowest_fee' : 'rating'
    setSchoolSort(initialSort)

    // Preselect top 5 schools matching criteria
    const preselected = isLowFee
      ? [...DEFAULT_DIRECTORY_SCHOOLS].sort((a, b) => a.annualFee - b.annualFee).slice(0, 5).map((s) => s.id)
      : [...DEFAULT_DIRECTORY_SCHOOLS].sort((a, b) => b.rating - a.rating).slice(0, 5).map((s) => s.id)

    setSelectedSchoolIds(new Set(preselected))

    setEditingList({
      id: `custom-${Date.now()}`,
      slug: presetTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title: presetTitle,
      shortTitle: presetTitle,
      session: '2027-28',
      eyebrow: isLowFee ? 'Affordable Residential Education' : 'Curated Rankings',
      intro: isLowFee
        ? 'Verified boarding institutions in India offering complete residential education, quality teaching, and hostel facilities under affordable annual fee structures.'
        : 'Top ranked schools evaluated through verified academic pass rates, teacher-student ratios, and campus infrastructure audits.',
      schoolCount: preselected.length,
      sortCriteria: initialSort,
    })
    setIsNew(true)
  }

  const openEditModal = (list: StoredCuratedList) => {
    setEditingList({ ...list })
    setIsNew(false)
    setSchoolSort(list.sortCriteria || 'lowest_fee')
    if (list.schools && list.schools.length > 0) {
      setSelectedSchoolIds(new Set(list.schools.map((s) => s.id)))
    } else {
      setSelectedSchoolIds(new Set([1, 2, 3, 6, 7]))
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingList) return

    const selectedSchoolsData = DEFAULT_DIRECTORY_SCHOOLS.filter((s) =>
      selectedSchoolIds.has(s.id)
    ).map((s) => ({
      id: s.id,
      name: s.name,
      city: s.city,
      fee: s.annualFee,
      rating: s.rating,
    }))

    const finalItem: StoredCuratedList = {
      ...editingList,
      schoolCount: selectedSchoolIds.size,
      schools: selectedSchoolsData,
      sortCriteria: schoolSort,
    }

    let next: StoredCuratedList[]
    if (isNew) {
      next = [finalItem, ...lists]
    } else {
      next = lists.map((l) => (l.id === finalItem.id ? finalItem : l))
    }

    setLists(next)
    saveCustomTopSchoolLists(next)
    setEditingList(null)
    setIsNew(false)
    showToast(isNew ? 'Curated ranking list created successfully!' : 'Ranking list updated successfully!')
  }

  const handleDelete = (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete the list "${title}"?`)) return
    const next = lists.filter((l) => l.id !== id)
    setLists(next)
    saveCustomTopSchoolLists(next)
    showToast('Ranking list removed.')
  }

  const toggleSchool = (id: string | number) => {
    setSelectedSchoolIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const autoSelectTopN = (n: number) => {
    const top = availableSchools.slice(0, n).map((s) => s.id)
    setSelectedSchoolIds(new Set(top))
    showToast(`Selected top ${n} schools sorted by ${schoolSort.replace('_', ' ')}.`)
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-20">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-2xl animate-in fade-in slide-in-from-top-4">
          ✓ {toast}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-blue-100 text-blue-700 font-bold text-sm">
              🏆
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Top Schools &amp; Curated Lists Manager
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-2xl">
            Create, edit, or delete curated ranking lists like <strong>Low Fees School</strong>, <strong>Top 20 Boarding Schools</strong>, or city-wise rankings. Live preview included.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/top-schools"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <span>View Public /top-schools ↗</span>
          </Link>
          <button
            type="button"
            onClick={() => openNewModal('Low Fees Schools in India')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm cursor-pointer"
          >
            <span>+ Add Low Fees School List</span>
          </button>
          <button
            type="button"
            onClick={() => openNewModal('Top Ranked Schools')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3441d6] px-4 py-2 text-xs font-bold text-white hover:bg-[#2835b0] transition shadow-sm cursor-pointer"
          >
            <span>+ Create Custom List</span>
          </button>
        </div>
      </div>

      {/* Curated Lists Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {lists.map((item, idx) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#3441d6] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 border border-blue-200/60">
                  {item.eyebrow}
                </span>
                <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
              </div>

              <h3 className="mt-3 text-base font-bold text-slate-900 leading-snug">
                {item.title}
              </h3>
              <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {item.intro}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">
                  Session: <strong>{item.session}</strong>
                </span>
                <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                  {item.schoolCount || 5} Schools Selected
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
              <Link
                href={`/top-schools/${item.slug}`}
                target="_blank"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View Live →
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id, item.title)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Editor Modal with Live Card & UI Preview */}
      {editingList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isNew ? 'Create New Curated Ranking List' : `Edit List: ${editingList.title}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure title, sort schools by low fees or rating, and view live card preview.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingList(null)}
                className="grid size-8 place-items-center rounded-xl bg-slate-200/70 text-slate-600 hover:bg-slate-300 transition text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6">
              {/* Top Inputs: Title & Eyebrow */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    List Title (e.g., Low Fees School, Top 10 Day Schools) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingList.title}
                    onChange={(e) =>
                      setEditingList({
                        ...editingList,
                        title: e.target.value,
                        shortTitle: e.target.value,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                      })
                    }
                    placeholder="e.g. Low Fees Schools in India"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category Eyebrow Badge *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingList.eyebrow}
                    onChange={(e) => setEditingList({ ...editingList, eyebrow: e.target.value })}
                    placeholder="e.g. Affordable Residential Education"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Introductory Description *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={editingList.intro}
                    onChange={(e) => setEditingList({ ...editingList, intro: e.target.value })}
                    placeholder="Short description displayed on the card..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* LIVE CARD & UI PREVIEW */}
              <div>
                <label className="block text-xs font-bold text-indigo-700 mb-2 uppercase tracking-wider">
                  👁 Live Card &amp; UI Preview (As displayed on /top-schools)
                </label>
                <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4">
                  <article className="max-w-md mx-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-[0.7rem] font-bold text-[#3441d6] border border-blue-200/60">
                        {editingList.eyebrow || 'Curated Category'}
                      </span>
                      <span className="text-xs font-bold text-slate-400">#1</span>
                    </div>

                    <h3 className="mt-3.5 text-base sm:text-lg font-bold text-[#0e1f4d] leading-snug">
                      {editingList.title || 'Curated School List'}
                    </h3>

                    <p className="mt-2.5 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {editingList.intro || 'List description preview...'}
                    </p>

                    <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
                      <span className="text-[0.72rem] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60">
                        Session {editingList.session || '2027-28'}
                      </span>
                      <span className="text-xs font-bold text-[#3441d6]">
                        View Rankings ({selectedSchoolIds.size} Schools) →
                      </span>
                    </div>
                  </article>
                </div>
              </div>

              {/* SCHOOL SELECTOR WITH "SORT BY" BUTTON */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Select Schools for this List ({selectedSchoolIds.size} Selected)
                    </h4>
                    <p className="text-xs text-slate-500">
                      Sort by lowest fees for Low Fees Schools, or by rating for premier lists.
                    </p>
                  </div>

                  {/* SORT BY BUTTONS */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">Sort By:</span>
                    <button
                      type="button"
                      onClick={() => setSchoolSort('lowest_fee')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        schoolSort === 'lowest_fee'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      💰 Lowest Fee (Low Fees)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchoolSort('rating')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        schoolSort === 'rating'
                          ? 'bg-[#3441d6] text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      ⭐ Highest Rating
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchoolSort('name')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        schoolSort === 'name'
                          ? 'bg-[#3441d6] text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      🔤 Name (A-Z)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchoolSort('highest_fee')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        schoolSort === 'highest_fee'
                          ? 'bg-[#3441d6] text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      💎 Highest Fee
                    </button>
                  </div>
                </div>

                {/* Search & Quick Select */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    value={schoolSearch}
                    onChange={(e) => setSchoolSearch(e.target.value)}
                    placeholder="Search schools by name or city..."
                    className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => autoSelectTopN(5)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Auto-Select Top 5
                    </button>
                    <button
                      type="button"
                      onClick={() => autoSelectTopN(10)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Auto-Select Top 10
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSchoolIds(new Set())}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

                {/* School Selection List */}
                <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {availableSchools.map((s) => {
                    const isChecked = selectedSchoolIds.has(s.id)
                    return (
                      <div
                        key={s.id}
                        onClick={() => toggleSchool(s.id)}
                        className={`flex items-center justify-between p-3 text-xs cursor-pointer transition ${
                          isChecked ? 'bg-blue-50/70 hover:bg-blue-50' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSchool(s.id)}
                            className="size-4 rounded text-blue-600 cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-slate-900">{s.name}</span>
                            <span className="text-slate-500 ml-2">
                              {s.city}, {s.state} · {s.boardingType}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="font-semibold text-slate-700">
                            ₹{(s.annualFee / 100000).toFixed(2)} Lakh / yr
                          </span>
                          <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-800 border border-amber-200/60">
                            ★ {s.rating}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingList(null)}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm cursor-pointer"
                >
                  {isNew ? 'Create Ranking List' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
