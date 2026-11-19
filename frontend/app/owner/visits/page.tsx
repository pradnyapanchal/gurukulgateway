'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

interface CampusVisitItem {
  id: string
  schoolId: number
  schoolName: string
  studentName: string
  parentName: string
  parentEmail: string
  parentPhone: string
  visitDate: string
  visitTime: string
  status: 'requested' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled'
  notes?: string
  rescheduleReason?: string
  createdAt: string
}

export default function OwnerVisitsPage() {
  const [visits, setVisits] = useState<CampusVisitItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [selectedVisit, setSelectedVisit] = useState<CampusVisitItem | null>(null)
  const [modalMode, setModalMode] = useState<'reschedule' | 'confirm' | null>(null)

  // Reschedule / Confirm modal inputs
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('10:00 AM')
  const [notes, setNotes] = useState('')
  const [updating, setUpdating] = useState(false)

  const loadVisits = () => {
    setLoading(true)
    const q = new URLSearchParams()
    if (filterStatus !== 'all') q.set('status', filterStatus)
    if (search.trim()) q.set('search', search.trim())
    
    api<{ data: CampusVisitItem[] }>(`/owner/visits?${q.toString()}`)
      .then((res) => {
        setVisits(res.data || [])
      })
      .catch((err) => {
        console.error('Failed to load visits', err)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadVisits()
  }, [filterStatus])

  const handleUpdateStatus = async (id: string, action: 'confirm' | 'complete' | 'cancel') => {
    try {
      await api(`/owner/visits/${id}`, 'PATCH', { action })
      loadVisits()
    } catch (e) {
      alert('Failed to update visit status')
    }
  }

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVisit) return
    setUpdating(true)
    try {
      await api(`/owner/visits/${selectedVisit.id}`, 'PATCH', {
        action: modalMode === 'confirm' ? 'confirm' : 'reschedule',
        visitDate: newDate || selectedVisit.visitDate,
        visitTime: newTime,
        notes,
      })
      setSelectedVisit(null)
      setModalMode(null)
      loadVisits()
    } catch {
      alert('Could not update schedule')
    } finally {
      setUpdating(false)
    }
  }

  const counts = {
    all: visits.length,
    requested: visits.filter((v) => v.status === 'requested').length,
    confirmed: visits.filter((v) => v.status === 'confirmed').length,
    completed: visits.filter((v) => v.status === 'completed').length,
    cancelled: visits.filter((v) => v.status === 'cancelled').length,
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Campus Visits & Tours</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage prospective parent campus visit bookings, confirm tour schedules, and guide visiting families.
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Pending Requests', count: counts.requested, color: 'text-amber-600 bg-amber-50 border-amber-200' },
          { label: 'Confirmed Visits', count: counts.confirmed, color: 'text-blue-600 bg-blue-50 border-blue-200' },
          { label: 'Completed Tours', count: counts.completed, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
          { label: 'Total Scheduled', count: counts.all, color: 'text-slate-700 bg-slate-50 border-slate-200' },
        ].map((stat) => (
          <div key={stat.label} className={`p-4 rounded-2xl border ${stat.color}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{stat.label}</p>
            <p className="text-2xl font-black mt-1">{stat.count}</p>
          </div>
        ))}
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Visits' },
            { id: 'requested', label: 'Requested' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                filterStatus === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            loadVisits()
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Search student or parent..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs w-full sm:w-56 focus:outline-blue-600"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Visits List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : visits.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">🏫</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No campus visits found</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Campus tour requests submitted by parents from your school profile will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {visits.map((visit) => {
            const isConfirmed = visit.status === 'confirmed'
            const isRequested = visit.status === 'requested' || visit.status === 'rescheduled'
            const isCompleted = visit.status === 'completed'
            return (
              <div
                key={visit.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 hover:shadow-xs transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{visit.studentName}</h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          isConfirmed
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : isCompleted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : visit.status === 'cancelled'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {visit.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      School: {visit.schoolName} · Parent: {visit.parentName} ({visit.parentPhone || visit.parentEmail})
                    </p>
                  </div>

                  {/* Scheduled Date/Time Badge */}
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold">
                      <span>📅 {visit.visitDate}</span>
                      <span className="ml-2 font-bold text-blue-700">⏰ {visit.visitTime}</span>
                    </div>
                  </div>
                </div>

                {/* Visit Notes */}
                {visit.notes && (
                  <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700">
                    <p className="font-bold text-[11px] text-slate-400 uppercase tracking-wider mb-1">
                      Parent / Admissions Note:
                    </p>
                    <p>{visit.notes}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">
                    Requested on {new Date(visit.createdAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-2">
                    {isRequested && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(visit.id, 'confirm')}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"
                      >
                        Confirm Slot
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVisit(visit)
                        setModalMode('reschedule')
                        setNewDate(visit.visitDate)
                        setNewTime(visit.visitTime)
                        setNotes(visit.notes || '')
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                    >
                      Reschedule Slot
                    </button>

                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(visit.id, 'complete')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
                      >
                        Mark Completed
                      </button>
                    )}

                    {visit.status !== 'cancelled' && !isCompleted && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(visit.id, 'cancel')}
                        className="px-3 py-1.5 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-medium transition"
                      >
                        Decline
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Reschedule / Time Slot Confirmation Modal */}
      {selectedVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <form
            onSubmit={handleRescheduleSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Reschedule Campus Tour Slot
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                For {selectedVisit.studentName} ({selectedVisit.parentName})
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Visit Date</label>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Time Slot</label>
              <select
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-blue-600 bg-white"
              >
                <option value="09:30 AM">09:30 AM (Morning Tour)</option>
                <option value="10:00 AM">10:00 AM (Recommended)</option>
                <option value="11:30 AM">11:30 AM</option>
                <option value="02:00 PM">02:00 PM (Afternoon Tour)</option>
                <option value="03:30 PM">03:30 PM</option>
                <option value="04:30 PM">04:30 PM</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Instructions for Parent (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Please report at Gate 2 Administration building. Carry student ID."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-blue-600"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20"
              >
                {updating ? 'Saving...' : 'Save & Notify Parent'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
