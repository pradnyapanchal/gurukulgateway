'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useOwner } from '@/components/owner/OwnerContext'
import {
  getCustomizedPlans,
  useSchoolSubscription,
  type PlanDefinition,
} from '@/lib/subscription'
import { api } from '@/lib/admin-api'

export default function OwnerSubscriptionPage() {
  const { owner, primarySchool } = useOwner()
  const [term, setTerm] = useState<'monthly' | 'yearly'>('yearly')
  const [plans, setPlans] = useState<PlanDefinition[]>([])
  const [serverSub, setServerSub] = useState<{
    planCode: string
    planName: string
    isPaid: boolean
    leadEntitlement?: {
      leadLimit: number | null
      isUnlimited: boolean
      leadsUsed: number
      leadsRemaining: number | null
      expiryDate: string | null
    }
  } | null>(null)
  const sub = useSchoolSubscription(primarySchool?.id)
  const [activatedMsg, setActivatedMsg] = useState('')

  useEffect(() => {
    setPlans(getCustomizedPlans())
    api<{ data?: Array<any> }>('/plans')
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          const mapped: PlanDefinition[] = res.data.map((p: any) => {
            const rawPrice = Number(p.price ?? 0)
            const dur = Number(p.durationDays ?? p.duration_days ?? 365)
            const yearly = Number(p.priceYearly ?? p.price_yearly ?? (dur > 0 && dur <= 45 ? rawPrice * 10 : rawPrice))
            const monthly = Number(p.priceMonthly ?? p.price_monthly ?? (dur > 0 && dur <= 45 ? rawPrice : (yearly >= 1000 ? Math.round(yearly / 10) : yearly)))
            return {
            key: p.code || p.key,
            name: p.name,
            monthlyPrice: monthly,
            yearlyPrice: yearly,
            desc: p.description || '',
            photosLimit: p.limits?.photos ?? 10,
            videosLimit: p.limits?.videos ?? 0,
            branchesLimit: p.limits?.branches ?? 1,
            enquiriesMonthly: p.limits?.leads_per_month ?? p.limits?.enquiriesMonthly ?? 10,
            admissionsAccess: (p.code || p.key) === 'free' ? 'view_only' : 'full',
            featuredPlacement: Boolean(p.features?.featured || p.featured),
            contactsMasked: (p.code || p.key) === 'free',
            badge: p.badge || '',
            support: 'Standard support',
            btnClass: (p.code || p.key) === 'free'
              ? 'border border-slate-200 text-slate-700 bg-slate-50'
              : 'bg-brand text-white hover:bg-brand/90',
          }})
          setPlans(mapped)
        }
      })
      .catch(() => null)
  }, [])

  useEffect(() => {
    if (!owner) return
    const qs = primarySchool?.id ? `?schoolId=${primarySchool.id}` : ''
    api<{ data?: any }>(`/owner/billing${qs}`)
      .then((res) => {
        const d = res?.data
        if (d?.plan) {
          setServerSub({
            planCode: d.plan.code || 'free',
            planName: d.plan.name || 'Free Starter',
            isPaid: Boolean(d.plan.is_paid),
            leadEntitlement: d.leadEntitlement,
          })
        }
      })
      .catch(() => null)
  }, [owner, primarySchool?.id])

  const activePlanKey = serverSub?.planCode || sub.planKey
  const activePlanName = serverSub?.planName || sub.plan.name
  const activeIsPaid = serverSub ? serverSub.isPaid : sub.isPaid

  const handleDeactivatePlan = async () => {
    if (!confirm('Deactivate your active paid subscription plan? Your school will return to the Free plan.')) return
    try {
      await api('/owner/billing/deactivate', 'POST', { schoolId: primarySchool?.id })
      sub.upgradeTo('free', 'monthly')
      setServerSub((prev) => (prev ? { ...prev, planCode: 'free', planName: 'Free Starter', isPaid: false } : prev))
      setActivatedMsg('Subscription plan deactivated. Your account is now on the Free plan.')
      setTimeout(() => setActivatedMsg(''), 5000)
    } catch (err) {
      setActivatedMsg(err instanceof Error ? err.message : 'Unable to deactivate plan.')
    }
  }

  if (!owner) return null

  return (
    <div className="space-y-8">
        <div>
          <Link
            href="/owner/dashboard"
            className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
          >
            ← Back to Dashboard
          </Link>
        </div>
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-brand uppercase tracking-wider">
            Plans & Subscriptions
          </span>
          <h1 className="text-3xl font-extrabold text-navy">Choose the Right Plan for Your School</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Upgrade your school listing to unlock higher photo limits, featured search placement, and unlimited parent admission enquiries.
          </p>

          {/* Active status announcement */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-900 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Active Workspace Plan: <strong className="text-brand uppercase">{activePlanName}</strong>
              {serverSub?.leadEntitlement && (
                <span>
                  · {serverSub.leadEntitlement.isUnlimited
                    ? `${serverSub.leadEntitlement.leadsUsed} leads used (Unlimited)`
                    : `${serverSub.leadEntitlement.leadsUsed} / ${serverSub.leadEntitlement.leadLimit ?? 0} leads used`}
                </span>
              )}
            </span>
            {activeIsPaid && (
              <button
                type="button"
                onClick={() => void handleDeactivatePlan()}
                className="rounded-full border border-rose-300 bg-rose-50 hover:bg-rose-100 px-3.5 py-1 text-xs font-bold text-rose-700 cursor-pointer transition"
              >
                Deactivate Plan
              </button>
            )}
          </div>

          {activatedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 shadow-2xs">
              ✓ {activatedMsg}
            </div>
          )}

          {/* Billing Interval Toggle */}
          <div className="pt-3 flex items-center justify-center gap-3">
            <span className={`text-xs font-semibold ${term === 'monthly' ? 'text-navy' : 'text-slate-400'}`}>
              Monthly
            </span>
            <button
              type="button"
              onClick={() => setTerm(term === 'monthly' ? 'yearly' : 'monthly')}
              className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-brand transition-colors duration-200 ease-in-out focus:outline-hidden"
              aria-label="Toggle billing term"
            >
              <span
                className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  term === 'yearly' ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span className={`text-xs font-semibold ${term === 'yearly' ? 'text-navy' : 'text-slate-400'} flex items-center gap-1.5`}>
              <span>Yearly</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                2 Months Free
              </span>
            </span>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => {
            const price = term === 'yearly' ? p.yearlyPrice : p.monthlyPrice
            const isCurrent = p.key === activePlanKey

            return (
              <div
                key={p.key}
                className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition duration-200 hover:shadow-md ${
                  isCurrent
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                    : p.key === 'premium'
                    ? 'border-brand ring-2 ring-brand/20'
                    : 'border-slate-200'
                }`}
              >
                {isCurrent ? (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                    Active Plan
                  </span>
                ) : p.badge ? (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                    {p.badge}
                  </span>
                ) : null}

                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-navy">{p.name}</h2>
                    <p className="mt-1 text-xs text-slate-500 leading-relaxed min-h-[36px]">{p.desc}</p>
                  </div>

                  <div className="py-2 border-y border-slate-100">
                    {price !== null ? (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-extrabold text-navy">₹{price.toLocaleString()}</span>
                          <span className="text-xs text-slate-500">/{term === 'yearly' ? 'yr' : 'mo'}</span>
                        </div>
                        <span className="text-[10px] text-slate-400">+ 18% GST</span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-2xl font-bold text-navy">Custom Pricing</span>
                        <p className="text-[10px] text-slate-400">Tailored multi-campus plan</p>
                      </div>
                    )}
                  </div>

                  <ul className="text-xs text-slate-600 space-y-2.5">
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>{' '}
                      {p.photosLimit === -1 ? 'Unlimited photos' : `Up to ${p.photosLimit} gallery photos`}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={p.videosLimit === 0 ? 'text-slate-400 font-bold' : 'text-emerald-600 font-bold'}>
                        {p.videosLimit === 0 ? '—' : '✓'}
                      </span>{' '}
                      {p.videosLimit === 0 ? 'No videos' : p.videosLimit === -1 ? 'Unlimited videos' : `Up to ${p.videosLimit} videos`}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>{' '}
                      {p.branchesLimit === -1 ? 'Unlimited branches' : `${p.branchesLimit} Branch${p.branchesLimit > 1 ? 'es' : ''}`}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>{' '}
                      {p.enquiriesMonthly === -1 ? 'Unlimited parent enquiries' : `${p.enquiriesMonthly} enquiries / month`}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span> Admissions:{' '}
                      {p.admissionsAccess === 'full' ? 'Full management' : 'View only'}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={p.featuredPlacement ? 'text-emerald-600 font-bold' : 'text-slate-400 font-bold'}>
                        {p.featuredPlacement ? '✓' : '—'}
                      </span>{' '}
                      Featured: {p.featuredPlacement ? (p.key === 'enterprise' ? 'Top Priority slot' : 'Featured listing slot') : 'No'}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={p.contactsMasked ? 'text-amber-500 font-bold' : 'text-emerald-600 font-bold'}>
                        {p.contactsMasked ? '🔒' : '✓'}
                      </span>{' '}
                      Contacts: {p.contactsMasked ? '5-Field Masked View' : 'Direct Phone & Email Unmasked'}
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                  {isCurrent ? (
                    <button
                      type="button"
                      disabled
                      className="w-full rounded-xl py-2.5 text-center text-xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 cursor-default"
                    >
                      ✓ Currently Active Plan
                    </button>
                  ) : p.key === 'enterprise' ? (
                    <Link
                      href="/owner/support?subject=Enterprise%20Plan%20Inquiry"
                      className="block w-full rounded-xl py-2.5 text-center text-xs font-semibold text-navy border border-navy hover:bg-navy hover:text-white transition"
                    >
                      Contact Sales
                    </Link>
                  ) : (
                    <Link
                      href={`/owner/checkout?plan=${p.key}&term=${term}`}
                      className={`block w-full rounded-xl py-2.5 text-center text-xs font-semibold shadow-xs transition ${p.btnClass}`}
                    >
                      {p.key === 'free' ? 'Switch to Free' : `Upgrade to ${p.name}`}
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Plan Safeguards Notice from Section 7 & 8 */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 text-xs text-blue-950 space-y-2">
          <span className="font-bold flex items-center gap-1.5 text-blue-900">
            🛡️ Platform Trust & Verification Guarantee
          </span>
          <p className="leading-relaxed">
            Verification and quality checks apply equally to every plan. A paying school is reviewed with the exact same strict standards as a free listing. Plans sell tools, capacity, and visibility — never trust or unverified claims.
          </p>
        </div>
    </div>
  )
}
