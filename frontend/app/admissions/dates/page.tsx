'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { getStoredAdmissionRecords, type AdmissionDateRecord } from '@/lib/admission-store'

export default function AdmissionDatesPage() {
  const [records, setRecords] = useState<AdmissionDateRecord[]>([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    const refresh = () => setRecords(getStoredAdmissionRecords())
    refresh()
    window.addEventListener('gurukul_school_dates_changed', refresh)
    return () => window.removeEventListener('gurukul_school_dates_changed', refresh)
  }, [])

  const filtered = records.filter(
    (r) =>
      r.schoolName.toLowerCase().includes(query.toLowerCase()) ||
      r.city.toLowerCase().includes(query.toLowerCase()) ||
      r.board.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SmartBackButton variant="light" fallbackHref="/admissions" />
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Link href="/admissions" className="hover:underline">
                Admissions
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-800">Important Dates</span>
            </div>
          </div>

          <Link
            href="/top-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            Top Ranked Schools →
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
                Session 2026 – 2027
              </span>
              <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
                Admission Dates & Deadlines
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Live calendar of application opening dates, test dates, and last submission deadlines.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by school or city..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/80 p-5 transition hover:border-slate-300 bg-slate-50/40"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0e1f4d]">{item.schoolName}</h3>
                    <p className="text-xs text-slate-500">{item.city}, {item.state} • {item.board}</p>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    item.status === 'open' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {item.status === 'open' ? 'Admissions Open' : 'Closing Soon'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-200/60 pt-3 text-xs">
                  <div>
                    <span className="text-slate-400">Applications Open</span>
                    <p className="font-bold text-slate-700 mt-0.5">{item.opensAt}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Application Deadline</span>
                    <p className="font-bold text-rose-600 mt-0.5">{item.deadline}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Written Test / Interaction</span>
                    <p className="font-bold text-slate-700 mt-0.5">{item.testDate || 'Rolling / Direct'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Session Commencement</span>
                    <p className="font-bold text-slate-700 mt-0.5">{item.sessionStarts}</p>
                  </div>
                </div>

                {item.note && (
                  <p className="mt-3 text-xs text-slate-500 italic bg-white p-2.5 rounded-lg border border-slate-200/60">
                    ℹ️ Note: {item.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
