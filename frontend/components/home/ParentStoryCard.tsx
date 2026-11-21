'use client'

import { useState } from 'react'
import type { ParentStory } from './types'

const YOUTUBE_ID = /^[\w-]{11}$/

function GoldStars() {
  return (
    <div className="flex items-center gap-0.5 text-amber-400" aria-label="5 stars">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className="text-xs sm:text-sm">★</span>
      ))}
    </div>
  )
}

/**
 * Parent Story Card matching Image 11 exactly:
 * - Top row: • PARENT STORY duration and 5 gold stars
 * - Giant orange quotation mark
 * - Clean testimonial prose
 * - Bottom row: initial avatar, parent name & school, and royal blue "▶ Watch" pill button
 */
export default function ParentStoryCard({ story }: Readonly<{ story: ParentStory }>) {
  const [playing, setPlaying] = useState(false)
  const embeddable = story.youtubeId !== undefined && YOUTUBE_ID.test(story.youtubeId)
  const initial = story.parentName.replace(/[[\]]/g, '').trim().charAt(0).toUpperCase() || 'P'

  return (
    <article className="flex h-full flex-col justify-between rounded-xl sm:rounded-2xl border border-slate-100 bg-white p-4 sm:p-6 shadow-md transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 w-full max-w-full min-w-0 overflow-hidden">
      <div className="min-w-0">
        {playing && embeddable ? (
          <div className="relative mb-4 aspect-video overflow-hidden rounded-xl bg-slate-900">
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${story.youtubeId}?autoplay=1&rel=0`}
              title={`Parent story: ${story.parentName}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : null}

        {/* Top Meta Row: • PARENT STORY duration + ★★★★★ */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 min-w-0">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500 shrink-0" aria-hidden="true" />
            <span className="truncate">PARENT STORY</span>
            {story.duration && (
              <span className="font-semibold text-slate-400 lowercase tabular-nums shrink-0">
                {story.duration}
              </span>
            )}
          </div>
          <div className="shrink-0">
            <GoldStars />
          </div>
        </div>

        {/* Giant Orange Quotation Mark as in Image 11 */}
        <div className="mt-1.5 sm:mt-2 font-serif text-3xl sm:text-4xl font-black leading-none text-orange-500 select-none">
          “
        </div>

        {/* Testimonial Quote */}
        <p className="mt-2 text-[0.84rem] sm:text-[0.92rem] leading-relaxed text-slate-700 font-normal break-words">
          {story.quote}
        </p>
      </div>

      {/* Bottom Row: Avatar + Name + Subtitle on Left; Watch Pill on Right */}
      <div className="mt-5 sm:mt-6 flex items-center justify-between gap-2 sm:gap-3 border-t border-slate-100 pt-3.5 sm:pt-4 min-w-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <span className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-full bg-[#1d4ed8] text-xs sm:text-sm font-bold text-white shadow-xs">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs sm:text-sm font-bold text-[#0e1f4d]">
              {story.parentName}
            </p>
            <p className="truncate text-[10px] sm:text-[11px] text-slate-400">
              {story.city} · {story.school}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (embeddable) setPlaying(true)
            else if (story.youtubeId) window.open(`https://youtube.com/watch?v=${story.youtubeId}`, '_blank')
          }}
          className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-full bg-[#1d4ed8] hover:bg-[#1a44c2] px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold text-white shadow-xs transition duration-150 cursor-pointer active:scale-95"
        >
          <span className="text-[9px] sm:text-[10px]" aria-hidden="true">▶</span>
          <span>Watch</span>
        </button>
      </div>
    </article>
  )
}
