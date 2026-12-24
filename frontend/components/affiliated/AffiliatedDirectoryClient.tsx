'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h2m2 0h2m-6 4h2m2 0h2M10 21v-3h4v3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CompassIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface AffiliatedBoardTab {
  slug: string;
  name: string;
  count: number;
}

export interface AffiliatedItem {
  name: string;
  slug: string;
  count: number;
  top_cities?: string[];
  state?: string;
}

interface Props {
  boardSlug: string;
  boardLabel: string;
  scope: 'state' | 'city';
  totalSchools: number;
  boards: AffiliatedBoardTab[];
  items: AffiliatedItem[];
}

function initialsOf(name: string): string {
  const words = name.trim().split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2 && words[0]?.[0] && words[1]?.[0]) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function AffiliatedDirectoryClient({
  boardSlug,
  boardLabel,
  scope,
  totalSchools,
  boards,
  items,
}: Props) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'count' | 'alpha'>('count');

  const topItems = useMemo(
    () =>
      [...items]
        .sort((a, b) => (b.count || 0) - (a.count || 0) || a.name.localeCompare(b.name))
        .slice(0, 6),
    [items],
  );

  const maxCount = useMemo(
    () => Math.max(1, ...items.map((it) => Number(it.count || 0))),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? [...items]
      : items.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            (item.state || '').toLowerCase().includes(q) ||
            (item.top_cities || []).some((c) => c.toLowerCase().includes(q)),
        );

    list.sort((a, b) =>
      sortBy === 'alpha'
        ? a.name.localeCompare(b.name)
        : (b.count || 0) - (a.count || 0) || a.name.localeCompare(b.name),
    );
    return list;
  }, [items, query, sortBy]);

  const dedupedBoards = useMemo(() => {
    const merged = new Map<string, AffiliatedBoardTab>();
    for (const b of boards) {
      const rawSlug = (b.slug || '').toLowerCase();
      const normSlug = rawSlug === 'ib-board' ? 'ib' : rawSlug;
      const normName = normSlug === 'ib' ? 'IB' : b.name;
      const prev = merged.get(normSlug);
      if (prev) {
        prev.count += b.count || 0;
      } else {
        merged.set(normSlug, { slug: normSlug, name: normName, count: b.count || 0 });
      }
    }
    return Array.from(merged.values());
  }, [boards]);

  const cleanBoardSlug = boardSlug === 'ib-board' ? 'ib' : boardSlug;
  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const scopeNoun = scope === 'state' ? 'States & UTs' : 'Boarding Hubs';
  const totalCampuses =
    totalSchools > 0 ? totalSchools : items.reduce((acc, it) => acc + (it.count || 0), 0);

  const buildItemHref = (item: AffiliatedItem) => {
    const locSlug =
      item.slug ||
      item.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return `/${cleanBoardSlug}/${
      scope === 'state' ? 'boarding-school-available-in' : 'boarding-school-in'
    }-${locSlug}`;
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-[#0e1f4d]">
      {/* Architectural Deep-Navy Hero Header */}
      <section className="relative overflow-hidden bg-linear-to-br from-[#08173c] via-[#0f296b] to-[#1a43b8] text-white border-b border-[#f5c542]/25">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#f5c542]/12 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-x relative z-10 py-8 sm:py-10 lg:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-7">
            {/* Left Identity */}
            <div className="max-w-2xl">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-blue-200/80 mb-3">
                <Link href="/home" className="hover:text-[#f5c542] transition no-underline text-blue-200/80">
                  Home
                </Link>
                <span>/</span>
                <Link href="/boarding-schools" className="hover:text-[#f5c542] transition no-underline text-blue-200/80">
                  Boarding Schools
                </Link>
                <span>/</span>
                <span className="text-[#f5c542] font-semibold">
                  {scopeTitle} {boardLabel}
                </span>
              </nav>

              <p className="inline-flex items-center gap-2 rounded-full border border-[#f5c542]/30 bg-white/10 px-3 py-1 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#f5c542] backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f5c542]" />
                <span>Affiliated Directory · {boardLabel}</span>
              </p>

              <h1 className="mt-3 font-serif text-2xl sm:text-3xl lg:text-[2.6rem] font-bold tracking-tight text-white leading-[1.12]">
                {scopeTitle} {boardLabel} Boarding Schools
              </h1>

              <p className="mt-2.5 text-xs sm:text-sm text-blue-100/85 leading-relaxed">
                Explore verified {boardLabel} residential and day-cum-boarding campuses organised{' '}
                {scope === 'state'
                  ? 'across Indian states and major boarding destinations.'
                  : 'by city and top school education hubs across India.'}
              </p>
            </div>

            {/* Right Elevated Stats & Scope Switcher */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 backdrop-blur-md">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f5c542]/20 text-[#f5c542]">
                    <BuildingIcon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-blue-200/80">
                      {boardLabel} Campuses
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums leading-tight">
                      {totalCampuses}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 backdrop-blur-md">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-400/20 text-blue-200">
                    <CompassIcon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-blue-200/80">
                      {scopeNoun}
                    </div>
                    <div className="text-lg sm:text-xl font-extrabold text-[#f5c542] tabular-nums leading-tight">
                      {items.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="inline-flex self-start sm:self-auto lg:self-end rounded-xl bg-[#06112e]/90 p-1 border border-white/15 shadow-inner">
                <Link
                  href={`/affiliated/${boardSlug}/state`}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition no-underline ${
                    scope === 'state'
                      ? 'bg-[#f5c542] text-[#0b1f4d] shadow-sm'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  State Wise
                </Link>
                <Link
                  href={`/affiliated/${boardSlug}/city`}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition no-underline ${
                    scope === 'city'
                      ? 'bg-[#f5c542] text-[#0b1f4d] shadow-sm'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  City Wise
                </Link>
              </div>
            </div>
          </div>

          {/* Popular Destinations Quick Strip inside Hero Footer */}
          {topItems.length > 0 && (
            <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200/80 mr-1">
                Top {scope === 'state' ? 'States' : 'Cities'}:
              </span>
              {topItems.map((top) => (
                <Link
                  key={`top-${top.slug}-${top.name}`}
                  href={buildItemHref(top)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-[#f5c542] text-white hover:text-[#0b1f4d] border border-white/15 hover:border-[#f5c542] px-3 py-1 text-[11px] font-semibold transition no-underline"
                >
                  <span>{top.name}</span>
                  <span className="opacity-75 tabular-nums">({top.count})</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Two-Column Directory Workspace */}
      <div className="container-x py-7 sm:py-9 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
          {/* Left Sticky Filter & Board Sidebar */}
          <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-[0_6px_20px_-14px_rgba(14,31,77,0.2)]">
              <label htmlFor="affiliated-search" className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0e1f4d] mb-2">
                Quick Search
              </label>
              <div className="relative">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="affiliated-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={scope === 'state' ? 'Search state or hub...' : 'Search city or state...'}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 pl-9 pr-8 py-2.5 text-xs font-medium text-[#0e1f4d] placeholder-slate-400 outline-none focus:bg-white focus:border-[#1d4ed8] focus:ring-3 focus:ring-blue-500/10 transition"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-[#0e1f4d] cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-[0_6px_20px_-14px_rgba(14,31,77,0.2)]">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#0e1f4d] m-0">
                  Affiliation Boards
                </h2>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                  {dedupedBoards.length}
                </span>
              </div>

              {/* Mobile / Tablet horizontal selector */}
              <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {dedupedBoards.map((b) => {
                  const active = b.slug === boardSlug || (boardSlug === 'ib-board' && b.slug === 'ib');
                  return (
                    <Link
                      key={b.slug}
                      href={`/affiliated/${b.slug}/${scope}`}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition no-underline ${
                        active
                          ? 'bg-[#0e1f4d] border-[#0e1f4d] text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-[#0e1f4d] hover:border-[#1d4ed8]'
                      }`}
                    >
                      <span>{b.name}</span>
                      {b.count > 0 && (
                        <span className={`text-[10px] font-bold ${active ? 'text-[#f5c542]' : 'text-slate-500'}`}>
                          ({b.count})
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Desktop structured board menu */}
              <nav aria-label="Affiliation Boards" className="hidden lg:flex flex-col gap-1">
                {dedupedBoards.map((b) => {
                  const active = b.slug === boardSlug || (boardSlug === 'ib-board' && b.slug === 'ib');
                  return (
                    <Link
                      key={b.slug}
                      href={`/affiliated/${b.slug}/${scope}`}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition no-underline ${
                        active
                          ? 'bg-linear-to-r from-[#0b1f4d] to-[#1d4ed8] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-[#0e1f4d]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                            active ? 'bg-[#f5c542]' : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate">{b.name} Schools</span>
                      </span>
                      <span
                        className={`ml-2 rounded-md px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-[#f5c542] text-[#0b1f4d]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.count}
                      </span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2">
                <Link
                  href={`/explore-schools?type=${encodeURIComponent('Boarding School')}&board=${encodeURIComponent(boardLabel)}`}
                  className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-[#1d4ed8] hover:bg-[#163eb3] px-3 py-2.5 text-xs font-bold text-white transition no-underline shadow-xs"
                >
                  <span>Browse All {boardLabel}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/counselling"
                  className="flex items-center justify-center w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 px-3 py-2 text-[11px] font-bold text-[#0e1f4d] transition no-underline"
                >
                  Get Free Shortlisting Help
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Main Directory Grid */}
          <section aria-label="Affiliated schools directory" className="lg:col-span-9 space-y-4">
            {/* Results Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/90 px-4 py-3 shadow-[0_6px_20px_-14px_rgba(14,31,77,0.16)]">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0e1f4d]">
                <span>
                  Showing <span className="font-extrabold text-[#1d4ed8]">{filtered.length}</span>{' '}
                  {scope === 'state' ? 'states' : 'cities'} for{' '}
                  <span className="font-bold">{boardLabel}</span>
                </span>
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1d4ed8] hover:bg-blue-100 transition cursor-pointer"
                  >
                    Reset filter
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setSortBy('count')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    sortBy === 'count'
                      ? 'bg-[#0e1f4d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0e1f4d]'
                  }`}
                >
                  Most Schools
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('alpha')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    sortBy === 'alpha'
                      ? 'bg-[#0e1f4d] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0e1f4d]'
                  }`}
                >
                  A – Z
                </button>
              </div>
            </div>

            {/* Directory Grid */}
            {filtered.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center space-y-3 shadow-xs">
                <p className="text-sm font-bold text-[#0e1f4d] m-0">
                  No {scope}s match {query ? `“${query}”` : 'your selection'} for {boardLabel} boarding schools.
                </p>
                <div>
                  <Link
                    href="/boarding-schools"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0e1f4d] hover:bg-[#1d4ed8] text-white text-xs font-bold transition no-underline"
                  >
                    Browse All Boarding Schools
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map((item, idx) => {
                  const targetHref = buildItemHref(item);
                  const topHubs = scope === 'state' ? (item.top_cities || []).slice(0, 3) : [];
                  const isTopHub = sortBy === 'count' && !query && idx < 3 && (item.count || 0) > 1;
                  const sharePct = Math.max(
                    10,
                    Math.min(100, Math.round(((item.count || 0) / maxCount) * 100)),
                  );

                  return (
                    <Link
                      key={`${item.slug}-${item.name}`}
                      href={targetHref}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-4.5 shadow-[0_6px_22px_-14px_rgba(14,31,77,0.18)] transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-[0_18px_36px_-14px_rgba(29,78,216,0.24)] no-underline"
                    >
                      {/* Top Accent Micro-Rule */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 top-0 h-[3px] ${
                          isTopHub
                            ? 'bg-linear-to-r from-[#f5c542] via-amber-400 to-[#1d4ed8]'
                            : 'bg-linear-to-r from-[#0e1f4d] to-[#1d4ed8] opacity-75 group-hover:opacity-100'
                        }`}
                      />

                      <div>
                        {/* Header Row: Monogram Emblem + Title + Count Pill */}
                        <div className="flex items-start justify-between gap-2.5 pt-0.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-extrabold tracking-wide transition-colors ${
                                isTopHub
                                  ? 'bg-[#fff7db] text-[#92400e] border border-amber-300'
                                  : 'bg-[#eef4ff] text-[#1d4ed8] border border-blue-200/70 group-hover:bg-[#0e1f4d] group-hover:text-white'
                              }`}
                            >
                              {initialsOf(item.name)}
                            </span>
                            <div className="min-w-0">
                              <h2 className="font-serif text-[16px] sm:text-[17px] font-bold text-[#0e1f4d] group-hover:text-[#1d4ed8] transition-colors leading-snug truncate m-0">
                                {item.name}
                              </h2>
                              {scope === 'city' ? (
                                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 m-0 truncate">
                                  <PinIcon className="w-3 h-3 text-[#1d4ed8] shrink-0" />
                                  <span className="truncate">{item.state || 'India'}</span>
                                </p>
                              ) : (
                                <p className="mt-0.5 text-[11px] font-medium text-slate-400 m-0">
                                  {boardLabel} State Directory
                                </p>
                              )}
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${
                              isTopHub
                                ? 'bg-[#f5c542] text-[#0b1f4d]'
                                : 'bg-blue-50 text-[#1d4ed8] border border-blue-200/60'
                            }`}
                          >
                            {item.count > 0 ? `${item.count} ${item.count === 1 ? 'School' : 'Schools'}` : boardLabel}
                          </span>
                        </div>

                        {/* Hubs / Sub-tags */}
                        {scope === 'state' && (
                          <div className="mt-3 flex flex-wrap gap-1.5 min-h-[24px]">
                            {topHubs.length > 0 ? (
                              topHubs.map((hub) => (
                                <span
                                  key={hub}
                                  className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-600"
                                >
                                  {hub}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-slate-400">Multiple Boarding Hubs</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Density Share Indicator & Clean Action Footer */}
                      <div className="mt-4 space-y-2.5">
                        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isTopHub ? 'bg-[#f5c542]' : 'bg-[#1d4ed8]/65 group-hover:bg-[#1d4ed8]'
                            }`}
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11.5px] font-bold text-[#0e1f4d] group-hover:text-[#1d4ed8]">
                          <span>Explore {boardLabel} Schools</span>
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-100 text-[#0e1f4d] transition-all duration-200 group-hover:bg-[#1d4ed8] group-hover:text-white group-hover:translate-x-0.5">
                            <ArrowRightIcon className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
