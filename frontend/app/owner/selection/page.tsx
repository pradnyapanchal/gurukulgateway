'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { IconCheck } from '@/components/admin/icons'
import { api } from '@/lib/admin-api'

interface OfferItem {
  id: string
  studentName: string
  parentName: string
  classGrade: string
  offerSentDate: string
  acceptByDate: string
  joiningDate: string
  status: 'offer_sent' | 'accepted' | 'waitlist' | 'reschedule_requested' | 'expired'
  seatReserved: boolean
}

const DEFAULT_OFFERS: OfferItem[] = [
  {
    id: 'off-1',
    studentName: 'Aarav Sharma',
    parentName: 'Vikram Sharma',
    classGrade: 'Class 6 (Grade VI)',
    offerSentDate: '10 Nov 2026',
    acceptByDate: '17 Nov 2026',
    joiningDate: '01 Apr 2027',
    status: 'offer_sent',
    seatReserved: true,
  },
  {
    id: 'off-2',
    studentName: 'Ananya Deshpande',
    parentName: 'Sunil Deshpande',
    classGrade: 'Class 8 (Grade VIII)',
    offerSentDate: '08 Nov 2026',
    acceptByDate: '15 Nov 2026',
    joiningDate: '01 Apr 2027',
    status: 'accepted',
    seatReserved: true,
  },
  {
    id: 'off-3',
    studentName: 'Kabir Verma',
    parentName: 'Dr. Meera Verma',
    classGrade: 'Class 9 (Grade IX)',
    offerSentDate: '05 Nov 2026',
    acceptByDate: '12 Nov 2026',
    joiningDate: '01 Apr 2027',
    status: 'waitlist',
    seatReserved: false,
  },
  {
    id: 'off-4',
    studentName: 'Rhea Sengupta',
    parentName: 'Aniruddha Sengupta',
    classGrade: 'Class 7 (Grade VII)',
    offerSentDate: '09 Nov 2026',
    acceptByDate: '16 Nov 2026',
    joiningDate: '01 Apr 2027',
    status: 'reschedule_requested',
    seatReserved: true,
  },
]

export default function OwnerOffersAndSeatsPage() {
  const router = useRouter()
  const [offers, setOffers] = useState<OfferItem[]>(DEFAULT_OFFERS)
  const [toast, setToast] = useState<string | null>(null)
  const [showSendModal, setShowSendModal] = useState(false)
  const [editingOffer, setEditingOffer] = useState<OfferItem | null>(null)
  const [busy, setBusy] = useState(false)
  const [newStudent, setNewStudent] = useState('')
  const [newParent, setNewParent] = useState('')
  const [newClass, setNewClass] = useState('Class 6 (Grade VI)')
  const [newAcceptDays, setNewAcceptDays] = useState('7')

  useEffect(() => {
    api<{ data: { offers: Array<{ id: string | number; studentName: string; parentName: string; grade: string; status: string; offerStatus: string; offerAcceptBy?: string | null; updatedAt?: string }> } }>('/owner/selection')
      .then((res) => {
        const dbRows = res?.data?.offers || []
        if (dbRows.length > 0) {
          setOffers(
            dbRows.map((r) => ({
              id: String(r.id),
              studentName: r.studentName,
              parentName: r.parentName,
              classGrade: r.grade || 'Class 1',
              offerSentDate: r.updatedAt ? r.updatedAt.slice(0, 10) : 'Recent',
              acceptByDate: r.offerAcceptBy ? r.offerAcceptBy.slice(0, 10) : 'Pending',
              joiningDate: '2027-28 Session',
              status: (r.status === 'accepted' || r.offerStatus === 'accepted'
                ? 'accepted'
                : r.status === 'waitlisted'
                  ? 'waitlist'
                  : 'offer_sent') as OfferItem['status'],
              seatReserved: r.status === 'offered' || r.status === 'accepted',
            }))
          )
          return
        }
        try {
          const saved = localStorage.getItem('gurukul_owner_admission_offers')
          if (saved) {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed) && parsed.length > 0) setOffers(parsed)
          }
        } catch {}
      })
      .catch(() => setOffers([]))
  }, [])

  const persistOffers = (newOffers: OfferItem[], changed?: OfferItem) => {
    setOffers(newOffers)
    if (changed && /^\d+$/.test(changed.id)) {
      api('/owner/selection', 'PATCH', {
        admissionId: Number(changed.id),
        status: changed.status === 'accepted' ? 'accepted' : changed.status === 'waitlist' ? 'waitlisted' : 'offered',
        offerStatus: changed.status,
      }).catch(() => null)
    }
    try {
      localStorage.setItem('gurukul_owner_admission_offers', JSON.stringify(newOffers))
    } catch {}
  }

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const handlePromoteWaitlist = (id: string) => {
    if (busy) return
    const promoted = offers.find((o) => o.id === id)
    const updated = offers.map((o) =>
      o.id === id ? { ...o, status: 'offer_sent' as const, seatReserved: true, acceptByDate: '22 Nov 2026' } : o
    )
    persistOffers(updated, promoted ? { ...promoted, status: 'offer_sent' } : undefined)
    notify('Promoted from waitlist! Offer sent with 7-day acceptance deadline.')
  }

  const handleExtendOffer = (id: string) => {
    if (busy) return
    const updated = offers.map((o) =>
      o.id === id ? { ...o, acceptByDate: '25 Nov 2026' } : o
    )
    persistOffers(updated)
    notify('Acceptance deadline extended by 7 days.')
  }

  const handleDeleteOffer = (id: string, name: string) => {
    if (busy) return
    if (!window.confirm(`Are you sure you want to delete the admission offer and release the seat for "${name}"?`)) {
      return
    }
    setBusy(true)
    try {
      const updated = offers.filter((o) => o.id !== id)
      persistOffers(updated)
      notify(`Admission offer and seat held for "${name}" deleted.`)
    } finally {
      setBusy(false)
    }
  }

  const handleUpdateOffer = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingOffer || busy) return
    setBusy(true)
    try {
      const updated = offers.map((o) => (o.id === editingOffer.id ? editingOffer : o))
      persistOffers(updated)
      setEditingOffer(null)
      notify(`Offer details for "${editingOffer.studentName}" updated successfully.`)
    } finally {
      setBusy(false)
    }
  }

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!newStudent.trim() || !newParent.trim()) return

    setBusy(true)
    try {
      const item: OfferItem = {
        id: `off-${Date.now()}`,
        studentName: newStudent.trim(),
        parentName: newParent.trim(),
        classGrade: newClass,
        offerSentDate: 'Today',
        acceptByDate: `${newAcceptDays} days from now`,
        joiningDate: '01 Apr 2027',
        status: 'offer_sent',
        seatReserved: true,
      }

      const updated = [item, ...offers]
      persistOffers(updated)
      setShowSendModal(false)
      setNewStudent('')
      setNewParent('')
      notify(`Admission offer generated for ${item.studentName}!`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Banner with Gurukul Inspiration Vibe & Back Button */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/40 p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(14,31,77,0.08),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-32 w-32 rounded-full bg-amber-400/10 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              >
                <span>← Back</span>
              </button>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-xs font-bold text-[#2563eb] shadow-2xs">
                <span className="size-2 rounded-full bg-[#2563eb] animate-pulse" />
                <span>Admissions Ledger &amp; Seat Allotment</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Offers &amp; Seats Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Track admission offers sent, accept-by deadlines, seat availability by grade, and waitlist allocations.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSendModal(true)}
              className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] transition cursor-pointer"
            >
              + Send Admission Offer
            </button>
          </div>
        </div>

        {toast && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
            <IconCheck className="size-4 text-emerald-600 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
      </div>

      {/* Seats & Offer KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Sanctioned Seats</span>
          <p className="mt-1 text-2xl font-bold text-[#0e1f4d]">120</p>
          <span className="text-[11px] text-slate-400">Class 4 through Class 12</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Confirmed Admissions</span>
          <p className="mt-1 text-2xl font-bold text-emerald-600">74</p>
          <span className="text-[11px] text-emerald-600">Seats locked with fees</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Pending Offers Sent</span>
          <p className="mt-1 text-2xl font-bold text-blue-600">
            {offers.filter((o) => o.status === 'offer_sent' || o.status === 'reschedule_requested').length}
          </p>
          <span className="text-[11px] text-blue-600">Awaiting parent response</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Waitlisted Candidates</span>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {offers.filter((o) => o.status === 'waitlist').length}
          </p>
          <span className="text-[11px] text-amber-600">Eligible for promotion</span>
        </div>
      </div>

      {/* Offers & Seat Ledger Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0e1f4d]">Active Admission Offers &amp; Seat Status</h2>
            <p className="text-xs text-slate-500">Platform disclaimer: Seat reservations are subject to institutional verification</p>
          </div>
          <span className="text-xs font-semibold text-slate-400">{offers.length} Students</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5">Student &amp; Parent</th>
                <th>Class / Grade</th>
                <th>Sent Date</th>
                <th>Accept-By Deadline</th>
                <th>Seat Held</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3">
                    <b className="font-bold text-[#0e1f4d] block text-xs">{o.studentName}</b>
                    <span className="text-slate-400 text-[11px]">{o.parentName}</span>
                  </td>
                  <td>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {o.classGrade}
                    </span>
                  </td>
                  <td className="text-slate-500 text-[11px]">{o.offerSentDate}</td>
                  <td>
                    <span className="font-bold text-slate-800 text-[11px] block">{o.acceptByDate}</span>
                    <span className="text-[10px] text-slate-400">Joining: {o.joiningDate}</span>
                  </td>
                  <td>
                    {o.seatReserved ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        ✓ Reserved
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">Unreserved</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        o.status === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : o.status === 'offer_sent'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : o.status === 'waitlist'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {o.status === 'accepted'
                        ? '● Accepted'
                        : o.status === 'offer_sent'
                        ? '⏱ Pending Decision'
                        : o.status === 'waitlist'
                        ? '⏳ Waitlisted'
                        : '🔄 Extension Asked'}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {o.status === 'waitlist' ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePromoteWaitlist(o.id)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 shadow-2xs transition disabled:opacity-50 cursor-pointer"
                        >
                          Promote to Offer
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleExtendOffer(o.id)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50 cursor-pointer"
                        >
                          Extend +7 Days
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setEditingOffer({ ...o })}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 transition cursor-pointer disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteOffer(o.id, o.studentName)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Send Offer Modal */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0e1f4d]">Issue Admission Offer</h3>
                <p className="text-xs text-slate-500">Hold seat and notify parent with joining terms</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSendModal(false)}
                className="size-7 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOffer} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Student Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ishaan Verma"
                  value={newStudent}
                  onChange={(e) => setNewStudent(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Verma"
                  value={newParent}
                  onChange={(e) => setNewParent(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Class / Grade</label>
                  <select
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value)}
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  >
                    <option>Class 5 (Grade V)</option>
                    <option>Class 6 (Grade VI)</option>
                    <option>Class 7 (Grade VII)</option>
                    <option>Class 8 (Grade VIII)</option>
                    <option>Class 9 (Grade IX)</option>
                    <option>Class 11 (Grade XI)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Acceptance Window</label>
                  <select
                    value={newAcceptDays}
                    onChange={(e) => setNewAcceptDays(e.target.value)}
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  >
                    <option value="5">5 Days</option>
                    <option value="7">7 Days (Default)</option>
                    <option value="10">10 Days</option>
                    <option value="14">14 Days</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  Confirm &amp; Issue Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Offer & Seat Reservation Modal */}
      {editingOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0e1f4d]">Edit Offer &amp; Seat Status</h3>
                <p className="text-xs text-slate-500">Update student offer terms, deadlines, and seat reservation</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOffer(null)}
                className="size-7 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateOffer} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editingOffer.studentName}
                    onChange={(e) => setEditingOffer({ ...editingOffer, studentName: e.target.value })}
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={editingOffer.parentName}
                    onChange={(e) => setEditingOffer({ ...editingOffer, parentName: e.target.value })}
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Class / Grade</label>
                  <input
                    type="text"
                    required
                    value={editingOffer.classGrade}
                    onChange={(e) => setEditingOffer({ ...editingOffer, classGrade: e.target.value })}
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingOffer.status}
                    onChange={(e) =>
                      setEditingOffer({
                        ...editingOffer,
                        status: e.target.value as OfferItem['status'],
                      })
                    }
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb] cursor-pointer"
                  >
                    <option value="offer_sent">⏱ Pending Decision</option>
                    <option value="accepted">● Accepted</option>
                    <option value="waitlist">⏳ Waitlisted</option>
                    <option value="reschedule_requested">🔄 Extension Asked</option>
                    <option value="expired">✕ Expired</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Accept-By Deadline</label>
                  <input
                    type="text"
                    value={editingOffer.acceptByDate}
                    onChange={(e) => setEditingOffer({ ...editingOffer, acceptByDate: e.target.value })}
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="text"
                    value={editingOffer.joiningDate}
                    onChange={(e) => setEditingOffer({ ...editingOffer, joiningDate: e.target.value })}
                    className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>

              {/* Seat Held Toggle */}
              <div className="pt-2 flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                <div>
                  <p className="font-semibold text-slate-800">Seat Reservation Status</p>
                  <p className="text-[11px] text-slate-500">Keep seat reserved in classroom ledger for this candidate</p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingOffer.seatReserved}
                    onChange={(e) => setEditingOffer({ ...editingOffer, seatReserved: e.target.checked })}
                    className="size-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-bold text-slate-700">{editingOffer.seatReserved ? '✓ Reserved' : '○ Unreserved'}</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingOffer(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] shadow-xs cursor-pointer disabled:opacity-50"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
