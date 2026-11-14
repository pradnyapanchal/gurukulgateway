'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { parentApi, type SavedSchoolItem } from '@/lib/parent-api'

export default function SavedSchoolsPage() {
  const [saved, setSaved] = useState<SavedSchoolItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadSaved = () => {
    setLoading(true)
    parentApi.getSaved()
      .then((res) => setSaved(res.data.saved || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadSaved()
  }, [])

  const handleRemove = async (id: string) => {
    try {
      await parentApi.removeSaved(id)
      setSaved((prev) => prev.filter((it) => it.id !== id))
    } catch {
      alert('Failed to remove saved school')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Saved Schools & Shortlists</h1>
          <p className="text-xs text-slate-500 mt-1">
            Bookmark top schools, save private notes, and receive admission & fee change alerts.
          </p>
        </div>
        <Link
          href="/account/compare"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
        >
          Compare Saved Schools →
        </Link>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : saved.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">⭐</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No saved schools yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Click the bookmark icon on any school profile to save it to your shortlists.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((s) => (
            <div key={s.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:shadow-md transition">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px]">
                    {s.shortlistName}
                  </span>
                  <span>Saved {new Date(s.createdAt).toLocaleDateString()}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{s.schoolName}</h3>
                <p className="text-xs text-slate-500">{s.city}, {s.state} · {s.board}</p>
                {s.notes && (
                  <p className="mt-2 text-xs text-slate-600 bg-slate-50 p-2 rounded-xl italic">
                    "{s.notes}"
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => handleRemove(s.id)}
                  className="text-rose-600 font-semibold hover:underline"
                >
                  Remove
                </button>
                <Link
                  href={`/account/basket`}
                  onClick={() => parentApi.addToBasket(s.schoolId)}
                  className="font-bold text-blue-600 hover:underline"
                >
                  + Add to Basket
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
