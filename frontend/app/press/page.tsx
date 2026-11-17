'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fetchSiteMediaFromApi, getStoredPress } from '@/lib/media-content-store'
import type { PressItem } from '@/components/home/types'

export default function PressPage() {
  const [press, setPress] = useState<PressItem[]>([])

  useEffect(() => {
    setPress(getStoredPress())
    fetchSiteMediaFromApi().then((d) => setPress(d.press))
  }, [])

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16">
      <div className="container-x max-w-5xl">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/home" className="font-semibold text-brand hover:underline">
            ← Home
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-800">Press & Media</span>
        </div>

        {/* Page Header */}
        <div className="border-b border-slate-200/80 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Media Coverage
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Press Releases & News Coverage
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl">
            Read what leading educational publications, business dailies, and national newspapers report about GuruKul Gateway.
          </p>
        </div>

        {/* Press Cards */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {press.map((item, idx) => (
            <article
              key={`${item.outlet}-${idx}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_18px_rgba(14,34,80,.04)] transition-all duration-300 hover:border-slate-300 hover:shadow-[0_12px_28px_rgba(14,34,80,.08)]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-[#0e1f4d]">
                    {item.outlet}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-brand">
                    {item.tag}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700 font-medium">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <a
                  href={item.url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-brand hover:underline flex items-center gap-1"
                >
                  <span>Read full story on {item.outlet}</span>
                  <span>↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Media Enquiries Box */}
        <div className="mt-12 rounded-2xl bg-white p-6 sm:p-8 border border-slate-200/70 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#0e1f4d]">Media & Press Inquiries</h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              For journalist inquiries, interviews, school ranking data, or official commentary, contact our communications desk.
            </p>
          </div>
          <a
            href="mailto:support@gurukulgateway.com"
            className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand/90 transition text-center shrink-0"
          >
            Contact Media Team
          </a>
        </div>
      </div>
    </main>
  )
}
