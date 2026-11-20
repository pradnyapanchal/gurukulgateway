'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type ParentApplication } from '@/lib/parent-api'

export default function ApplicationsTrackerPage() {
  const { activeChild } = useParent()
  const [applications, setApplications] = useState<ParentApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null)

  const loadApplications = () => {
    setLoading(true)
    parentApi.getApplications(activeChild?.id)
      .then((res) => setApplications(res.data.applications || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadApplications()
  }, [activeChild])

  const handleWithdraw = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to withdraw the application to ${name}?`)) return
    setWithdrawingId(id)
    try {
      await parentApi.withdrawApplication(id)
      loadApplications()
    } catch (e) {
      alert('Failed to withdraw application')
    } finally {
      setWithdrawingId(null)
    }
  }

  // Group applications by batch ID
  const batches = applications.reduce((acc, app) => {
    const bId = app.batchId || 'DIRECT'
    if (!acc[bId]) acc[bId] = []
    acc[bId].push(app)
    return acc
  }, {} as Record<string, ParentApplication[]>)

  const steps = [
    { num: 1, label: 'Enquiry Submitted' },
    { num: 2, label: 'Received by School' },
    { num: 3, label: 'Under Review' },
    { num: 4, label: 'Contact & Counselling' },
    { num: 5, label: 'Admission Decision' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Applications Tracker</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track status updates, direct school responses, and admission guidance for {activeChild ? activeChild.name : 'your child'}.
          </p>
        </div>
        <Link
          href="/explore-schools"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
        >
          + Apply to More Schools
        </Link>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">📝</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No applications submitted yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Choose schools into your basket and submit your common application in one click.
          </p>
          <Link
            href="/explore-schools"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            Explore Schools Now →
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(batches).map(([batchId, apps]) => (
            <div key={batchId} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              {/* Batch Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-mono font-bold">
                    {batchId}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {apps.length} School Application{apps.length === 1 ? '' : 's'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Applied: {new Date((apps[0]?.createdAt ?? '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>

              {/* Applications within batch */}
              <div className="space-y-4">
                {apps.map((a) => {
                  const isWithdrawn = a.status === 'withdrawn'
                  const isAccepted = a.status === 'accepted' || a.offerStatus === 'offer_accepted'
                  const isRejected = a.status === 'rejected'

                  return (
                    <div
                      key={a.id}
                      className={`rounded-2xl border p-4 transition ${
                        isWithdrawn ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-sm text-slate-900">{a.schoolName}</h3>
                            {a.reference && (
                              <span className="text-[10px] font-mono font-semibold text-slate-400">
                                Ref: {a.reference}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {a.studentName} · {a.classApplying} ({a.session}) · {a.city}, {a.state}
                          </p>
                        </div>

                        {/* Status Tag */}
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                              isAccepted
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : isRejected || isWithdrawn
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : a.offerStatus
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {isWithdrawn
                              ? 'Withdrawn'
                              : isAccepted
                              ? 'Offer Accepted'
                              : a.offerStatus
                              ? a.offerStatus.replace('_', ' ')
                              : a.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      {/* 5-Step Progress Bar Pipeline */}
                      {!isWithdrawn && (
                        <div className="py-2">
                          <div className="grid grid-cols-5 gap-1 sm:gap-2">
                            {steps.map((st) => {
                              const done = a.step >= st.num
                              const current = a.step === st.num
                              return (
                                <div key={st.num} className="text-center">
                                  <div
                                    className={`h-2 rounded-full transition ${
                                      done ? (isAccepted ? 'bg-emerald-500' : 'bg-blue-600') : 'bg-slate-100'
                                    }`}
                                  />
                                  <span
                                    className={`block text-[10px] sm:text-[11px] mt-1 font-semibold truncate ${
                                      current ? 'text-blue-700 font-bold' : done ? 'text-slate-700' : 'text-slate-400'
                                    }`}
                                  >
                                    {st.label}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* School Note */}
                      {a.reviewNote && (
                        <div className="mt-3 p-3 rounded-xl bg-slate-50 text-xs text-slate-700 border border-slate-100">
                          <span className="font-bold text-slate-900">Note from Admissions Desk: </span>
                          <span>{a.reviewNote}</span>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          {a.slug && (
                            <Link
                              href={`/admissions/track/${a.slug}`}
                              target="_blank"
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              Public Status Link ↗
                            </Link>
                          )}
                          {a.offerStatus && (
                            <Link
                              href="/account/offers"
                              className="font-bold text-emerald-700 hover:underline"
                            >
                              View Offer Details →
                            </Link>
                          )}
                        </div>

                        {!isWithdrawn && !isAccepted && (
                          <button
                            onClick={() => handleWithdraw(a.id, a.schoolName)}
                            disabled={withdrawingId === a.id}
                            className="text-slate-400 hover:text-rose-600 font-medium transition"
                          >
                            {withdrawingId === a.id ? 'Withdrawing...' : 'Withdraw Application'}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
