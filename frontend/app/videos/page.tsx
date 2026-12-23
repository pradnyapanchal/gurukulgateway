'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { fetchSiteMediaFromApi, getStoredVideos } from '@/lib/media-content-store'
import type { SchoolType, VideoItem } from '@/components/home/types'

const SCHOOL_TYPES: (SchoolType | 'All')[] = ['All', 'Boarding School', 'Day School', 'Play School']

export default function VideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [activeType, setActiveType] = useState<SchoolType | 'All'>('All')
  const [activeCategory, setActiveCategory] = useState<string>('All')

  useEffect(() => {
    setVideos(getStoredVideos())
    fetchSiteMediaFromApi().then((d) => setVideos(d.videos))
    const onUpdate = () => setVideos(getStoredVideos())
    window.addEventListener('gg-media-updated', onUpdate)
    return () => window.removeEventListener('gg-media-updated', onUpdate)
  }, [])

  const categories = useMemo(() => {
    const set = new Set<string>()
    videos.forEach((v) => {
      const cat = (v.category || v.videoType || 'Campus Tour').trim()
      if (cat) set.add(cat)
    })
    return ['All', ...Array.from(set)]
  }, [videos])

  const filtered = useMemo(() => {
    return videos.filter((v) => {
      const matchType = activeType === 'All' || v.schoolType === activeType
      const cat = (v.category || v.videoType || 'Campus Tour').trim()
      const matchCat = activeCategory === 'All' || cat === activeCategory
      return matchType && matchCat
    })
  }, [videos, activeType, activeCategory])

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SmartBackButton variant="light" fallbackHref="/home" />
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="font-medium text-slate-800">Campus &amp; School Videos</span>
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
        <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
                Video Showcase
              </span>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
                School &amp; Campus Videos
              </h1>
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                Explore campus walkthroughs, student life, hostel tours, and principal explainers uploaded by GurukulGateway Super Admin.
              </p>
            </div>

            {/* School Type Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {SCHOOL_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActiveType(t)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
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

          {/* Category Filter Pills */}
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-bold text-slate-500 mr-1">Categories:</span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-[#2563eb] text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Video Cards Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">No videos uploaded for this category yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Super Admin can upload MP4 videos or add YouTube URLs from Super Admin → Videos &amp; Media.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((v, idx) => {
              const isDirectVideo =
                v.videoFormat === 'mp4' ||
                v.videoFormat === 'video' ||
                Boolean(v.videoUrl && !/youtube\.com|youtu\.be/i.test(v.videoUrl))
              const ytId = v.youtubeId || ''
              const thumb = v.image || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80')
              const youtubeUrl = ytId ? `https://www.youtube.com/watch?v=${ytId}` : v.videoUrl || '#'
              const categoryLabel = v.category || v.videoType || 'Campus Tour'

              return (
                <article
                  key={`${v.name}-${idx}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_18px_rgba(14,34,80,.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(14,34,80,.12)]"
                >
                  {/* Video Player / Thumbnail */}
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                    {isDirectVideo && v.videoUrl ? (
                      <video
                        src={v.videoUrl}
                        poster={v.image || undefined}
                        controls
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <Image
                          src={thumb}
                          alt={v.name}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          unoptimized
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-black/20" />
                        <a
                          href={youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute inset-0 grid place-items-center"
                          aria-label={`Watch ${v.name}`}
                        >
                          <span className="grid h-14 w-14 place-items-center rounded-full bg-red-600 text-white shadow-lg transition-transform duration-300 group-hover:scale-110">
                            <svg className="ml-1 h-6 w-6 fill-current" viewBox="0 0 24 24">
                              <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                          </span>
                        </a>
                      </>
                    )}

                    {/* Top Badges */}
                    <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
                      <span className="rounded-full bg-[#2563eb]/90 px-2.5 py-0.5 text-[0.68rem] font-bold text-white">
                        {categoryLabel}
                      </span>
                      <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[0.68rem] font-bold text-white">
                        {v.schoolType || 'Boarding School'}
                      </span>
                    </div>

                    <span className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/80 px-2 py-0.5 text-[0.68rem] font-semibold text-white/90">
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
                      {isDirectVideo && v.videoUrl ? (
                        <span className="text-xs font-bold text-blue-700">MP4 / Direct Video</span>
                      ) : (
                        <a
                          href={youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1"
                        >
                          <span>Watch Video</span>
                          <span>↗</span>
                        </a>
                      )}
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
        )}
      </div>
    </main>
  )
}
