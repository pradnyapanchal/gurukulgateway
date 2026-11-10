'use client'

import { useCallback, useEffect, useState } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ApiPhoto } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import { galleryOf, videosOf } from './extras'
import { IconCamera } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'

const FALLBACK_CAMPUS_IMAGE = 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80'

/** Photos (real URLs from the school's `gallery`, illustrated scenes for the rest) and campus videos with full interactive Lightbox. */
export default function Photos({ school, photos: saved }: Readonly<{ school: ListedSchool; photos?: readonly ApiPhoto[] | undefined }>) {
  // Photos saved in the database win; otherwise use the school's gallery / illustrated scenes.
  const fromDb = (saved ?? []).map((p, i) => ({ src: p.url, label: p.caption || p.category || `Campus Photo ${i + 1}` }))
  const own = [...(school.gallery ?? []), ...(school.image ? [school.image] : [])].map((src, i) => ({ src, label: `Campus Photo ${i + 1}` }))
  const real = [...fromDb, ...own].filter((p, i, all) => all.findIndex((q) => q.src === p.src) === i)
  const photos = real.length > 0 ? real : galleryOf(school)
  const videos = videosOf(school)
  const hasReal = fromDb.length > 0 || (school.gallery?.length ?? 0) > 0 || Boolean(school.image)

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const openLightbox = (index: number) => setLightboxIndex(index)
  const closeLightbox = () => setLightboxIndex(null)

  const prevPhoto = useCallback(() => {
    if (lightboxIndex === null) return
    setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length)
  }, [lightboxIndex, photos.length])

  const nextPhoto = useCallback(() => {
    if (lightboxIndex === null) return
    setLightboxIndex((lightboxIndex + 1) % photos.length)
  }, [lightboxIndex, photos.length])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') prevPhoto()
      if (e.key === 'ArrowRight') nextPhoto()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxIndex, prevPhoto, nextPhoto])

  return (
    <section id="photos" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconCamera className="h-5 w-5" />} title="Photos & Videos" tint="#fde8ec" color="#e11d48" />
          <p className={SUBTITLE_TOP}>A look around the campus, classrooms, labs and playgrounds. Click any photo to view in full resolution.</p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {photos.map((p, i) => (
              <Reveal key={`${p.label}-${i}`} variant="zoom" delay={(i % 4) * 80}>
                <button
                  type="button"
                  onClick={() => openLightbox(i)}
                  className="group relative aspect-[1.5] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left transition duration-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#e11d48]"
                  title={`Click to view ${p.label}`}
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    onError={(e) => {
                      const target = e.currentTarget
                      if (target.src !== FALLBACK_CAMPUS_IMAGE) {
                        target.src = FALLBACK_CAMPUS_IMAGE
                      }
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  {/* Subtle hover overlay with view badge */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-95" />
                  
                  <div className="absolute top-2.5 right-2.5 rounded-lg bg-black/50 px-2 py-1 text-[0.68rem] font-medium text-white backdrop-blur-xs opacity-0 transition-opacity group-hover:opacity-100">
                    🔍 View photo
                  </div>

                  <figcaption className="absolute inset-x-0 bottom-0 px-3.5 pb-2.5 text-[0.82rem] font-semibold text-white truncate">
                    {p.label}
                  </figcaption>
                </button>
              </Reveal>
            ))}
          </div>
          {!hasReal && <p className="mt-3 text-[0.804rem] text-slate-500">Illustrated previews. Real photos appear here once added to this school&apos;s <code>gallery</code>.</p>}

          <h3 className="mt-8 text-[1.092rem] font-bold text-[#0e1f4d]">Videos</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {videos.map((v, idx) => (
              <div key={`${v.title}-${idx}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {v.youtubeId ? (
                  <iframe
                    className="aspect-video w-full"
                    src={`https://www.youtube.com/embed/${v.youtubeId}`}
                    title={v.title}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <a href={v.searchHref} target="_blank" rel="noopener noreferrer" className="group grid aspect-video place-items-center bg-linear-to-br from-[#0e1f4d] to-[#2f58c8] text-white">
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20 text-[1.266rem] transition group-hover:scale-110">▶</span>
                  </a>
                )}
                <p className="px-4 py-3 text-[0.87rem] font-semibold text-[#0e1f4d]">{v.title}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Full-Screen Interactive Photo Lightbox Modal */}
      {lightboxIndex !== null && photos[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Campus photo preview"
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/90 p-4 sm:p-6 backdrop-blur-md transition-opacity"
          onClick={closeLightbox}
        >
          {/* Top Bar */}
          <div className="flex w-full max-w-5xl items-center justify-between text-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold">
                Photo {lightboxIndex + 1} of {photos.length}
              </span>
              <p className="text-sm font-medium text-slate-200 truncate max-w-[20rem] sm:max-w-md">
                {photos[lightboxIndex].label}
              </p>
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Close photo viewer"
            >
              ✕
            </button>
          </div>

          {/* Central Image with Left/Right Arrows */}
          <div className="relative flex flex-1 items-center justify-center my-4 w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={prevPhoto}
              aria-label="Previous photo"
              className="absolute left-2 sm:left-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-white/20 hover:scale-110"
            >
              ❮
            </button>

            <img
              src={photos[lightboxIndex].src}
              alt={photos[lightboxIndex].label}
              onError={(e) => {
                const target = e.currentTarget
                if (target.src !== FALLBACK_CAMPUS_IMAGE) {
                  target.src = FALLBACK_CAMPUS_IMAGE
                }
              }}
              className="max-h-[75vh] max-w-[85vw] rounded-2xl object-contain shadow-2xl"
            />

            <button
              type="button"
              onClick={nextPhoto}
              aria-label="Next photo"
              className="absolute right-2 sm:right-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-white/20 hover:scale-110"
            >
              ❯
            </button>
          </div>

          {/* Thumbnail Strip */}
          <div className="flex max-w-4xl gap-2 overflow-x-auto py-2" onClick={(e) => e.stopPropagation()}>
            {photos.map((p, idx) => (
              <button
                key={`thumb-${idx}`}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                  idx === lightboxIndex ? 'border-white scale-105 opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
                }`}
              >
                <img
                  src={p.src}
                  alt=""
                  onError={(e) => {
                    const target = e.currentTarget
                    if (target.src !== FALLBACK_CAMPUS_IMAGE) target.src = FALLBACK_CAMPUS_IMAGE
                  }}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
