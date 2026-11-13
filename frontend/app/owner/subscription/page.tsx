'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import OwnerNav from '@/components/owner/OwnerNav'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { api, type AppUser } from '@/lib/admin-api'

const PLANS = [
  {
    key: 'free',
    name: 'Free Starter',
    monthlyPrice: 0,
    yearlyPrice: 0,
    desc: 'Basic online presence for single school campuses.',
    photos: 'Up to 5 gallery photos',
    videos: 'No videos',
    branches: '1 Branch',
    enquiries: '10 enquiries / month',
    admissions: 'View only',
    support: 'Help Centre',
    featured: 'No',
    badge: 'Current Default',
    btnClass: 'border border-slate-200 text-slate-700 bg-slate-50',
  },
  {
    key: 'basic',
    name: 'Basic',
    monthlyPrice: 499,
    yearlyPrice: 4999,
    desc: 'For growing schools looking to actively capture admission leads.',
    photos: 'Up to 20 gallery photos',
    videos: 'Up to 2 videos',
    branches: '1 Branch',
    enquiries: '50 enquiries / month',
    admissions: 'Full management',
    support: 'Email support',
    featured: 'No',
    badge: 'Popular',
    btnClass: 'bg-brand text-white hover:bg-brand/90',
  },
  {
    key: 'premium',
    name: 'Premium',
    monthlyPrice: 1499,
    yearlyPrice: 14999,
    desc: 'Maximum visibility with featured placements and unlimited leads.',
    photos: 'Up to 50 gallery photos',
    videos: 'Up to 10 videos',
    branches: 'Up to 3 Branches',
    enquiries: 'Unlimited enquiries',
    admissions: 'Full management',
    support: 'Priority support',
    featured: 'Featured listing slot',
    badge: 'Best Value',
    btnClass: 'bg-navy text-white hover:bg-navy/90',
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: null,
    yearlyPrice: null,
    desc: 'For school groups and chains needing custom multi-branch setups.',
    photos: 'Unlimited photos',
    videos: 'Unlimited videos',
    branches: 'Unlimited branches',
    enquiries: 'Unlimited enquiries',
    admissions: 'Full + API integration',
    support: 'Dedicated manager',
    featured: 'Top Priority slot',
    badge: 'Chains & Groups',
    btnClass: 'border border-navy text-navy hover:bg-navy hover:text-white',
  },
]

export default function OwnerSubscriptionPage() {
  const router = useRouter()
  const [owner, setOwner] = useState<AppUser | null>(null)
  const [term, setTerm] = useState<'monthly' | 'yearly'>('yearly')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ data: AppUser | null }>('/auth/me')
      .then((r) => {
        if (r.data && r.data.role === 'school_owner') {
          setOwner(r.data)
        } else {
          router.replace('/owner/login')
        }
      })
      .catch(() => router.replace('/owner/login'))
      .finally(() => setLoading(false))
  }, [router])

  if (loading || !owner) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading plan...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <OwnerNav email={owner.email} ownerStatus={owner.ownerStatus} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-brand uppercase tracking-wider">
            Plans & Subscriptions
          </span>
          <h1 className="text-3xl font-extrabold text-navy">Choose the Right Plan for Your School</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Upgrade your school listing to unlock higher photo limits, featured search placement, and unlimited parent admission enquiries.
          </p>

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
          {PLANS.map((p) => {
            const price = term === 'yearly' ? p.yearlyPrice : p.monthlyPrice
            return (
              <div
                key={p.key}
                className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition duration-200 hover:shadow-md ${
                  p.key === 'premium' ? 'border-brand ring-2 ring-brand/20' : 'border-slate-200'
                }`}
              >
                {p.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                    {p.badge}
                  </span>
                )}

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
                      <span className="text-emerald-600 font-bold">✓</span> {p.photos}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span> {p.videos}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span> {p.branches}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span> {p.enquiries}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span> Admissions: {p.admissions}
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span> Featured: {p.featured}
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  {p.key === 'free' ? (
                    <button
                      type="button"
                      disabled
                      className="w-full rounded-xl py-2.5 text-center text-xs font-semibold text-slate-500 bg-slate-100 cursor-default"
                    >
                      Active Plan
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
                      Upgrade to {p.name}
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
      </main>
    </div>
  )
}
