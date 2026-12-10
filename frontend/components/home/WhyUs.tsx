"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSchools } from "@/components/schools/SchoolsContext";
import { statsOf } from "./live";
import CountUp from "./CountUp";
import { Pin } from "./Icons";
import ParentStoryCard from "./ParentStoryCard";
import SectionHeading, { useHomeSection } from "./SectionHeading";
import type { SchoolType, VideoItem, ParentStory } from "./types";
import {
  fetchSiteMediaFromApi,
  getStoredMediaSettings,
  getStoredStories,
  getStoredVideos,
  type MediaSortOrder,
} from "@/lib/media-content-store";
import { getContentLimits } from "@/lib/site-settings-store";

const FALLBACK_CAMPUS_COVER =
  "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=800&q=80";

function VideoTile({ video }: Readonly<{ video: VideoItem }>) {
  const youtubeUrl = video.youtubeId
    ? `https://www.youtube.com/watch?v=${video.youtubeId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${video.name} campus tour`)}`;

  const initialCover = video.youtubeId
    ? `https://i.ytimg.com/vi/${video.youtubeId}/mqdefault.jpg`
    : video.image || FALLBACK_CAMPUS_COVER;

  const [coverSrc, setCoverSrc] = useState(initialCover);

  return (
    <a
      href={youtubeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-md transition-shadow duration-200 hover:border-[#f5c542] hover:shadow-2xl aspect-[16/9]"
      title={`Watch ${video.name} campus tour on YouTube`}
    >
      {/* Background Cover Image (16:9 native, no letterbox lines) */}
      <img
        src={coverSrc}
        alt={`${video.name} campus tour`}
        onError={() => {
          if (coverSrc !== FALLBACK_CAMPUS_COVER) setCoverSrc(FALLBACK_CAMPUS_COVER);
        }}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />

      {/* Clean Scrim Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#06102b]/95 via-[#06102b]/35 to-black/20" />

      {/* Top Badges */}
      <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/95 px-2.5 py-0.5 text-[0.68rem] font-bold text-white shadow-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          Campus Tour
        </span>
        <span className="rounded-full bg-black/60 px-2.5 py-0.5 text-[0.68rem] font-semibold text-white/95">
          {video.schoolType || "Boarding School"}
        </span>
      </div>

      {/* Center YouTube Play Button */}
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600/95 text-white shadow-lg transition-transform duration-200 group-hover:scale-105">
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
        <div className="flex items-center justify-between text-xs text-white/85">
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
  const [activeType, setActiveType] = useState<SchoolType | "All">("All");
  const [displayMode, setDisplayMode] = useState<MediaSortOrder>("popular");
  const sliderRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const scrollToSlide = (index: number) => {
    if (!sliderRef.current) return;
    const items = sliderRef.current.children;
    if (items[index]) {
      (items[index] as HTMLElement).scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
      setActiveSlide(index);
    }
  };

  const slidePrev = () => {
    if (activeSlide > 0) {
      scrollToSlide(activeSlide - 1);
    }
  };

  const slideNext = () => {
    if (activeSlide < filteredStories.length - 1) {
      scrollToSlide(activeSlide + 1);
    }
  };

  const handleSliderScroll = () => {
    if (!sliderRef.current) return;
    const container = sliderRef.current;
    const scrollLeft = container.scrollLeft;
    const itemWidth = container.offsetWidth * 0.84;
    if (itemWidth > 0) {
      const newIndex = Math.round(scrollLeft / itemWidth);
      setActiveSlide(Math.min(Math.max(newIndex, 0), filteredStories.length - 1));
    }
  };

  const syncData = () => {
    setVideos(getStoredVideos());
    setStories(getStoredStories());
    const settings = getStoredMediaSettings();
    if (settings.displayMode) setDisplayMode(settings.displayMode);
  };

  useEffect(() => {
    syncData();
    fetchSiteMediaFromApi().then((d) => {
      setVideos(d.videos);
      setStories(d.stories);
      if (d.settings?.displayMode) setDisplayMode(d.settings.displayMode);
    });
    window.addEventListener("gg-media-updated", syncData);
    return () => window.removeEventListener("gg-media-updated", syncData);
  }, []);

  // Only show type tabs that actually have videos
  const availableVideoTypes = useMemo(() => {
    return TYPE_TABS.filter((t) => {
      if (t === "All") return videos.length > 0;
      return videos.some((v) => v.schoolType === t);
    });
  }, [videos]);

  // Filtered & sorted videos
  const filteredVideos = useMemo(() => {
    let list = [...videos];
    if (activeType !== "All") {
      list = list.filter((v) => v.schoolType === activeType);
    }
    if (displayMode === "views") {
      list.sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
    } else if (displayMode === "popular") {
      list.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }
    return list;
  }, [videos, activeType, displayMode]);

  // Filtered stories
  const filteredStories = useMemo(() => {
    if (activeType === "All") return stories.slice(0, 3);
    const subset = stories.filter((s) => s.schoolType === activeType);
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

  const whySec = useHomeSection("why_us");
  const displayStats = useMemo(() => {
    if (whySec?.whyStatsMode === "manual" && Array.isArray(whySec.whyStats) && whySec.whyStats.length > 0) {
      return STATS.map(([defVal, defLbl], idx) => {
        const custom = whySec.whyStats?.[idx];
        const val = custom?.value?.trim() || defVal;
        const lbl = custom?.label?.trim() || defLbl;
        return [val, lbl] as [string, string];
      });
    }
    return STATS;
  }, [STATS, whySec]);

  return (
    <section
      id="why-us"
      className="bg-[#10275c] pb-18 pt-14 text-white md:pb-22 md:pt-18"
    >
      <div className="container-x">
        <SectionHeading
          sectionKey="why_us"
          eyebrow="Why parents trust us"
          title="Clarity you can check"
          eyebrowClass="text-gold"
          titleClass="text-white"
        />
        <p className="mt-4 text-[0.9375rem] text-slate-300">
          {whySec?.subtitle?.trim() || "Figures below are counted live from verified schools listed on this platform."}
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 xl:grid-cols-6">
          {displayStats.map(([value, label]) => (
            <div key={label}>
              <dt className="text-stat font-semibold tabular-nums tracking-tight text-gold">
                <CountUp value={value} />
              </dt>
              <dd className="mt-1.5 text-[0.8rem] text-white/85">{label}</dd>
            </div>
          ))}
        </dl>

        {/* Videos Section (Hidden if no videos exist) */}
        {filteredVideos.length > 0 && (
          <>
            <div className="mt-14 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-white/10 pt-8">
              <div>
                <h3 className="text-h4 font-bold tracking-tight text-white">
                  {headingTitle}
                </h3>
                <p className="mt-1 text-[0.8rem] text-[#7fa6ff]">
                  Virtual campus walkthroughs and parent stories across Boarding, Day, and Play schools.
                </p>
              </div>

              {availableVideoTypes.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[0.74rem] text-white/70 mr-1 hidden sm:inline">Type:</span>
                  {availableVideoTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setActiveType(t)}
                      className={`rounded-full px-3.5 py-1 text-[0.76rem] font-semibold transition-colors duration-150 cursor-pointer ${
                        activeType === t ?
                          "bg-[#f5c542] text-[#0e1a3d] shadow-sm font-bold"
                        : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredVideos.slice(0, getContentLimits().homepageVideoLimit || 3).map((v, i) => (
                <VideoTile key={`${v.name}-${i}`} video={v} />
              ))}
            </div>

            <div className="mt-7 flex justify-center">
              <Link
                href="/videos"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 hover:border-white/40 shadow-sm"
              >
                <span>Explore all campus video tours ({filteredVideos.length})</span>
                <span>→</span>
              </Link>
            </div>
          </>
        )}

        {/* Parent Stories Section - Native WhyUs Blue Background with Sliding Carousel */}
        {filteredStories.length > 0 && (
          <div className="mt-14 border-t border-white/10 pt-10 text-left">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6 sm:mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  — PARENT STORIES
                </p>
                <h3 className="mt-1 font-serif text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
                  Parent stories and experiences
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-blue-200">
                  Real testimonials from parents across India
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3.5 w-full sm:w-auto">
                <Link
                  href="/stories"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white hover:text-amber-300 border-b-2 border-amber-400 pb-0.5 transition shrink-0"
                >
                  <span>Explore all stories</span>
                  <span>→</span>
                </Link>

                {/* Sliding navigation buttons */}
                <div className="flex items-center gap-1.5 md:hidden">
                  <button
                    type="button"
                    onClick={slidePrev}
                    disabled={activeSlide === 0}
                    className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-white/10 text-white text-lg font-bold transition hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Previous parent story"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={slideNext}
                    disabled={activeSlide >= filteredStories.length - 1}
                    className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-white/10 text-white text-lg font-bold transition hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Next parent story"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>

            {/* Carousel Container (Sliding on mobile with snap, 3 columns on desktop) */}
            <div
              ref={sliderRef}
              onScroll={handleSliderScroll}
              className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 pt-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:gap-5 md:overflow-visible"
            >
              {filteredStories.map((story) => (
                <div
                  key={story.id}
                  className="w-[84vw] max-w-[340px] shrink-0 snap-center md:w-auto md:max-w-none md:shrink md:snap-align-none"
                >
                  <ParentStoryCard story={story} />
                </div>
              ))}
            </div>

            {/* Mobile Carousel Pagination Dots */}
            <div className="mt-3.5 flex items-center justify-center gap-1.5 md:hidden">
              {filteredStories.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                    activeSlide === idx
                      ? "w-6 bg-amber-400"
                      : "w-2 bg-white/30 hover:bg-white/50"
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
