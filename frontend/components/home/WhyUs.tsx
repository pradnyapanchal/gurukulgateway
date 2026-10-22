'use client'

import { useMemo, useState } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { PARENT_STORIES, PRESS, VIDEOS } from './data'
import { statsOf } from './live'
import CountUp from './CountUp'
import { PlayIcon, Pin } from './Icons'
import ParentStoryCard from './ParentStoryCard'
import Reveal from './Reveal'
import SectionHeading from './SectionHeading'
import type { PressItem, VideoItem } from './types'

const YOUTUBE_ID = /^[\w-]{11}$/

function VideoTile({ video }: Readonly<{ video: VideoItem }>) {
  const [playing, setPlaying] = useState(false)
  const big = video.big === true
  const embeddable = video.youtubeId !== undefined && YOUTUBE_ID.test(video.youtubeId)

  const overlay = big
    ? 'linear-gradient(to top, rgba(8,20,55,.92) 0%, rgba(8,20,55,.45) 28%, rgba(8,20,55,0) 60%)'
    : 'linear-gradient(to top, rgba(8,20,55,.95) 0%, rgba(8,20,55,.55) 40%, rgba(8,20,55,.1) 100%)'
  const background = video.image
    ? `${overlay}, url(${video.image}), linear-gradient(160deg, ${video.fallbackColor ?? '#5d6f8c'}, #5d6f8c)`
    : 'linear-gradient(160deg, #1b3f9c 0%, #12307e 45%, #0b1f55 100%)'

  const play = () => {
    if (embeddable) setPlaying(true)
    else window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${video.name} campus tour`)}`, '_blank', 'noopener,noreferrer')
  }

  const span = 'h-full'

  if (playing && embeddable) {
    return (
      <div className={`overflow-hidden rounded-[22px] bg-black ${span}`}>
        <iframe
          className="h-full min-h-[175px] w-full"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
          title={video.name}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    )
  }

  return (
    <div className={`group relative min-h-[175px] overflow-hidden rounded-[22px] bg-cover bg-center text-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(0,0,0,.35)] ${span}`} style={{ backgroundImage: background }}>
      {video.mark && <span className="absolute right-5 top-2 text-h2 font-bold leading-none text-white/10">{video.mark}</span>}
      <span className={`absolute flex items-center gap-2 rounded-full bg-[#0b1f55]/70 font-bold backdrop-blur-sm ${big ? 'left-[18px] top-[18px] px-4 py-[6px] text-[0.72rem]' : 'left-[14px] top-[14px] px-3 py-[5px] text-[0.72rem]'}`}>
        <span className="h-2 w-2 rounded-full bg-red-500" />Campus tour
      </span>
      <button
        type="button"
        onClick={play}
        aria-label={`Play ${video.name} campus tour`}
        className={`absolute left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white/80 bg-white/15 backdrop-blur-sm transition hover:scale-105 hover:bg-white/25 ${big ? 'top-[44%] h-[88px] w-[88px]' : 'top-[42%] h-14 w-14'}`}
      >
        <PlayIcon />
      </button>
      <div className={`absolute inset-x-0 bottom-0 flex items-end justify-between ${big ? 'p-[22px]' : 'p-[14px]'}`}>
        <div className="min-w-0">
          <h4 className={`truncate font-bold leading-tight tracking-tight ${big ? 'text-h3' : 'text-[0.84rem]'}`}>{video.name}</h4>
          <p className={`mt-1 flex items-center gap-2 text-white/90 ${big ? 'text-[0.8rem]' : 'text-[0.72rem]'}`}><Pin />{video.place}</p>
        </div>
        {big && (
          <button type="button" onClick={play} className="ml-4 shrink-0 rounded-full border border-white/50 bg-[#0b1f55]/60 px-4 py-2 text-[0.75rem] font-bold backdrop-blur-sm transition hover:bg-white/20 active:scale-95">
            Watch on YouTube <span className="ml-1">↗</span>
          </button>
        )}
      </div>
    </div>
  )
}

function PressCard({ item }: Readonly<{ item: PressItem }>) {
  return (
    <article className="flex h-[255px] w-[min(86vw,340px)] shrink-0 flex-col rounded-[18px] border border-white/15 bg-white/[0.07] p-5 text-white transition duration-300 hover:border-white/30 hover:bg-white/[0.11]">
      <span className="self-start rounded-full bg-white/10 px-4 py-[6px] text-[0.72rem] font-bold uppercase tracking-wider text-blue-100">{item.tag}</span>
      <h4 className="mt-4 text-h4 font-bold tracking-tight">{item.outlet}</h4>
      <p className="mt-3 text-[0.84rem] leading-[1.55] text-white/90">{item.text}</p>
      <ul className="mt-4 list-disc space-y-1 pl-6 text-[0.78rem] text-white/75">
        <li>Admission and fee trends</li>
        <li>Student life and wellbeing</li>
      </ul>
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-auto text-[0.84rem] font-bold text-[#6fa0ff] hover:text-white">
        Read coverage →
      </a>
    </article>
  )
}

export default function WhyUs() {
  const listed = useSchools()
  const STATS = useMemo(() => statsOf(listed), [listed])
  return (
    <section id="why-us" className="bg-[#10275c] pb-20 pt-14 text-white md:pb-24 md:pt-20">
      <div className="container-x">
        <SectionHeading eyebrow="Why parents trust us" title="Clarity you can check" eyebrowClass="text-gold" titleClass="text-white" />
        <p className="mt-6 text-[0.9375rem] text-slate-300">Figures below are counted live from the schools listed on this site.</p>

        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 xl:grid-cols-6">
          {STATS.map(([value, label], i) => (
            <Reveal key={label} delay={i * 80}>
              <dt className="text-stat font-semibold tabular-nums tracking-tight text-gold"><CountUp value={value} /></dt>
              <dd className="mt-2 text-[0.8rem] text-white/85">{label}</dd>
            </Reveal>
          ))}
        </dl>

        <h3 className="mt-14 text-h4 font-bold tracking-tight">Boarding school life on YouTube</h3>
        <p className="mt-2 text-[0.8rem] text-[#7fa6ff]">Campus tours and student stories. Tiles with a video play right here.</p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-[2.07fr_1fr_1fr] lg:auto-rows-[172px] lg:gap-5">
          {VIDEOS.map((v, i) => <Reveal key={v.name} delay={i * 90} variant="zoom" className={v.big === true ? "row-span-2 md:col-span-2 lg:col-span-1" : ""}><VideoTile video={v} /></Reveal>)}
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3 lg:gap-7">
          {PARENT_STORIES.map((story, i) => <Reveal key={story.id} delay={i * 110} className="h-full"><ParentStoryCard story={story} /></Reveal>)}
        </div>

        <p className="mt-16 flex items-center gap-3 text-[0.72rem] font-bold uppercase tracking-[0.2em] text-gold">
          <span className="h-[3px] w-8 bg-linear-to-r from-red-500 to-orange-400" />Boarding schools in the press
        </p>
      </div>

      <div className="container-x mt-8">
      <div className="overflow-hidden mask-[linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] motion-reduce:overflow-x-auto">
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 gap-6 pr-6" aria-hidden={copy === 1}>
              {PRESS.map((p) => <PressCard key={p.outlet} item={p} />)}
            </div>
          ))}
        </div>
      </div>
      </div>
    </section>
  )
}
