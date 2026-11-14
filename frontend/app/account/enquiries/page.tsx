'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { parentApi, type ParentEnquiry } from '@/lib/parent-api'

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<ParentEnquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [activeEnquiry, setActiveEnquiry] = useState<ParentEnquiry | null>(null)
  const [followUpText, setFollowUpText] = useState('')
  const [sendingFollowUp, setSendingFollowUp] = useState(false)

  const loadEnquiries = () => {
    setLoading(true)
    parentApi.getEnquiries()
      .then((res) => setEnquiries(res.data.enquiries || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEnquiries()
  }, [])

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeEnquiry || !followUpText.trim()) return
    setSendingFollowUp(true)
    try {
      await parentApi.sendFollowUp(activeEnquiry.id, followUpText.trim())
      alert('Follow-up message delivered to school admissions desk.')
      setFollowUpText('')
      setActiveEnquiry(null)
      loadEnquiries()
    } catch (err) {
      alert('Failed to send follow-up message')
    } finally {
      setSendingFollowUp(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Enquiries & School Responses</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track inquiries sent to schools, view responses from school admission officers, and post follow-ups.
          </p>
        </div>
        <Link
          href="/explore-schools"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
        >
          Enquire at New School
        </Link>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : enquiries.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">💬</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No enquiries submitted yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            You can enquire with any school about class availability, fees, or visit arrangements.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {enquiries.map((enq) => (
            <div key={enq.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 hover:shadow-xs transition">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{enq.schoolName}</h3>
                  <p className="text-xs text-slate-500">{enq.city} · Class: {enq.classApplying || 'General'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                      enq.status === 'contacted'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : enq.status === 'closed'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {enq.status === 'contacted' ? 'School Has Replied' : enq.status}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(enq.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Original Parent Enquiry */}
              <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700">
                <p className="font-bold text-slate-900 mb-1">Your Message:</p>
                <p>{enq.message || 'General admissions enquiry.'}</p>
              </div>

              {/* School Response */}
              {enq.responseNote ? (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 space-y-1">
                  <p className="font-bold text-blue-900 flex items-center gap-1.5">
                    <span>🏫</span> Response from Admissions Desk:
                  </p>
                  <p className="leading-relaxed">{enq.responseNote}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">Waiting for school admissions officer to reply...</p>
              )}

              {/* Follow-up if sent */}
              {enq.followUpMessage && (
                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950">
                  <p className="font-bold text-amber-900 mb-1">Your Follow-up:</p>
                  <p>{enq.followUpMessage}</p>
                </div>
              )}

              {/* Action buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                {!enq.followUpMessage && (
                  <button
                    onClick={() => setActiveEnquiry(enq)}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
                  >
                    Send 1 Follow-up Message
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Follow-up Modal */}
      {activeEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <h2 className="text-base font-bold text-slate-900 mb-1">Send Follow-up Message</h2>
            <p className="text-xs text-slate-500 mb-3">To: {activeEnquiry.schoolName}</p>
            <form onSubmit={handleSendFollowUp} className="space-y-4">
              <textarea
                rows={3}
                required
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                placeholder="Type your follow-up query for the school admissions desk..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveEnquiry(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingFollowUp}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {sendingFollowUp ? 'Sending...' : 'Deliver Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
