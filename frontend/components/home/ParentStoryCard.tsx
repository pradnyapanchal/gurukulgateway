'use client'

import { useState } from 'react'
import { PlayIcon } from './Icons'
import type { ParentStory } from './types'

const YOUTUBE_ID = /^[\w-]{11}$/

function Stars() {
  return (
    <span className="flex gap-0.5 text-[#f5c542]" role="img" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 2.500 2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9Z" />
        </svg>
      ))}
    </span>
  )
}

/** Compact parent story card matching GurukulGateway design. */
export default function ParentStoryCard({ story }: Readonly<{ story: ParentStory }>) {
  const [playing, setPlaying] = useState(false)
  const [soon, setSoon] = useState(false)
  const embeddable = story.youtubeId !== undefined && YOUTUBE_ID.test(story.youtubeId)
  const initial = story.parentName.replace(/[[\]]/g, '').trim().charAt(0).toUpperCase() || 'P'

  const play = () => {
    if (embeddable) {
      setPlaying(true)
      return
    }
    setSoon(true)
    window.setTimeout(() => setSoon(false), 2500)
  }

  return (
    <article className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(5,15,50,.18)] transition-shadow duration-200 hover:shadow-[0_14px_32px_rgba(5,15,50,.28)]">
      {/* Compact Video / Header Strip */}
      <div>
        {playing && embeddable ? (
          <div className="relative mb-3 aspect-video overflow-hidden rounded-xl bg-slate-900">
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${story.youtubeId}?autoplay=1&rel=0`}
              title={`Parent story: ${story.parentName}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-[#1d3fb0]">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                Parent Story
              </span>
              {story.duration && (
                <span className="text-[0.68rem] font-semibold tabular-nums text-slate-400">
                  {story.duration}
                </span>
              )}
            </div>
            <Stars />
          </div>
        )}

        <p className="text-[0.84rem] leading-relaxed text-slate-600 line-clamp-3">
          &ldquo;{story.quote}&rdquo;
        </p>

        {soon && (
          <p className="mt-2 rounded-lg bg-[#0b1f4d]/90 px-2.5 py-1 text-center text-[0.72rem] font-medium text-white" role="status">
            Video story coming soon
          </p>
        )}
      </div>

      {/* Compact Footer: Parent info + inline Watch button */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#2f63e8] to-[#12307f] text-[0.85rem] font-bold text-white">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[0.85rem] font-bold text-[#0e1f4d]">{story.parentName}</p>
            <p className="truncate text-[0.72rem] text-slate-500">{story.city} · {story.school}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={play}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-1.5 text-[0.74rem] font-bold text-white shadow-xs transition hover:bg-[#1d4ed8] cursor-pointer"
        >
          <PlayIcon className="h-3 w-3" />
          Watch
        </button>
      </div>
    </article>
  )
}
