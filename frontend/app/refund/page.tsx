import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | GurukulGateway',
  description: 'Understand GurukulGateway subscription terms, school plan upgrade policies, and fee refund eligibility.',
}

const TIERS = [
  {
    plan: 'School Owner Subscriptions',
    duration: '14-Day Money-Back Guarantee',
    desc: 'If you upgrade from a Free tier to an Annual or Multi-School Paid subscription and decide within 14 days that GurukulGateway does not suit your institutional workflow, we issue a 100% full refund.',
    criteria: [
      'Account active for 14 calendar days or less',
      'Fewer than 15 unmasked parent contact records exported',
      'No active dispute or institutional compliance breach',
    ],
  },
  {
    plan: 'Lead Pack Add-ons',
    duration: 'Prorated Credit / Unused Refund',
    desc: 'Unused lead packs purchased separately may be refunded within 30 days of purchase on a prorated basis for any remaining, unredeemed balance.',
    criteria: [
      'Applies to unspent lead balances',
      'Processed back to the originating bank / UPI method',
      'GST deductions calculated per statutory norms',
    ],
  },
  {
    plan: 'Parent Applications & Counselling',
    duration: 'Zero Platform Fees',
    desc: 'GurukulGateway does not charge parents platform booking fees for exploration or standard counselling. Any direct school application or registration fees are paid directly to respective institutions and are governed by individual school refund bylaws.',
    criteria: [
      'Counselling guidance is 100% complimentary',
      'Direct school fees are governed by school boards',
      'Direct contact support available for fee verification',
    ],
  },
]

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Hero Header */}
      <section className="bg-linear-to-b from-[#0e1f4d] to-[#14285e] py-16 text-white md:py-20 w-full">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            100% Transparent Financial Terms
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
            Refund & Cancellation Policy
          </h1>
          <p className="mt-3 max-w-3xl text-base text-slate-300 sm:text-lg leading-relaxed">
            Clear, honest terms for institutional plans, subscription renewals, and parent application transparency.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-400 border-t border-white/10 pt-4">
            <span>Last Updated: November 2026</span>
            <span>•</span>
            <span>Standard SLA: 5-7 Business Days</span>
            <span>•</span>
            <span>Direct Bank Transfer / UPI</span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-10 space-y-8">
        {/* Step Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          {TIERS.map((tier, idx) => (
            <div
              key={tier.plan}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 transition-all"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Category 0{idx + 1}
                </span>
                <h2 className="mt-2 text-lg font-bold text-[#0e1f4d]">
                  {tier.plan}
                </h2>
                <div className="mt-2 inline-block rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200/70">
                  {tier.duration}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {tier.desc}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold text-slate-500 mb-2">Eligibility Criteria:</p>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {tier.criteria.map((c) => (
                    <li key={c} className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold shrink-0">✓</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* How to Request a Refund */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-bold text-[#0e1f4d]">
            How to Request a Cancellation or Refund
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#3441d6] text-xs font-bold text-white mb-3">1</span>
              <h3 className="text-sm font-bold text-[#0e1f4d]">Submit Request</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Email billing@gurukulgateway.com from your registered account email with your Invoice ID or payment reference.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#3441d6] text-xs font-bold text-white mb-3">2</span>
              <h3 className="text-sm font-bold text-[#0e1f4d]">Audit & Verification</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Our finance operations team reviews your transaction history and validates eligibility within 24 business hours.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#3441d6] text-xs font-bold text-white mb-3">3</span>
              <h3 className="text-sm font-bold text-[#0e1f4d]">Instant Credit</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Approved funds are credited back to your original payment instrument (card, UPI, or NetBanking) within 5–7 banking days.
              </p>
            </div>
          </div>
        </section>

        {/* Bottom Help Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-[#0e1f4d] p-6 text-white sm:p-8">
          <div>
            <h3 className="text-base font-bold sm:text-lg">Need help with an active subscription or billing question?</h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Our billing desk is available Monday to Saturday, 9:00 AM – 6:00 PM IST.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link
              href="/owner/billing"
              className="rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-slate-100 transition-colors"
            >
              Owner Billing Desk
            </Link>
            <Link
              href="/terms"
              className="rounded-xl border border-white/30 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition-colors"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
