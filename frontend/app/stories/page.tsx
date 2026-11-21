'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { fetchSiteMediaFromApi, getStoredStories } from '@/lib/media-content-store'
import type { ParentStory } from '@/components/home/types'
import ParentStoryCard from '@/components/home/ParentStoryCard'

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
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((s) => (
            <ParentStoryCard key={s.id} story={s} />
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
