'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { fetchSiteMediaFromApi, getStoredStories } from '@/lib/media-content-store'
import type { ParentStory } from '@/components/home/types'

export default function StoriesPage() {
  const [stories, setStories] = useState<ParentStory[]>([])

  useEffect(() => {
    setStories(getStoredStories())
    fetchSiteMediaFromApi().then((d) => setStories(d.stories))
  }, [])

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16">
      <div className="container-x max-w-5xl">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center gap-3">
          <SmartBackButton variant="light" fallbackHref="/home" />
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="font-medium text-slate-800">Parent Experiences & Stories</span>
          </div>
        </div>

        {/* Page Header */}
        <div className="border-b border-slate-200/80 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Verified Experiences
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Parent Journeys & Testimonials
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl">
            Real stories from parents who found the right boarding or day school for their children through GuruKul Gateway.
          </p>
        </div>

        {/* Stories Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {stories.map((s) => (
            <article
              key={s.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-[0_4px_18px_rgba(14,34,80,.04)] transition hover:shadow-[0_12px_28px_rgba(14,34,80,.08)]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    ✓ Verified Experience
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {s.duration || 'Session 2026-27'}
                  </span>
                </div>

                <div className="mt-4 text-amber-500 text-sm">
                  ★★★★★ {s.rating ? `(${s.rating.toFixed(1)})` : ''}
                </div>

                <p className="mt-3 text-sm sm:text-base italic leading-relaxed text-slate-700">
                  &ldquo;{s.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#0e1f4d]">{s.parentName}</h4>
                  <p className="text-xs text-slate-500">{s.city}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-brand">{s.school}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-12 rounded-3xl bg-linear-to-r from-[#0e1f4d] to-[#1d3fb0] p-8 text-white shadow-xl text-center sm:text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold">Ready to find the ideal school for your child?</h3>
            <p className="mt-1 text-sm text-white/80">
              Get personalized recommendations based on board, fees, extracurriculars, and city.
            </p>
          </div>
          <Link
            href="/counselling"
            className="rounded-xl bg-amber-400 px-6 py-3 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
          >
            Start Free Consultation →
          </Link>
        </div>
      </div>
    </main>
  )
}
