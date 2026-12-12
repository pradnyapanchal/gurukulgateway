'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { parentApi, type SavedSchoolItem } from '@/lib/parent-api'

export default function SavedSchoolsPage() {
  const [saved, setSaved] = useState<SavedSchoolItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadSaved = () => {
    setLoading(true)
    parentApi
      .getSaved()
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
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Saved Schools &amp; Shortlists</h1>
          <p className="text-xs text-slate-500 mt-1">
            Bookmark top schools, compare side-by-side, and submit official admission enquiries directly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/explore-schools"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition"
          >
            + Browse Schools
          </Link>
          <Link
            href="/account/compare"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
          >
            Compare Saved Schools →
          </Link>
        </div>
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
            Click the heart icon on any school card or profile to save it to your favourites shortlist.
          </p>
          <Link
            href="/explore-schools"
            className="mt-4 inline-block rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white"
          >
            Explore Schools →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((s) => {
            const schoolKey = encodeURIComponent(s.schoolSlug || s.slug || String(s.schoolId))
            return (
              <div
                key={s.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px]">
                      {s.shortlistName}
                    </span>
                    <span>Saved {new Date(s.createdAt).toLocaleDateString()}</span>
                  </div>
                  <Link
                    href={`/schools/${schoolKey}`}
                    className="text-sm font-bold text-slate-900 hover:text-blue-600 transition block"
                  >
                    {s.schoolName}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {s.city}, {s.state} · {s.board}
                  </p>
                  {s.notes && (
                    <p className="mt-2 text-xs text-slate-600 bg-slate-50 p-2 rounded-xl italic">
                      &ldquo;{s.notes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleRemove(s.id)}
                    className="text-rose-600 font-semibold hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/schools/${schoolKey}`}
                      className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition"
                    >
                      View School
                    </Link>
                    <Link
                      href={`/enquire?school=${schoolKey}`}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-[11px] font-bold text-white transition shadow-2xs"
                    >
                      Enquire / Apply →
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
