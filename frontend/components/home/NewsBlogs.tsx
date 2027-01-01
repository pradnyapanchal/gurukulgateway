"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fixMediaUrl } from "@/lib/api";
import SectionHeading, { useHomeSection } from "./SectionHeading";
import type { Article, SchoolType } from "./types";
import { getStoredNews } from "@/lib/media-content-store";
import { formatIstDateShort, type BlogPost } from "@/lib/blog-types";
import { getGgApiOrigin } from "@/lib/listing-guide-defaults";

type HomeBlogItem = Article & {
  showDate?: boolean | undefined;
  showReadingTime?: boolean | undefined;
};

function BlogCard({ article, isClone = false }: Readonly<{ article: HomeBlogItem; isClone?: boolean }>) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeImage = fixMediaUrl(article.image);
  const icon =
    article.icon ||
    (article.tag?.toLowerCase().includes("admission") ? "✍️"
    : article.tag?.toLowerCase().includes("fee") ? "💳"
    : article.tag?.toLowerCase().includes("guide") || article.tag?.toLowerCase().includes("board") ? "📚"
    : article.tag?.toLowerCase().includes("child") || article.tag?.toLowerCase().includes("play") ? "🎒"
    : "📖");

  const badgeTitle = article.badgeTitle || article.tag || "Blog";
  const blogHref = article.href?.replace("/news", "/blogs") || "/blogs";

  return (
    <article className="group relative flex w-[min(88vw,350px)] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-[#0e1f4d] shadow-[0_4px_20px_rgba(14,31,77,.06)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/80 hover:shadow-[0_12px_32px_rgba(14,31,77,.12)]">
      {/* Banner / Cover Image */}
      <Link href={blogHref} tabIndex={isClone ? -1 : undefined} className="relative block h-36 w-full overflow-hidden bg-[#0e1f4d] shrink-0">
        {safeImage && !imgFailed ? (
          <img
            src={safeImage}
            alt={article.title}
            width={350}
            height={144}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0e1f4d] to-[#1d4ed8] px-4 text-center text-xs font-bold text-white">
            {badgeTitle}
          </div>
        )}
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[0.68rem] font-bold text-[#0e1f4d] shadow-xs">
          <span>{icon}</span>
          <span>{badgeTitle}</span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {(article.showDate !== false || article.showReadingTime !== false) && (article.date || article.readTime) && (
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
              {article.showDate !== false && article.date && <span>{article.date}</span>}
              {article.showReadingTime !== false && article.readTime && (
                <span>· {article.readTime}</span>
              )}
            </div>
          )}

          <h3 className="text-[0.94rem] font-bold leading-snug tracking-tight text-[#0e1f4d] line-clamp-2">
            <Link href={blogHref} tabIndex={isClone ? -1 : undefined} className="hover:text-[#1d4ed8]">
              {article.title}
            </Link>
          </h3>
          <p className="mt-1.5 text-[0.8rem] leading-relaxed text-slate-600 line-clamp-2">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
          <Link
            href={blogHref}
            tabIndex={isClone ? -1 : undefined}
            className="inline-flex items-center gap-1.5 text-[0.78rem] font-bold text-[#1e40af] transition-colors group-hover:text-amber-700"
          >
            <span>Read blog article</span>
            <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

const TYPE_TABS: (SchoolType | "All")[] = [
  "All",
  "Boarding School",
  "Day School",
  "Play School",
];

export default function NewsBlogs() {
  const blogsSec = useHomeSection("blogs");
  const [blogs, setBlogs] = useState<HomeBlogItem[]>(() => getStoredNews());
  const [selectedType, setSelectedType] = useState<SchoolType | "All">("All");
  const [marqueeHovered, setMarqueeHovered] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const marqueeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!marqueePaused) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (marqueeRef.current && !marqueeRef.current.contains(e.target as Node)) {
        setMarqueePaused(false);
      }
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [marqueePaused]);

  const syncBlogs = (bust = false) => {
    const url = `${getGgApiOrigin()}/api/blogs?limit=12${bust ? `&_t=${Date.now()}` : ""}`;
    fetch(url, bust ? { cache: "no-store" } : undefined)
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.data)) {
          const mapped: HomeBlogItem[] = (body.data as BlogPost[]).map((p) => ({
            id: p.id,
            tag: p.categoryName || "Blog",
            badgeTitle: p.categoryName || "Blog",
            tone: "blue",
            title: p.title,
            excerpt: p.excerpt,
            href: `/blogs/${encodeURIComponent(p.slug)}`,
            image: p.coverImage?.url || undefined,
            fallbackColor: "#0e1f4d",
            date: p.displayDate || p.publishedAt || p.goLiveAt ? formatIstDateShort(p.displayDate || p.publishedAt || p.goLiveAt) : undefined,
            readTime: p.readingMinutes ? `${p.readingMinutes} min read` : undefined,
            showDate: p.showDate,
            showReadingTime: p.showReadingTime,
          }));
          setBlogs(mapped);
        } else {
          setBlogs(getStoredNews());
        }
      })
      .catch(() => setBlogs(getStoredNews()));
  };

  useEffect(() => {
    syncBlogs(false);
    const onUpdated = () => syncBlogs(true);
    window.addEventListener("gg-media-updated", onUpdated);
    return () => window.removeEventListener("gg-media-updated", onUpdated);
  }, []);

  const availableTypeTabs = useMemo(
    () =>
      TYPE_TABS.filter((t) =>
        t === "All"
          ? blogs.length > 0
          : blogs.some((a) => a.schoolType === t),
      ),
    [blogs],
  );

  const articles = useMemo(() => {
    const list = blogs.length > 0 ? blogs : getStoredNews();
    if (selectedType === "All") return list;
    return list.filter(
      (a) => !a.schoolType || a.schoolType === selectedType,
    );
  }, [blogs, selectedType]);

  return (
    <section id="blogs" className="scroll-mt-20 bg-[#10275c] py-14 text-white md:py-20 border-t border-white/10">
      <div className="container-x">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <SectionHeading
              sectionKey="blogs"
              eyebrow="Blogs"
              title="Latest educational blogs & parenting guides"
              eyebrowClass="text-[#93c5fd]"
              titleClass="text-white"
            />
            <p className="mt-2 text-lead text-blue-100">
              {blogsSec?.subtitle?.trim() || "Insightful admissions guidance, fee breakdowns, and curriculum comparisons."}
            </p>
          </div>
        </div>

        {/* Category Filters */}
        {availableTypeTabs.length > 1 && (
          <div className="mt-3 sm:mt-5 flex items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] py-1">
            <span className="shrink-0 text-[0.72rem] sm:text-[0.78rem] font-semibold text-white/80 mr-1">
              Category:
            </span>
            {availableTypeTabs.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`shrink-0 rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[0.72rem] sm:text-[0.76rem] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  selectedType === t ?
                    "bg-[#f5c542] text-[#0e1a3d] shadow-sm font-bold"
                  : "bg-white/10 border border-white/20 text-white/85 hover:bg-white/20 hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Sliding Animation Without Ending (Seamless Continuous Marquee) */}
        <div
          ref={marqueeRef}
          onMouseEnter={() => setMarqueeHovered(true)}
          onMouseLeave={() => setMarqueeHovered(false)}
          onTouchStart={() => setMarqueePaused(true)}
          onClick={() => setMarqueePaused(true)}
          className={`gg-marquee mt-8 overflow-hidden mask-[linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] motion-reduce:overflow-x-auto ${marqueeHovered || marqueePaused ? "is-paused" : ""}`}
        >
          <div
            className={`gg-marquee-track flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none ${marqueeHovered || marqueePaused ? "is-paused" : ""}`}
            style={{ animationPlayState: marqueeHovered || marqueePaused ? "paused" : "running" }}
          >
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 gap-5 pr-5 py-2"
                aria-hidden={copy === 1}
              >
                {articles.map((a) => (
                  <BlogCard key={`${a.id}-${copy}`} article={a} isClone={copy === 1} />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-7 flex justify-center">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-white/20 hover:border-white/40"
          >
            <span>Explore all blogs & articles</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
