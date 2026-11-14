'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type OfferItem } from '@/lib/parent-api'

export default function MyOffersPage() {
  const { activeChild } = useParent()
  const [offers, setOffers] = useState<OfferItem[]>([])
  const [loading, setLoading] = useState(true)
  const [decidingId, setDecidingId] = useState<string | null>(null)
  const [acceptingOffer, setAcceptingOffer] = useState<OfferItem | null>(null)
  const [withdrawOthers, setWithdrawOthers] = useState(true)

  const loadOffers = () => {
    setLoading(true)
    parentApi.getOffers(activeChild?.id)
      .then((res) => setOffers(res.data.offers || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadOffers()
  }, [activeChild])

  const handleDecline = async (id: string, schoolName: string) => {
    if (!confirm(`Are you sure you want to decline the offer from ${schoolName}? This will release the seat to other waitlisted families.`)) return
    setDecidingId(id)
    try {
      await parentApi.decideOffer(id, 'decline')
      loadOffers()
    } catch (e) {
      alert('Failed to decline offer')
    } finally {
      setDecidingId(null)
    }
  }

  const handleRequestTime = async (id: string) => {
    setDecidingId(id)
    try {
      const res = await parentApi.decideOffer(id, 'request_time')
      alert(`Extension granted! New accept-by date: ${new Date(res.data.newAcceptBy || '').toLocaleDateString()}`)
      loadOffers()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not request time extension')
    } finally {
      setDecidingId(null)
    }
  }

  const handleConfirmAccept = async () => {
    if (!acceptingOffer) return
    setDecidingId(acceptingOffer.admissionId)
    try {
      await parentApi.decideOffer(acceptingOffer.admissionId, 'accept', withdrawOthers)
      alert(`Congratulations! You have accepted the offer from ${acceptingOffer.schoolName}. The school admissions team will contact you.`)
      setAcceptingOffer(null)
      loadOffers()
    } catch (e) {
      alert('Failed to accept offer')
    } finally {
      setDecidingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">Selection Board & Offers</h1>
        <p className="text-xs text-slate-500 mt-1">
          Schools select, parents choose. View all admissions offers side-by-side, inspect fee structures, and secure your child's seat.
        </p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">🏆</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">No offers received yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Once schools review your application or complete tests and interviews, their admission decisions and offers will appear here.
          </p>
          <Link
            href="/account/applications"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            Track Submitted Applications →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => {
            const isAccepted = offer.offerStatus === 'offer_accepted'
            const isDeclined = offer.offerStatus === 'offer_declined'
            const isExpired = offer.offerStatus === 'offer_expired' || offer.isExpired

            // Calculate days left
            const daysLeft = Math.max(0, Math.ceil((new Date(offer.acceptByDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))

            return (
              <div
                key={offer.admissionId}
                className={`flex flex-col justify-between rounded-3xl border p-5 transition ${
                  isAccepted
                    ? 'bg-emerald-50/50 border-emerald-300 ring-2 ring-emerald-500/20 shadow-md'
                    : isDeclined || isExpired
                    ? 'bg-slate-50 border-slate-200 opacity-60'
                    : 'bg-white border-slate-200 hover:shadow-lg'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800">
                      Offer of Admission
                    </span>
                    <span
                      className={`text-xs font-bold capitalize ${
                        isAccepted
                          ? 'text-emerald-700'
                          : isDeclined
                          ? 'text-slate-500'
                          : isExpired
                          ? 'text-rose-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {offer.offerStatus.replace('_', ' ')}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 leading-tight">
                    {offer.schoolName}
                  </h3>
                  <p className="text-xs text-slate-500">{offer.city} · {offer.studentName} ({offer.classApplying})</p>

                  {/* Note from School */}
                  <div className="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                    <p className="font-semibold text-slate-900 mb-0.5">Admissions Note:</p>
                    <p className="text-slate-600">{offer.offerNote}</p>
                  </div>

                  {/* Fee info and joining dates */}
                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-400">Fee Structure:</span>
                      <span className="font-bold text-slate-800">{offer.feeInfo}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-400">Joining Date:</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(offer.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Accept Offer By:</span>
                      <span className="font-bold text-rose-600 flex items-center gap-1">
                        {new Date(offer.acceptByDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        {!isAccepted && !isDeclined && !isExpired && (
                          <span className="text-[10px] bg-rose-50 text-rose-700 px-1.5 py-0.2 rounded font-black">
                            {daysLeft}d left
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Offer Action Buttons */}
                <div className="mt-5 pt-3 border-t border-slate-100 space-y-2">
                  {!isAccepted && !isDeclined && !isExpired && (
                    <>
                      <button
                        onClick={() => setAcceptingOffer(offer)}
                        disabled={decidingId === offer.admissionId}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition"
                      >
                        Accept Offer & Secure Seat ✓
                      </button>
                      <div className="flex items-center gap-2">
                        {!offer.timeExtended && (
                          <button
                            onClick={() => handleRequestTime(offer.admissionId)}
                            disabled={decidingId === offer.admissionId}
                            className="flex-1 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                          >
                            +3 Days Time
                          </button>
                        )}
                        <button
                          onClick={() => handleDecline(offer.admissionId, offer.schoolName)}
                          disabled={decidingId === offer.admissionId}
                          className="flex-1 py-1.5 rounded-xl border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 text-xs font-semibold transition"
                        >
                          Decline
                        </button>
                      </div>
                    </>
                  )}

                  {isAccepted && (
                    <div className="py-2 text-center text-xs font-bold text-emerald-700 bg-emerald-100/70 rounded-xl">
                      ✓ Offer Accepted! Admissions office will send paperwork.
                    </div>
                  )}
                  {isDeclined && (
                    <div className="py-2 text-center text-xs font-semibold text-slate-500 bg-slate-100 rounded-xl">
                      Offer Declined (Seat released)
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Accept Offer Confirmation Dialog */}
      {acceptingOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Confirm Offer Acceptance</h2>
            <p className="text-xs text-slate-600 mb-4">
              You are accepting the admission offer for <strong>{acceptingOffer.studentName}</strong> at <strong>{acceptingOffer.schoolName}</strong>.
            </p>

            <div className="p-3 rounded-2xl bg-blue-50 text-xs text-blue-900 border border-blue-100 mb-4 space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={withdrawOthers}
                  onChange={(e) => setWithdrawOthers(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded text-blue-600"
                />
                <span className="font-semibold">
                  Also withdraw remaining in-progress applications to other schools (frees seats for other parents).
                </span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAcceptingOffer(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAccept}
                disabled={decidingId === acceptingOffer.admissionId}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/30"
              >
                {decidingId === acceptingOffer.admissionId ? 'Confirming...' : 'Confirm Acceptance ✓'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
