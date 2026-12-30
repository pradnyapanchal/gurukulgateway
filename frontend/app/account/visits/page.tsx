'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { parentApi, type CampusVisitItem } from '@/lib/parent-api'

export default function VisitsPage() {
  const [visits, setVisits] = useState<CampusVisitItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [savedSchools, setSavedSchools] = useState<Array<{ schoolId: number; schoolName: string; city: string }>>([])
  const [schoolId, setSchoolId] = useState('')
  const [studentName, setStudentName] = useState('')
  const [visitDate, setVisitDate] = useState('')
  const [visitTime, setVisitTime] = useState('10:30 AM')
  const [notes, setNotes] = useState('')
  const [booking, setBooking] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [vRes, sRes, oRes] = await Promise.all([
        parentApi.getVisits(),
        parentApi.getSaved().catch(() => null),
        parentApi.getOverview().catch(() => null),
      ])
      setVisits(vRes?.data?.visits || [])
      const savedList = (sRes?.data?.saved || []).map((s) => ({
        schoolId: Number(s.schoolId),
        schoolName: s.schoolName,
        city: s.city,
      }))
      setSavedSchools(savedList)
      if (!schoolId && savedList[0]) setSchoolId(String(savedList[0].schoolId))
      const child = oRes?.data?.activeChild
      if (child) setStudentName((prev) => prev || child.name || '')
    } catch {
      setVisits([])
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void load()
  }, [load])

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schoolId || !studentName.trim() || !visitDate) {
      setMsg({ ok: false, text: 'Select a saved school, student name, and preferred date.' })
      return
    }
    setBooking(true)
    setMsg(null)
    try {
      await parentApi.bookVisit({
        schoolId: Number(schoolId),
        studentName: studentName.trim(),
        visitDate,
        visitTime,
        notes: notes.trim() || undefined,
      })
      setMsg({ ok: true, text: 'Campus visit requested! The school admissions team has been notified.' })
      setNotes('')
      await load()
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Unable to book campus visit' })
    } finally {
      setBooking(false)
    }
  }

  const handleCancel = async (id: string) => {
    setBusyId(id)
    try {
      await parentApi.decideVisit(id, 'cancel', undefined, undefined, 'Cancelled by parent')
      setVisits((prev) => prev.map((v) => (v.id === id ? { ...v, status: 'cancelled' } : v)))
      setMsg({ ok: true, text: 'Campus visit cancelled.' })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not cancel visit' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Campus Visits &amp; School Tours</h1>
          <p className="text-xs text-slate-500 mt-1">
            Schedule guided campus tours for your shortlisted schools and track visit confirmations.
          </p>
        </div>
        <Link href="/explore-schools" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          Explore More Schools
        </Link>
      </div>

      {msg && (
        <div className={`rounded-2xl border p-3.5 text-xs font-semibold ${msg.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6">
        <form onSubmit={handleBook} className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3.5 h-fit">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Book New Campus Visit</h2>
          {savedSchools.length === 0 ? (
            <p className="text-xs text-slate-500">
              Save at least one school first on <Link href="/explore-schools" className="text-blue-600 underline">Explore Schools</Link> to schedule a visit here.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">School *</label>
                <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white">
                  {savedSchools.map((s) => (
                    <option key={s.schoolId} value={s.schoolId}>{s.schoolName} ({s.city})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Student Name *</label>
                <input value={studentName} onChange={(e) => setStudentName(e.target.value)} required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Date *</label>
                  <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot</label>
                  <select value={visitTime} onChange={(e) => setVisitTime(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white">
                    <option>09:30 AM</option>
                    <option>10:30 AM</option>
                    <option>12:00 PM</option>
                    <option>02:30 PM</option>
                    <option>04:00 PM</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Hostel visit / counsellor meeting..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <button type="submit" disabled={booking} className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-2.5 text-xs font-bold text-white cursor-pointer">
                {booking ? 'Booking Visit...' : 'Request Campus Visit →'}
              </button>
            </>
          )}
        </form>

        <div className="space-y-3">
          {loading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
              Loading scheduled visits...
            </div>
          ) : visits.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              No campus visits scheduled yet.
            </div>
          ) : (
            visits.map((v) => (
              <div key={v.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900">{v.schoolName}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      v.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' :
                      v.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {v.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {v.city} · Student: {v.studentName} · <b>{v.visitDate}</b> at <b>{v.visitTime || '10:30 AM'}</b>
                  </p>
                  {v.notes && <p className="text-xs text-slate-600 mt-1">{v.notes}</p>}
                </div>
                {v.status !== 'cancelled' && v.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={busyId === v.id}
                    onClick={() => void handleCancel(v.id)}
                    className="shrink-0 self-start sm:self-center rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    {busyId === v.id ? 'Updating...' : 'Cancel Visit'}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
