'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { parentApi, type SavedSchoolItem } from '@/lib/parent-api'

export default function ComparePage() {
  const [savedSchools, setSavedSchools] = useState<SavedSchoolItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    parentApi.getSaved()
      .then((res) => setSavedSchools(res.data.saved || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const compared = savedSchools.slice(0, 4)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Compare Schools Side-by-Side</h1>
          <p className="text-xs text-slate-500 mt-1">
            Compare up to 4 saved schools side-by-side to choose the best institution for your child.
          </p>
        </div>
        <Link
          href="/explore-schools"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
        >
          + Add Schools to Compare
        </Link>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : compared.length < 2 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">⚖️</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">Please save at least 2 schools to compare</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Browse schools and save them to compare their boards, facilities, ratings, and fees side-by-side.
          </p>
          <Link
            href="/explore-schools"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            Explore Schools →
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="p-4 font-bold text-slate-500 uppercase tracking-wider w-40">Attribute</th>
                {compared.map((s) => (
                  <th key={s.id} className="p-4 font-bold text-slate-900 min-w-56">
                    <p className="text-sm font-black text-blue-700">{s.schoolName}</p>
                    <p className="text-[11px] font-normal text-slate-500">{s.city}, {s.state}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Board</td>
                {compared.map((s) => (
                  <td key={s.id} className="p-4 font-semibold text-slate-800">{s.board || 'CBSE'}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Location</td>
                {compared.map((s) => (
                  <td key={s.id} className="p-4 text-slate-700">{s.city}, {s.state}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Shortlist Name</td>
                {compared.map((s) => (
                  <td key={s.id} className="p-4 text-slate-700 font-medium">{s.shortlistName}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Your Notes</td>
                {compared.map((s) => (
                  <td key={s.id} className="p-4 text-slate-600 italic">{s.notes || '-'}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Action</td>
                {compared.map((s) => (
                  <td key={s.id} className="p-4">
                    <button
                      onClick={async () => {
                        await parentApi.addToBasket(s.schoolId)
                        alert(`Added ${s.schoolName} to your basket!`)
                      }}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition"
                    >
                      + Add to Basket
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
