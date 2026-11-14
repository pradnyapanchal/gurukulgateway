'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type BasketItem } from '@/lib/parent-api'

export default function BasketPage() {
  const router = useRouter()
  const { activeChild, refreshData } = useParent()
  const [items, setItems] = useState<BasketItem[]>([])
  const [loading, setLoading] = useState(true)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const loadBasket = () => {
    setLoading(true)
    parentApi.getBasket(activeChild?.id)
      .then((res) => setItems(res.data.items || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadBasket()
  }, [activeChild])

  const handleRemove = async (id: string) => {
    setRemovingId(id)
    try {
      await parentApi.removeFromBasket(id)
      setItems((prev) => prev.filter((it) => it.id !== id))
      await refreshData()
    } catch (e) {
      alert('Could not remove item')
    } finally {
      setRemovingId(null)
    }
  }

  const eligibleItems = items.filter((it) => it.isEligible)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">Application Basket</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
              {items.length} / 5 Selected
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            "Apply once, send to many" — pick up to 5 schools to submit in one batch for {activeChild ? activeChild.name : 'your child'}.
          </p>
        </div>

        <Link
          href="/explore-schools"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
        >
          + Add More Schools
        </Link>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <span className="text-4xl">🎒</span>
          <h3 className="mt-3 text-sm font-bold text-slate-900">Your application basket is empty</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Explore schools, check facilities, and click "Add to Basket" to apply to multiple schools together.
          </p>
          <div className="mt-6">
            <Link
              href="/explore-schools"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition"
            >
              Browse Schools Now →
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Basket List */}
          <div className="grid gap-3">
            {items.map((it) => (
              <div
                key={it.id}
                className={`rounded-2xl border p-4 transition ${
                  it.isEligible
                    ? 'bg-white border-slate-200 hover:border-slate-300'
                    : 'bg-slate-50/80 border-rose-200 opacity-90'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 font-bold text-sm shrink-0 border border-blue-100">
                      {it.schoolName[0]}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900">{it.schoolName}</h4>
                        {it.isEligible ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            ✓ Eligible
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                            ⚠ Ineligible
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {it.city}, {it.state} · {it.board} · {it.gender} · {it.schoolType}
                      </p>

                      {/* Ineligibility Warning Explanation */}
                      {!it.isEligible && it.eligibilityReasons.length > 0 && (
                        <div className="mt-2 text-xs text-rose-700 bg-rose-50 p-2 rounded-xl flex items-center gap-1.5 font-medium">
                          <span>⚠</span>
                          <span>{it.eligibilityReasons.join(' ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleRemove(it.id)}
                      disabled={removingId === it.id}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
                    >
                      {removingId === it.id ? 'Removing...' : 'Remove'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Sticky Checkout / Proceed Bar */}
          <div className="sticky bottom-18 md:bottom-4 rounded-2xl bg-slate-900 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl z-20">
            <div>
              <p className="text-xs font-bold text-slate-100">
                Ready to Apply ({eligibleItems.length} eligible school{eligibleItems.length === 1 ? '' : 's'})
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Fill the common application once and dispatch to all eligible schools simultaneously.
              </p>
            </div>

            <button
              onClick={() => router.push('/account/apply')}
              disabled={eligibleItems.length === 0}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/30 transition shrink-0"
            >
              Continue to Common Form ({eligibleItems.length}) →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
