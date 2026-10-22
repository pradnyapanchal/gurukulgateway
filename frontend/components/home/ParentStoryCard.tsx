'use client'

import { useState } from 'react'
import { PlayIcon } from './Icons'
import type { ParentStory } from './types'

const YOUTUBE_ID = /^[\w-]{11}$/

function Stars() {
  return (
    <span className="flex gap-0.5 text-gold" role="img" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 2.500 2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9Z" />
        </svg>
      ))}
    </span>
  )
}

/** Parent story card: video on top, quote and parent below, "Watch story" button at the bottom. */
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
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_rgba(5,15,50,.35)] ring-1 ring-white/10 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_60px_rgba(5,15,50,.45)]">
      {/* Video area */}
      <div className="relative aspect-video overflow-hidden" style={{ backgroundImage: `linear-gradient(135deg, ${story.from}, ${story.to})` }}>
        {playing && embeddable ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${story.youtubeId}?autoplay=1&rel=0`}
            title={`Parent story: ${story.parentName}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,.28),transparent_55%)]" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/45 to-transparent" />
            <span className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-[#1d3fb0]">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />Parent story
            </span>
            <span className="absolute bottom-3 right-4 rounded-md bg-black/60 px-2 py-0.5 text-[0.72rem] font-semibold tabular-nums text-white backdrop-blur-sm">{story.duration}</span>
            <button
              type="button"
              onClick={play}
              aria-label={`Play story from ${story.parentName}`}
              className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-brand shadow-[0_10px_30px_rgba(0,0,0,.35)] transition duration-300 before:absolute before:inset-0 before:-z-10 before:animate-ping before:rounded-full before:bg-white/40 hover:scale-110 active:scale-95"
            >
              <PlayIcon className="ml-1 h-6 w-6" />
            </button>
            {soon && (
              <span className="absolute inset-x-4 bottom-3 rounded-lg bg-[#0b1f4d]/90 px-3 py-2 text-center text-[0.78rem] font-medium text-white" role="status">
                Video coming soon
              </span>
            )}
          </>
        )}
      </div>

      {/* Story */}
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <Stars />
        <p className="mt-3 text-[0.9rem] leading-relaxed text-slate-600">&ldquo;{story.quote}&rdquo;</p>
        <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#2f63e8] to-[#12307f] text-[1rem] font-bold text-white">{initial}</span>
          <div className="min-w-0">
            <p className="truncate text-[0.9375rem] font-bold text-[#0e1f4d]">{story.parentName}</p>
            <p className="truncate text-[0.78rem] text-slate-500">Parent · {story.city} · {story.school}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={play}
          className="btn-shine mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] py-3 text-[0.84rem] font-bold text-white shadow-md shadow-blue-600/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/35 active:scale-[0.98]"
        >
          <PlayIcon className="h-4 w-4" />
          Watch story
        </button>
      </div>
    </article>
  )
}
