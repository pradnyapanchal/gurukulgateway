import type { Metadata } from 'next'
import Link from 'next/link'
import { DEFAULT_LEGAL_PAGES } from '@/lib/site-settings-store'

export const metadata: Metadata = {
  title: 'Refund Policy | GuruKul Gateway',
  description: 'Official cancellation and refund terms for school subscriptions and premium listing plans on GuruKul Gateway.',
}

export default function RefundPage() {
  const page = DEFAULT_LEGAL_PAGES.refund ?? {
    slug: 'refund',
    title: 'Refund & Cancellation Policy',
    lastUpdated: 'November 2026',
    sections: [],
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16">
      <div className="container-x max-w-4xl">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/home" className="font-semibold text-brand hover:underline">
            ← Home
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-800">Refund Policy</span>
        </div>

        {/* Document Header */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-brand">
                Institutional Policy
              </span>
              <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0e1f4d]">
                {page.title}
              </h1>
            </div>
            <span className="text-xs text-slate-400">
              Last updated: {page.lastUpdated}
            </span>
          </div>

          {/* Policy Sections */}
          <div className="mt-8 space-y-8 divide-y divide-slate-100">
            {page.sections.map((sec, i) => (
              <section key={sec.title} className={i > 0 ? 'pt-8' : ''}>
                <h2 className="text-lg font-bold text-[#0e1f4d]">
                  {i + 1}. {sec.title}
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                  {sec.content}
                </p>
              </section>
            ))}
          </div>

          {/* Help box */}
          <div className="mt-10 rounded-2xl bg-slate-50 p-6 border border-slate-200/60">
            <h3 className="text-sm font-bold text-[#0e1f4d]">Have questions regarding billing or refunds?</h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              School owners and administrators can reach our finance team directly at{' '}
              <a href="mailto:support@gurukulgateway.com" className="font-semibold text-brand hover:underline">
                support@gurukulgateway.com
              </a>{' '}
              or call{' '}
              <a href="tel:+918828912891" className="font-semibold text-brand hover:underline">
                +91 8828912891
              </a>.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
