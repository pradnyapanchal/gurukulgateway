'use client'

import { useEffect, useState } from 'react'
import { parentApi, type CampusVisitItem } from '@/lib/parent-api'

export default function VisitsPage() {
  const [visits, setVisits] = useState<CampusVisitItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadVisits = () => {
    setLoading(true)
    parentApi.getVisits()
      .then((res) => setVisits(res.data.visits || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadVisits()
  }, [])

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this campus visit?')) return
    try {
      await parentApi.decideVisit(id, 'cancel')
      loadVisits()
    } catch {
      alert('Failed to cancel visit')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">Campus Visits</h1>
        <p className="text-xs text-slate-500 mt-1">
          Schedule campus tours, meet admissions directors, and inspect boarding facilities in person.
        </p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : visits.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">🏛️</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No campus visits booked yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Book visits directly from any school's profile page to tour the campus and hostels.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visits.map((v) => (
            <div key={v.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-bold text-sm text-slate-900">{v.schoolName}</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    v.status === 'confirmed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : v.status === 'cancelled'
                      ? 'bg-slate-100 text-slate-500'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}
                >
                  {v.status}
                </span>
              </div>
              <p className="text-xs text-slate-500">{v.city} · Student: {v.studentName}</p>
              <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 space-y-1">
                <p><strong>Scheduled Date:</strong> {new Date(v.visitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <p><strong>Time:</strong> {v.visitTime}</p>
                {v.notes && <p><strong>Notes:</strong> {v.notes}</p>}
              </div>
              {v.status !== 'cancelled' && (
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => handleCancel(v.id)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Cancel Visit
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
