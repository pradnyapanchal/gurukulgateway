"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import SectionHeading, { getCachedSectionMap } from "./SectionHeading";
import type { Article, SchoolType } from "./types";
import { getStoredNews } from "@/lib/media-content-store";

function BlogCard({ article }: Readonly<{ article: Article }>) {
  const icon =
    article.icon ||
    (article.tag?.toLowerCase().includes("admission") ? "✍️"
    : article.tag?.toLowerCase().includes("fee") ? "💳"
    : article.tag?.toLowerCase().includes("guide") || article.tag?.toLowerCase().includes("board") ? "📚"
    : article.tag?.toLowerCase().includes("child") || article.tag?.toLowerCase().includes("play") ? "🎒"
    : "📖");

  const badgeTitle = article.badgeTitle || article.tag || "Guides";
  const blogHref = article.href?.replace("/news", "/blogs") || "/blogs";

  return (
    <article className="group relative flex h-[230px] w-[min(88vw,350px)] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 text-[#0e1f4d] shadow-[0_4px_20px_rgba(14,31,77,.06)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/80 hover:shadow-[0_12px_32px_rgba(14,31,77,.12)]">
      {/* Top accent gradient line */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-amber-400 via-orange-400 to-blue-600 transition-opacity group-hover:h-[4px]"
      />

      <div>
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs text-amber-300 shadow-xs">
              {icon}
            </span>
            <span className="text-[0.82rem] font-bold text-[#0e1f4d] tracking-tight">
              {badgeTitle}
            </span>
          </div>
          <span className="rounded-full border border-amber-200/70 bg-amber-50/80 px-2.5 py-0.5 text-[0.68rem] font-bold text-amber-900">
            {article.schoolType || "Blog"}
          </span>
        </div>

        <div className="relative mt-3">
          <h3 className="text-[0.92rem] font-bold leading-snug tracking-tight text-[#0e1f4d] line-clamp-2">
            {article.title}
          </h3>
          <p className="mt-2 text-[0.82rem] leading-relaxed text-slate-600 line-clamp-2 font-medium">
            {article.excerpt}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
        <Link
          href={blogHref}
          className="inline-flex items-center gap-1.5 text-[0.78rem] font-bold text-[#1e40af] transition-colors group-hover:text-amber-600"
        >
          <span>Read blog article</span>
          <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
        </Link>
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
  const [blogs, setBlogs] = useState<Article[]>(() => getStoredNews());
  const [selectedType, setSelectedType] = useState<SchoolType | "All">("All");
  const [blogSub, setBlogSub] = useState<string>("");

  const syncBlogs = () => setBlogs(getStoredNews());

  useEffect(() => {
    syncBlogs();
    void getCachedSectionMap().then((m) => {
      if (m?.blogs?.subtitle?.trim()) setBlogSub(m.blogs.subtitle);
    });
    window.addEventListener("gg-media-updated", syncBlogs);
    return () => window.removeEventListener("gg-media-updated", syncBlogs);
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
              eyebrowClass="text-[#4d84ff]"
              titleClass="text-white"
            />
            <p className="mt-2 text-lead text-blue-200">
              {blogSub || "Insightful admissions guidance, fee breakdowns, and curriculum comparisons."}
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
        <div className="mt-8 overflow-hidden mask-[linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] motion-reduce:overflow-x-auto">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 gap-5 pr-5 py-2"
                aria-hidden={copy === 1}
              >
                {articles.map((a) => (
                  <BlogCard key={`${a.id}-${copy}`} article={a} />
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
