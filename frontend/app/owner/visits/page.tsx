'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

interface VisitItem {
  id: number | string
  schoolName: string
  studentName: string
  parentName: string
  parentEmail: string
  parentPhone: string
  visitDate: string
  visitTime: string
  status: string
  notes: string
  rescheduleReason?: string
}

export default function OwnerVisitsPage() {
  const [visits, setVisits] = useState<VisitItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [busyId, setBusyId] = useState<string | number | null>(null)
  const [msg, setMsg] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const qs = filterStatus ? `?status=${encodeURIComponent(filterStatus)}` : ''
      const res = await api<{ data?: VisitItem[] }>(`/owner/visits${qs}`)
      setVisits(Array.isArray(res?.data) ? res.data : [])
    } catch {
      setVisits([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus])

  async function updateVisit(id: number | string, action: 'confirm' | 'complete' | 'cancel' | 'reschedule') {
    setBusyId(id)
    setMsg('')
    try {
      await api(`/owner/visits/${id}`, 'PATCH', { action })
      setMsg(`Visit #${id} updated (${action}).`)
      await load()
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : 'Unable to update visit.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0e1f4d]">Campus Visits &amp; Tours</h1>
          <p className="text-xs text-slate-500">Manage parent-scheduled campus visits directly from your database queue.</p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="">All Statuses</option>
          <option value="requested">Requested</option>
          <option value="confirmed">Confirmed</option>
          <option value="rescheduled">Rescheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-900">
          {msg}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Loading scheduled campus visits…
        </div>
      ) : visits.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No campus visit requests found.
        </div>
      ) : (
        <div className="space-y-3">
          {visits.map((v) => (
            <div key={v.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-[#0e1f4d]">
                  {v.studentName} <span className="font-normal text-slate-500">({v.parentName})</span>
                </div>
                <div className="text-slate-600">
                  {v.schoolName} &bull; {v.visitDate?.slice(0, 10)} {v.visitTime ? `at ${v.visitTime}` : ''}
                </div>
                <div className="text-slate-500">
                  {v.parentPhone} {v.parentEmail ? `· ${v.parentEmail}` : ''}
                </div>
                {v.notes && <div className="text-slate-600 italic">{v.notes}</div>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase text-slate-700">
                  {v.status}
                </span>
                {v.status === 'requested' && (
                  <button
                    type="button"
                    disabled={busyId === v.id}
                    onClick={() => updateVisit(v.id, 'confirm')}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700 cursor-pointer disabled:opacity-50"
                  >
                    Confirm
                  </button>
                )}
                {(v.status === 'confirmed' || v.status === 'rescheduled') && (
                  <button
                    type="button"
                    disabled={busyId === v.id}
                    onClick={() => updateVisit(v.id, 'complete')}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                  >
                    Mark Completed
                  </button>
                )}
                {v.status !== 'cancelled' && v.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={busyId === v.id}
                    onClick={() => updateVisit(v.id, 'cancel')}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
