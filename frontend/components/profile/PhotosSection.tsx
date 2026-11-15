'use client'

import { useState } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ApiPhoto } from '@/lib/api'
import type { ListedSchool } from '@/components/schools/types'
import { galleryOf, videosOf } from './extras'
import { IconCamera } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'
import PhotoLightboxModal from './PhotoLightboxModal'

/** Photos (real URLs from the school's `gallery`, illustrated scenes for the rest) and campus videos. */
export default function Photos({ school, photos: saved }: Readonly<{ school: ListedSchool; photos?: readonly ApiPhoto[] | undefined }>) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0)

  // Photos saved in the database win; otherwise use the school's gallery / illustrated scenes.
  const fromDb = (saved ?? []).map((p, i) => ({ src: p.url, label: p.caption || p.category || `Photo ${i + 1}` }))
  // Every real photo (database + the school's own gallery/cover), without duplicates; illustrated scenes only when there are none.
  const own = [...(school.gallery ?? []), ...(school.image ? [school.image] : [])].map((src, i) => ({ src, label: `Photo ${i + 1}` }))
  const real = [...fromDb, ...own].filter((p, i, all) => all.findIndex((q) => q.src === p.src) === i)
  const photos = real.length > 0 ? real : galleryOf(school)
  const videos = videosOf(school)
  const hasReal = fromDb.length > 0 || (school.gallery?.length ?? 0) > 0 || Boolean(school.image)

  const openPhoto = (index: number) => {
    setActivePhotoIdx(index)
    setLightboxOpen(true)
  }

  const MAX_PREVIEW = 6
  const displayPhotos = photos.slice(0, MAX_PREVIEW)
  const remainingCount = photos.length - (MAX_PREVIEW - 1)
  const [showAllVideos, setShowAllVideos] = useState(false)
  const displayVideos = showAllVideos ? videos : videos.slice(0, 2)

  return (
    <section id="photos" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 pb-3">
            <div>
              <PanelHeading icon={<IconCamera className="h-5 w-5" />} title="Photos & Videos" tint="#fde8ec" color="#e11d48" />
              <p className={SUBTITLE_TOP}>A look around the campus, classrooms, labs and playgrounds. Click any photo to view in high resolution.</p>
            </div>
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => openPhoto(0)}
                className="self-start sm:self-auto rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-[#0e1f4d] hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition cursor-pointer shrink-0"
              >
                📷 View All {photos.length} Photos
              </button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
            {displayPhotos.map((p, i) => {
              const isLastCard = i === MAX_PREVIEW - 1 && photos.length > MAX_PREVIEW
              return (
                <Reveal key={`${p.label}-${i}`} variant="zoom" delay={(i % 3) * 80}>
                  <button
                    type="button"
                    onClick={() => openPhoto(i)}
                    className="group zoom-frame relative aspect-[1.5] w-full overflow-hidden rounded-xl bg-[#1b2a5c] text-left transition hover:ring-3 hover:ring-[#3441d6]/60 cursor-pointer shadow-sm hover:shadow-md"
                  >
                    <div
                      aria-hidden="true"
                      className="zoom-img absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                      style={{ backgroundImage: `url("${p.src}")` }}
                    />
                    {isLastCard ? (
                      <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-3 text-center text-white backdrop-blur-xs transition group-hover:bg-black/85">
                        <span className="text-2xl font-extrabold sm:text-3xl">+{remainingCount}</span>
                        <span className="mt-1 text-xs font-bold uppercase tracking-wider text-amber-300">More Photos</span>
                        <span className="mt-0.5 text-[11px] text-white/80">Click to view all</span>
                      </span>
                    ) : (
                      <>
                        <span className="absolute inset-0 bg-linear-to-t from-[#050d26]/85 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                        <span className="absolute bottom-2.5 left-3 text-[0.82rem] font-bold text-white drop-shadow-sm">
                          {p.label}
                        </span>
                        <span className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                          🔍
                        </span>
                      </>
                    )}
                  </button>
                </Reveal>
              )
            })}
          </div>
          {!hasReal && <p className="mt-3 text-[0.804rem] text-slate-500">Illustrated previews. Real photos appear here once added to this school&apos;s <code>gallery</code>.</p>}

          {videos.length > 0 && (
            <>
              <div className="mt-8 flex items-center justify-between">
                <h3 className="text-[1.092rem] font-bold text-[#0e1f4d]">Videos ({videos.length})</h3>
                {videos.length > 2 && (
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
            </>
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
