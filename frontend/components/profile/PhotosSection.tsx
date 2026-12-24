'use client'

import { useState, useEffect } from 'react'
import Reveal from '@/components/home/Reveal'
import { fixMediaUrl, type ApiPhoto } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import { galleryOf, videosOf } from './extras'
import { IconCamera } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'
import PhotoLightboxModal from './PhotoLightboxModal'

/** Photos (real URLs from the school's `gallery`, illustrated scenes for the rest) and campus videos. */
export default function Photos({ school, photos: saved }: Readonly<{ school: ListedSchool; photos?: readonly ApiPhoto[] | undefined }>) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0)
  const [approvedPhotos, setApprovedPhotos] = useState<Array<{ src: string; label: string }>>([])
  const [approvedVideos, setApprovedVideos] = useState<Array<{ title: string; youtubeId?: string; searchHref: string }>>([])

  const cleanLabel = (label: string | undefined, idx: number) => {
    if (!label) return idx === 0 ? 'Campus Overview' : `Campus Photo ${idx + 1}`
    const trimmed = label.trim()
    const lower = trimmed.toLowerCase()
    if (lower === 'other' || lower === 'photo' || lower === 'general') {
      const tags = [
        'Campus Overview',
        'Academic Block',
        'Sports & Play Area',
        'Classrooms & Labs',
        'Campus Grounds',
        'Activities & Events',
        'Student Life',
        'Library & Amenities',
      ]
      return tags[idx % tags.length] || `Campus Photo ${idx + 1}`
    }
    return trimmed
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`school_media_${school.id}`)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.photos)) {
          setApprovedPhotos(
            parsed.photos.map((p: any, i: number) => ({
              src: p.url,
              label: cleanLabel(p.caption || p.category, i),
            }))
          )
        }
        if (Array.isArray(parsed.videos)) {
          setApprovedVideos(
            parsed.videos.map((v: any) => ({
              title: v.title,
              youtubeId: v.youtubeId || (v.url ? v.url.replace(/.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#&?]*).*/, '$1') : undefined),
              searchHref: v.url || `https://www.youtube.com/results?search_query=${encodeURIComponent(v.title)}`,
            }))
          )
        }
      }
    } catch {}
  }, [school.id])

  // Photos saved in the database win; otherwise use the school's gallery / illustrated scenes.
  const fromDb = (saved ?? [])
    .map((p, i) => ({
      src: fixMediaUrl(p.url) || '',
      label: cleanLabel(p.caption || p.category, i),
    }))
    .filter((p) => Boolean(p.src))
  // Every real photo (approved + database + the school's own gallery/cover), without duplicates; illustrated scenes only when there are none.
  const own = [...(school.gallery ?? []), ...(school.image ? [school.image] : [])]
    .map((src, i) => ({
      src: fixMediaUrl(src) || '',
      label: cleanLabel(i === 0 ? 'Campus Overview' : undefined, i),
    }))
    .filter((p) => Boolean(p.src))
  const approvedClean = approvedPhotos
    .map((p) => ({ ...p, src: fixMediaUrl(p.src) || '' }))
    .filter((p) => Boolean(p.src))
  const real = [...approvedClean, ...fromDb, ...own].filter((p, i, all) => all.findIndex((q) => q.src === p.src) === i)
  const photos = real.length > 0 ? real : galleryOf(school)
  const baseVideos = videosOf(school)
  const videos = [...approvedVideos, ...baseVideos].filter(
    (v, i, all) => all.findIndex((q) => (q.youtubeId && q.youtubeId === v.youtubeId) || q.title === v.title) === i
  )
  const hasReal = real.length > 0

  const openPhoto = (index: number) => {
    setActivePhotoIdx(index)
    setLightboxOpen(true)
  }

  const [showAllVideos, setShowAllVideos] = useState(false)
  const displayVideos = showAllVideos ? videos : videos.slice(0, 4)

  return (
    <section id="photos" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          {/* Header with Prominent View All Photos Button */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 pb-3.5">
            <div>
              <PanelHeading icon={<IconCamera className="h-5 w-5" />} title="Photos & Campus Tour" tint="#fde8ec" color="#e11d48" />
              <p className={SUBTITLE_TOP}>A look around the campus, classrooms, labs and playgrounds. Click any photo to view in high resolution.</p>
            </div>
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => openPhoto(0)}
                className="self-start sm:self-auto inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition cursor-pointer shrink-0"
              >
                <span>📷 View All ({photos.length}) Photos</span>
              </button>
            )}
          </div>

          {/* Photo Collage Bento Layout */}
          {photos.length >= 5 ? (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-3 md:h-[460px]">
              {/* Large Featured Photo on Left */}
              <div className="md:col-span-2 md:row-span-2 h-[260px] md:h-full">
                <button
                  type="button"
                  onClick={() => openPhoto(0)}
                  className="group relative h-full w-full overflow-hidden rounded-2xl bg-slate-900 cursor-pointer text-left shadow-sm hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                    style={{ backgroundImage: `url("${photos[0]?.src}")` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                  <span className="absolute top-3.5 left-3.5 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                    Featured Campus Photo
                  </span>
                  <span className="absolute bottom-3.5 left-3.5 text-sm sm:text-base font-bold text-white drop-shadow-md">
                    {photos[0]?.label}
                  </span>
                  <span className="absolute bottom-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md">
                    🔍
                  </span>
                </button>
              </div>

              {/* 4 Complementary Collage Photos on Right */}
              {photos.slice(1, 5).map((p, i) => {
                const isFifth = i === 3 && photos.length > 5
                return (
                  <div key={`${p.src}-${i}`} className="h-[140px] md:h-full">
                    <button
                      type="button"
                      onClick={() => openPhoto(i + 1)}
                      className="group relative h-full w-full overflow-hidden rounded-2xl bg-slate-900 cursor-pointer text-left shadow-sm hover:shadow-md"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                        style={{ backgroundImage: `url("${p.src}")` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                      {isFifth ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 p-3 text-center text-white backdrop-blur-xs transition group-hover:bg-black/80">
                          <span className="text-2xl sm:text-3xl font-black">+{photos.length - 4}</span>
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-300 mt-0.5">View All</span>
                          <span className="text-[10px] text-white/80">Full Gallery</span>
                        </div>
                      ) : (
                        <>
                          <span className="absolute bottom-2.5 left-3 text-xs font-bold text-white drop-shadow-sm line-clamp-1">
                            {p.label}
                          </span>
                          <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                            🔍
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {photos.map((p, i) => (
                <button
                  key={`${p.src}-${i}`}
                  type="button"
                  onClick={() => openPhoto(i)}
                  className="group relative aspect-[1.5] w-full overflow-hidden rounded-2xl bg-slate-900 cursor-pointer text-left shadow-sm hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                    style={{ backgroundImage: `url("${p.src}")` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <span className="absolute bottom-2.5 left-3 text-xs font-bold text-white drop-shadow-sm">
                    {p.label}
                  </span>
                  <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                    🔍
                  </span>
                </button>
              ))}
            </div>
          )}

          {!hasReal && <p className="mt-3 text-[0.804rem] text-slate-500">Illustrated previews. Real photos appear here once added by school administration.</p>}

          {/* Videos Block - ONLY shown if real videos exist */}
          {videos.length > 0 && (
            <div className="mt-8 border-t border-slate-100 pt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[1.092rem] font-bold text-[#0e1f4d]">Campus Videos ({videos.length})</h3>
                {videos.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllVideos(!showAllVideos)}
                    className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    {showAllVideos ? 'Show less videos' : `View all ${videos.length} videos →`}
                  </button>
                )}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {displayVideos.map((v, idx) => (
                  <div key={`${v.title}-${idx}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                    {v.youtubeId && (
                      <iframe
                        className="aspect-video w-full"
                        src={`https://www.youtube.com/embed/${v.youtubeId}`}
                        title={v.title}
                        loading="lazy"
                        allow="accelerometer; encrypted-media; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                    <p className="px-4 py-3 text-[0.87rem] font-semibold text-[#0e1f4d]">{v.title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Reveal>

      {/* Dynamic Lightbox Modal */}
      <PhotoLightboxModal
        photos={photos}
        currentIndex={activePhotoIdx}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setActivePhotoIdx}
      />
    </section>
  )
}
