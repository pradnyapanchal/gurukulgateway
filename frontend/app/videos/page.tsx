'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { getStoredVideos } from '@/lib/media-content-store'
import type { SchoolType, VideoItem } from '@/components/home/types'

const SCHOOL_TYPES: (SchoolType | 'All')[] = ['All', 'Boarding School', 'Day School', 'Play School']

export default function VideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [activeType, setActiveType] = useState<SchoolType | 'All'>('All')

  useEffect(() => {
    setVideos(getStoredVideos())
  }, [])

  const filtered = videos.filter((v) => activeType === 'All' || v.schoolType === activeType)

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SmartBackButton variant="light" fallbackHref="/home" />
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="font-medium text-slate-800">Campus Tour Videos</span>
            </div>
          </div>

          <Link
            href="/top-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            Top Ranked Schools →
          </Link>
        </div>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
              Video Showcase
            </span>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
              School & Campus Tour Videos
            </h1>
            <p className="mt-2 text-base text-slate-600 max-w-2xl">
              Experience drone tours, hostel walkthroughs, classroom activities, and principal interviews across premier Indian institutions.
            </p>
          </div>

          {/* Type Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {SCHOOL_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveType(t)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  activeType === t
                    ? 'bg-[#0e1f4d] text-white shadow-md'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Video Cards Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => {
            const ytId = v.youtubeId || 'dQw4w9WgXcQ'
            const thumb = v.image || `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
            const youtubeUrl = `https://www.youtube.com/watch?v=${ytId}`

            return (
              <article
                key={v.name}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_18px_rgba(14,34,80,.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(14,34,80,.12)]"
              >
                {/* Video Thumbnail */}
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  <Image
                    src={thumb}
                    alt={v.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-black/20" />

                  {/* Play Button */}
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 grid place-items-center"
                    aria-label={`Watch tour of ${v.name} on YouTube`}
                  >
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-red-600 text-white shadow-lg transition-transform duration-300 group-hover:scale-115">
                      <svg className="ml-1 h-6 w-6 fill-current" viewBox="0 0 24 24">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    </span>
                  </a>

                  {/* Top Badges */}
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[0.68rem] font-bold text-white backdrop-blur-xs">
                      {v.schoolType}
                    </span>
                    {v.isPopular && (
                      <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[0.68rem] font-bold text-[#0e1f4d]">
                        ★ Popular
                      </span>
                    )}
                  </div>

                  {/* Views counter */}
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/80 px-2 py-0.5 text-[0.68rem] font-semibold text-white/90 backdrop-blur-xs">
                    {(v.views || 0).toLocaleString('en-IN')} views
                  </span>
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-bold text-[#0e1f4d] group-hover:text-brand transition line-clamp-1">
                    {v.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                    <span>📍</span>
                    <span>{v.place}</span>
                  </p>

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1"
                    >
                      <span>Watch on YouTube</span>
                      <span>↗</span>
                    </a>
                    <Link
                      href={`/schools/${encodeURIComponent(v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`}
                      className="text-xs font-semibold text-slate-600 hover:text-brand"
                    >
                      View Profile →
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </main>
  )
}
