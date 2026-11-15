"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSchools } from "@/components/schools/SchoolsContext";
import { statsOf } from "./live";
import CountUp from "./CountUp";
import { Pin } from "./Icons";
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
import { getContentLimits } from "@/lib/site-settings-store";

function VideoTile({ video }: Readonly<{ video: VideoItem }>) {
  const youtubeUrl = video.youtubeId
    ? `https://www.youtube.com/watch?v=${video.youtubeId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${video.name} campus tour`)}`;

  const coverPhoto = video.youtubeId
    ? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`
    : video.image || "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80";

  return (
    <a
      href={youtubeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-[#f5c542] hover:shadow-2xl aspect-[16/10] sm:aspect-[16/9]"
      title={`Watch ${video.name} campus tour on YouTube`}
    >
      {/* Background Cover Image with Zoom Effect */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-out group-hover:scale-105"
        style={{ backgroundImage: `url(${coverPhoto})` }}
      />

      {/* Dark Scrim Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#06102b] via-[#06102b]/40 to-black/20" />

      {/* Top Badges */}
      <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/95 px-2.5 py-0.5 text-[0.68rem] font-bold text-white shadow-xs backdrop-blur-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
          Campus Tour
        </span>
        <span className="rounded-full bg-black/60 backdrop-blur-xs px-2.5 py-0.5 text-[0.68rem] font-semibold text-white/90">
          {video.schoolType || "Boarding"}
        </span>
      </div>

      {/* Center YouTube Play Button */}
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600/90 text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:bg-red-600">
          <svg className="w-5 h-5 fill-current ml-0.5" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      </div>

      {/* Bottom Title & Details */}
      <div className="relative z-10 p-4 space-y-1">
        <h4 className="font-bold text-white text-sm sm:text-base leading-snug line-clamp-1 group-hover:text-[#f5c542] transition-colors">
          {video.name}
        </h4>
        <div className="flex items-center justify-between text-xs text-white/80">
          <span className="flex items-center gap-1">
            <Pin />
            {video.place}
          </span>
          <span className="text-[11px] font-semibold text-[#f5c542] group-hover:underline">
            Watch on YouTube ↗
          </span>
        </div>
      </div>
    </a>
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

        {/* Video Grid: Balanced Card Layout with YouTube Cover & Redirect */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVideos.slice(0, getContentLimits().homepageVideoLimit || 3).map((v, i) => (
            <Reveal key={`${v.name}-${i}`} delay={i * 60}>
              <VideoTile video={v} />
            </Reveal>
          ))}
        </div>

        {/* View All Videos CTA */}
        <div className="mt-7 flex justify-center">
          <Link
            href="/videos"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20 hover:border-white/40 active:scale-95 shadow-sm"
          >
            <span>Explore all campus video tours ({filteredVideos.length})</span>
            <span>→</span>
          </Link>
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
