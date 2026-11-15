'use client'

import Link from 'next/link'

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
    sla: '3-5 Business Days',
    refundPercent: '100% Full Refund',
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
    sla: '5-7 Business Days',
    refundPercent: 'Prorated Balance',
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
    sla: 'Zero Platform Deduction',
    refundPercent: '100% Free Platform',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Submit Written Request',
    desc: 'Email billing@gurukulgateway.com from your verified registered administrative email address with transaction reference ID.',
  },
  {
    num: '02',
    title: 'Account Ledger Verification',
    desc: 'Our compliance desk confirms the 14-day eligibility window and checks lead export logs within 24 operational hours.',
  },
  {
    num: '03',
    title: 'Direct Bank Settlement',
    desc: 'Upon approval, funds are reversed directly to the originating UPI ID, NetBanking account, or credit card within 5-7 business days.',
  },
]

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24 w-full">
      {/* Hero Header - Deep Sapphire with Ambient Glow */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#0b1f4d] via-[#102a6b] to-[#0a183d] py-18 text-white md:py-24 w-full">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            100% Transparent Financial Terms &amp; Fair Guarantee
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-white">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-3 max-w-3xl text-base sm:text-lg text-slate-200 leading-relaxed">
            Clear, honest terms for institutional plans, subscription renewals, and parent application transparency across India.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-xs text-slate-300 border-t border-white/10 pt-4">
            <span>Last Updated: November 2026</span>
            <span>•</span>
            <span>Standard SLA: 5-7 Business Days</span>
            <span>•</span>
            <span>Direct Bank Transfer / UPI Reversal</span>
          </div>
        </div>
      </section>

      {/* Main Content Layout - Full Width Responsive Grid */}
      <main className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mt-12 space-y-12">
        {/* Category Cards */}
        <div>
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">
              Coverage Categories
            </span>
            <h2 className="mt-1 text-2xl font-bold text-[#0e1f4d]">
              Subscription Tiers &amp; Refund Conditions
            </h2>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {TIERS.map((tier, idx) => (
              <div
                key={tier.plan}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Tier 0{idx + 1}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[0.72rem] font-bold text-emerald-700 border border-emerald-200">
                      {tier.refundPercent}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-[#0e1f4d]">
                    {tier.plan}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-[#3441d6]">
                    {tier.duration}
                  </p>
                  <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                    {tier.desc}
                  </p>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Eligibility Criteria</p>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {tier.criteria.map((c) => (
                        <li key={c} className="flex items-start gap-2">
                          <span className="text-emerald-500 font-bold shrink-0">✓</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Processing SLA:</span>
                  <span className="font-semibold text-slate-800">{tier.sla}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3-Step Refund Workflow */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">
              Simple SLA Process
            </span>
            <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#0e1f4d]">
              How to Request an Institutional Refund
            </h3>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.num} className="relative rounded-xl border border-slate-100 bg-slate-50/70 p-5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#3441d6] text-xs font-bold text-white">
                  {s.num}
                </span>
                <h4 className="mt-3 text-sm font-bold text-[#0e1f4d]">{s.title}</h4>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed font-normal">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact Desk Box */}
        <div className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50/70 via-blue-50/40 to-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0e1f4d]">
                Need help with a billing inquiry or active invoice?
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Our institutional billing desk is reachable 6 days a week (Mon-Sat, 9:30 AM to 6:30 PM IST).
              </p>
            </div>
            <a
              href="mailto:billing@gurukulgateway.com"
              className="btn-shine shrink-0 rounded-xl bg-[#3441d6] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition hover:bg-[#2834b0] w-fit"
            >
              Email Billing Desk →
            </a>
          </div>
        </div>

        {/* Bottom Related Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs font-semibold text-slate-600">
          <Link href="/privacy" className="hover:text-[#3441d6]">
            ← Institutional Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-[#3441d6]">
            Terms &amp; Conditions of Service →
          </Link>
        </div>
      </main>
    </div>
  )
}
