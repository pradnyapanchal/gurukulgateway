"use client";

import { useEffect, useMemo, useState } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { statsOf } from "./live";
import CountUp from "./CountUp";
import { PlayIcon, Pin } from "./Icons";
import ParentStoryCard from "./ParentStoryCard";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import type { PressItem, SchoolType, VideoItem, ParentStory } from "./types";
import {
  getStoredMediaSettings,
  getStoredPress,
  getStoredStories,
  getStoredVideos,
  type MediaSortOrder,
} from "@/lib/media-content-store";

const YOUTUBE_ID = /^[\w-]{11}$/;

function VideoTile({ video }: Readonly<{ video: VideoItem }>) {
  const [playing, setPlaying] = useState(false);
  const big = video.big === true;
  const embeddable =
    video.youtubeId !== undefined && YOUTUBE_ID.test(video.youtubeId);

  const overlay =
    big ?
      "linear-gradient(to top, rgba(8,20,55,.92) 0%, rgba(8,20,55,.45) 28%, rgba(8,20,55,0) 60%)"
    : "linear-gradient(to top, rgba(8,20,55,.95) 0%, rgba(8,20,55,.55) 40%, rgba(8,20,55,.1) 100%)";
  const background =
    video.image ?
      `${overlay}, url(${video.image}), linear-gradient(160deg, ${video.fallbackColor ?? "#5d6f8c"}, #5d6f8c)`
    : "linear-gradient(160deg, #1b3f9c 0%, #12307e 45%, #0b1f55 100%)";

  const play = () => {
    if (embeddable) setPlaying(true);
    else
      window.open(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(`${video.name} campus tour`)}`,
        "_blank",
        "noopener,noreferrer",
      );
  };

  const span = "h-full";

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
    );
  }

  return (
    <div
      className={`group relative min-h-[175px] overflow-hidden rounded-[22px] bg-cover bg-center text-white transition-all duration-300 hover:shadow-[0_16px_36px_rgba(0,0,0,.35)] ${span}`}
      style={{ backgroundImage: background }}
    >
      {video.mark && (
        <span className="absolute right-5 top-2 text-h2 font-bold leading-none text-white/10">
          {video.mark}
        </span>
      )}
      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 z-10">
        <span className="flex items-center gap-1.5 rounded-full bg-[#0b1f55]/80 px-2.5 py-1 text-[0.68rem] font-bold backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
          Campus tour
        </span>
        {video.schoolType && (
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[0.65rem] font-semibold text-white backdrop-blur-sm">
            {video.schoolType}
          </span>
        )}
        {video.isPopular && (
          <span className="rounded-full bg-amber-400/90 text-amber-950 px-2 py-0.5 text-[0.65rem] font-bold">
            Popular
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={play}
        aria-label={`Play ${video.name} campus tour`}
        className={`absolute left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white/80 bg-white/15 backdrop-blur-sm transition-transform duration-200 hover:scale-105 hover:bg-white/25 cursor-pointer ${
          big ? "top-[44%] h-[76px] w-[76px]" : "top-[42%] h-12 w-12"
        }`}
      >
        <PlayIcon />
      </button>
      <div
        className={`absolute inset-x-0 bottom-0 flex items-end justify-between ${
          big ? "p-5" : "p-3.5"
        }`}
      >
        <div className="min-w-0">
          <h4
            className={`truncate font-bold leading-tight tracking-tight ${
              big ? "text-h3" : "text-[0.84rem]"
            }`}
          >
            {video.name}
          </h4>
          <p
            className={`mt-1 flex items-center gap-1.5 text-white/90 ${
              big ? "text-[0.8rem]" : "text-[0.72rem]"
            }`}
          >
            <Pin />
            {video.place}
            {video.views ? ` · ${(video.views / 1000).toFixed(1)}k views` : ""}
          </p>
        </div>
        {big && (
          <button
            type="button"
            onClick={play}
            className="ml-4 shrink-0 rounded-full border border-white/50 bg-[#0b1f55]/70 px-3.5 py-1.5 text-[0.72rem] font-bold backdrop-blur-sm transition hover:bg-white/20 active:scale-95 cursor-pointer"
          >
            Watch <span className="ml-0.5">↗</span>
          </button>
        )}
      </div>
    </div>
  );
}

function PressCard({ item }: Readonly<{ item: PressItem }>) {
  return (
    <article className="flex h-[245px] w-[min(86vw,330px)] shrink-0 flex-col rounded-2xl border border-white/15 bg-white/[0.08] p-5 text-white transition-all duration-300 hover:border-white/30 hover:bg-white/[0.12]">
      <span className="self-start rounded-full bg-white/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-blue-100">
        {item.tag}
      </span>
      <h4 className="mt-3.5 text-h4 font-bold tracking-tight">{item.outlet}</h4>
      <p className="mt-2.5 text-[0.82rem] leading-[1.55] text-white/90 line-clamp-3">
        {item.text}
      </p>
      <ul className="mt-3 list-disc space-y-0.5 pl-5 text-[0.75rem] text-white/70">
        <li>Admission and fee trends</li>
        <li>Student life and wellbeing</li>
      </ul>
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto text-[0.82rem] font-bold text-[#6fa0ff] hover:text-white"
      >
        Read coverage →
      </a>
    </article>
  );
}

const TYPE_TABS: (SchoolType | "All")[] = [
  "All",
  "Boarding School",
  "Day School",
  "Play School",
];

export default function WhyUs() {
  const listed = useSchools();
  const STATS = useMemo(() => statsOf(listed), [listed]);

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [stories, setStories] = useState<ParentStory[]>([]);
  const [press, setPress] = useState<PressItem[]>([]);
  const [activeType, setActiveType] = useState<SchoolType | "All">("All");
  const [displayMode, setDisplayMode] = useState<MediaSortOrder>("popular");

  const syncData = () => {
    setVideos(getStoredVideos());
    setStories(getStoredStories());
    setPress(getStoredPress());
    const settings = getStoredMediaSettings();
    if (settings.displayMode) setDisplayMode(settings.displayMode);
  };

  useEffect(() => {
    syncData();
    window.addEventListener("gg-media-updated", syncData);
    return () => window.removeEventListener("gg-media-updated", syncData);
  }, []);

  // Filtered & sorted videos
  const filteredVideos = useMemo(() => {
    let list = [...videos];
    if (activeType !== "All") {
      list = list.filter(
        (v) => !v.schoolType || v.schoolType === activeType,
      );
    }
    if (displayMode === "views") {
      list.sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
    } else if (displayMode === "popular") {
      list.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }
    return list.slice(0, 5);
  }, [videos, activeType, displayMode]);

  // Filtered stories
  const filteredStories = useMemo(() => {
    if (activeType === "All") return stories.slice(0, 3);
    const subset = stories.filter(
      (s) => !s.schoolType || s.schoolType === activeType,
    );
    return subset.length > 0 ? subset.slice(0, 3) : stories.slice(0, 3);
  }, [stories, activeType]);

  const headingTitle =
    activeType === "Boarding School" ?
      "Boarding school life on YouTube"
    : activeType === "Day School" ?
      "Day school campus tours & life on YouTube"
    : activeType === "Play School" ?
      "Play school & early childhood tours on YouTube"
    : "Campus tours & student life on YouTube";

  return (
    <section
      id="why-us"
      className="bg-[#10275c] pb-18 pt-14 text-white md:pb-22 md:pt-18"
    >
      <div className="container-x">
        <SectionHeading
          eyebrow="Why parents trust us"
          title="Clarity you can check"
          eyebrowClass="text-gold"
          titleClass="text-white"
        />
        <p className="mt-4 text-[0.9375rem] text-slate-300">
          Figures below are counted live from verified schools listed on this platform.
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 xl:grid-cols-6">
          {STATS.map(([value, label], i) => (
            <Reveal key={label} delay={i * 50}>
              <dt className="text-stat font-semibold tabular-nums tracking-tight text-gold">
                <CountUp value={value} />
              </dt>
              <dd className="mt-1.5 text-[0.8rem] text-white/85">{label}</dd>
            </Reveal>
          ))}
        </dl>

        {/* School Type & Mode Filters */}
        <div className="mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-white/10 pt-8">
          <div>
            <h3 className="text-h4 font-bold tracking-tight text-white">
              {headingTitle}
            </h3>
            <p className="mt-1 text-[0.8rem] text-[#7fa6ff]">
              Virtual campus walkthroughs and parent stories across Boarding, Day, and Play schools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.74rem] text-white/70 mr-1 hidden sm:inline">Type:</span>
            {TYPE_TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveType(t)}
                className={`rounded-full px-3.5 py-1 text-[0.76rem] font-semibold transition-all duration-200 cursor-pointer ${
                  activeType === t ?
                    "bg-[#f5c542] text-[#0e1a3d] shadow-sm font-bold"
                  : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Video Grid */}
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-[2.07fr_1fr_1fr] lg:auto-rows-[172px] lg:gap-5">
          {filteredVideos.map((v, i) => (
            <Reveal
              key={`${v.name}-${i}`}
              delay={i * 60}
              className={
                v.big === true ? "row-span-2 md:col-span-2 lg:col-span-1" : ""
              }
            >
              <VideoTile video={v} />
            </Reveal>
          ))}
        </div>

        {/* Parent Stories */}
        <div className="mt-12">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-h4 font-bold tracking-tight text-white">
              Parent Stories & Experiences
            </h4>
            <span className="text-[0.78rem] text-[#7fa6ff]">
              Real testimonials from parents across India
            </span>
          </div>
          <div className="grid gap-5 md:grid-cols-3 lg:gap-6">
            {filteredStories.map((story, i) => (
              <Reveal key={story.id} delay={i * 70} className="h-full">
                <ParentStoryCard story={story} />
              </Reveal>
            ))}
          </div>
        </div>

        <p className="mt-14 flex items-center gap-3 text-[0.72rem] font-bold uppercase tracking-[0.2em] text-gold">
          <span className="h-[2px] w-8 bg-linear-to-r from-red-500 to-orange-400" />
          Education & Schools in the press
        </p>
      </div>

      <div className="container-x mt-6">
        <div className="overflow-hidden mask-[linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] motion-reduce:overflow-x-auto">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 gap-5 pr-5"
                aria-hidden={copy === 1}
              >
                {press.map((p) => (
                  <PressCard key={`${p.outlet}-${copy}`} item={p} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
