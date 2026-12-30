'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import { fetchSiteMediaFromApi, getStoredVideos } from '@/lib/media-content-store'
import type { VideoItem } from '@/components/home/types'

export default function VideoDetailPage() {
  const params = useParams()
  const slug = typeof params?.slug === 'string' ? params.slug : ''

  const [videos, setVideos] = useState<VideoItem[]>([])

  useEffect(() => {
    setVideos(getStoredVideos())
    fetchSiteMediaFromApi()
      .then((res) => {
        if (Array.isArray(res.videos) && res.videos.length > 0) setVideos(res.videos)
      })
      .catch(() => {})
  }, [])

  const video = useMemo(() => {
    if (!videos.length) return null
    return (
      videos.find(
        (v) =>
          v.slug === slug ||
          v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === slug ||
          v.youtubeId === slug
      ) || videos[0]
    )
  }, [videos, slug])

  const otherVideos = useMemo(() => {
    if (!video) return []
    return videos.filter((v) => v.name !== video.name).slice(0, 3)
  }, [videos, video])

  if (!video) {
    return (
      <main className="min-h-screen bg-[#f8fafc] py-20 text-center">
        <div className="container-x max-w-xl">
          <h2 className="text-xl font-bold text-[#0e1f4d]">Loading video tour...</h2>
        </div>
      </main>
    )
  }

  const ytId = video.youtubeId || 'ScMzIvxBSi4'
  const embedUrl = `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`
  const schoolSlug = video.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

  const defaultKeyPoints = [
    'Comprehensive walkthrough of residential hostel dorms, hygiene and warden supervision.',
    'State-of-the-art science, robotics and computer laboratories.',
    'Olympic-sized swimming pool, indoor sports arena, and athletic tracks.',
    'Principal and housemaster perspectives on student mental health and academic mentoring.',
  ]
  const keyPoints = video.keyPoints || defaultKeyPoints

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Breadcrumb Navigation */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
            <Link href="/home" className="hover:text-brand font-semibold">
              Home
            </Link>
            <span>/</span>
            <Link href="/videos" className="hover:text-brand">
              Campus Videos
            </Link>
            <span>/</span>
            <span className="text-slate-800 line-clamp-1">{video.name}</span>
          </div>

          <Link
            href="/videos"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            ← Back to All Videos
          </Link>
        </div>

        {/* Video Player Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-2xl">
          <div className="relative aspect-video w-full">
            <iframe
              src={embedUrl}
              title={`Campus Tour of ${video.name}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
          <div className="bg-[#0b1736] p-6 sm:p-8 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow-xs">
                  {video.videoType || 'Campus Tour'}
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
                  {video.schoolType || 'Boarding School'}
                </span>
                {video.isPopular && (
                  <span className="rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-[#0e1f4d]">
                    ★ Trending
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-300 font-medium">
                {(video.views || 25000).toLocaleString('en-IN')} views
              </span>
            </div>

            <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight">
              {video.name} — Full Campus Walkthrough & Student Life
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 flex items-center gap-1.5">
              <span>📍 {video.place}</span>
              <span>•</span>
              <span>Duration: {video.duration || '6:45 mins'}</span>
            </p>
          </div>
        </div>

        {/* Details & Linked School Action */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Left Column: Key Highlights & Description */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#0e1f4d]">
                Campus Video Summary & Highlights
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {video.description ||
                  `Experience a high-definition campus tour of ${video.name} in ${video.place}. This video features aerial footage of academic blocks, dining halls, student hostels, and conversations with teachers.`}
              </p>

              <h4 className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-400">
                Key Points Covered in Video
              </h4>
              <ul className="mt-3 space-y-2.5">
                {keyPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                    <span className="text-emerald-600 font-bold shrink-0 mt-0.5">✓</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Direct YouTube Link */}
            <div className="rounded-2xl bg-white p-5 border border-slate-200/70 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-700">Watch on Official YouTube App</h4>
                <p className="text-[11px] text-slate-500">Subscribe for more boarding school insights</p>
              </div>
              <a
                href={`https://www.youtube.com/watch?v=${ytId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition"
              >
                Open YouTube ↗
              </a>
            </div>
          </div>

          {/* Right Column: Linked School Card */}
          <aside className="space-y-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-md">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Featured Institution
              </span>
              <h3 className="mt-1 text-lg font-bold text-[#0e1f4d]">
                {video.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                📍 {video.place}
              </p>

              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Type:</span>
                  <span className="font-semibold text-slate-800">{video.schoolType || 'Boarding School'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Admissions:</span>
                  <span className="font-bold text-emerald-700">Session 2026-27 Open</span>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2">
                <Link
                  href={`/schools/${schoolSlug}#admissions`}
                  className="rounded-xl bg-brand py-2.5 text-center text-xs font-bold text-white hover:bg-brand/90 transition shadow-sm"
                >
                  Enquire with School →
                </Link>
                <Link
                  href={`/schools/${schoolSlug}`}
                  className="rounded-xl border border-slate-300 py-2.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  View Full Profile
                </Link>
              </div>
            </div>

            {/* Free Counselling Helper */}
            <div className="rounded-2xl bg-linear-to-br from-[#0e1f4d] to-[#1e3a8a] p-5 text-white">
              <h4 className="text-sm font-bold">Interested in {video.name}?</h4>
              <p className="mt-1 text-xs text-white/80">
                Talk directly with our admissions counselor to verify fee concessions and hostel slots.
              </p>
              <Link
                href="/counselling"
                className="mt-3 block rounded-lg bg-amber-400 py-2 text-center text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition"
              >
                Request Free Callback
              </Link>
            </div>
          </aside>
        </div>

        {/* More Videos Grid */}
        {otherVideos.length > 0 && (
          <div className="mt-14 border-t border-slate-200 pt-8">
            <h3 className="text-xl font-bold text-[#0e1f4d]">Explore Other Campus Walkthroughs</h3>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {otherVideos.map((v) => {
                const vidSlug = v.slug || v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
                const thumb = v.image || (v.youtubeId ? `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg` : '/gurukullogo.png')
                return (
                  <Link
                    key={v.name}
                    href={`/videos/${vidSlug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
                  >
                    <div className="relative aspect-video w-full bg-slate-900">
                      <Image
                        src={thumb}
                        alt={v.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 320px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        unoptimized
                      />
                      <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-bold text-white">
                        {(v.views || 15000).toLocaleString('en-IN')} views
                      </span>
                    </div>
                    <div className="p-4">
                      <h4 className="text-sm font-bold text-[#0e1f4d] group-hover:text-brand line-clamp-1">
                        {v.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">📍 {v.place}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
