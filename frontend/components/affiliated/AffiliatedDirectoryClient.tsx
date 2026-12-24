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

  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const scopeNoun = scope === 'state' ? 'States & UTs' : 'Boarding Hubs & Cities';

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#0e1f4d]">
      {/* GurukulGateway Signature Deep-Navy Left-Aligned Editorial Header */}
      <section className="relative overflow-hidden bg-linear-to-br from-[#0b1f4d] via-[#102b6e] to-[#1a43b8] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#f5c542]/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-96 rounded-full bg-blue-400/10 blur-2xl" aria-hidden="true" />

        <div className="container-x relative z-10 py-8 sm:py-10 lg:py-12">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-3xl">
              <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-blue-200/80 mb-3">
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

              <p className="flex items-center gap-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#f5c542]">
                <span className="h-[2px] w-7 bg-linear-to-r from-[#f5c542] to-amber-300 shrink-0" />
                <span>Affiliated Directory · {boardLabel}</span>
              </p>

              <h1 className="mt-2.5 font-serif text-2xl sm:text-3xl lg:text-[2.5rem] font-bold tracking-tight text-white leading-[1.15]">
                {scopeTitle} {boardLabel} Boarding Schools
              </h1>

              <p className="mt-2.5 text-xs sm:text-sm text-blue-100/85 max-w-2xl leading-relaxed">
                Browse verified {boardLabel} residential and day-cum-boarding campuses organised{' '}
                {scope === 'state' ? 'across Indian states and key boarding hubs' : 'by city and major educational regions'}.
              </p>
            </div>

            {/* Right-aligned Metrics + Scope Switch */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
              <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto">
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 backdrop-blur-xs">
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-blue-200/80">
                    {boardLabel} Campuses
                  </div>
                  <div className="mt-0.5 text-lg sm:text-xl font-extrabold text-[#f5c542] tabular-nums">
                    {totalSchools > 0 ? totalSchools : items.reduce((acc, it) => acc + (it.count || 0), 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 backdrop-blur-xs">
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-blue-200/80">
                    {scopeNoun}
                  </div>
                  <div className="mt-0.5 text-lg sm:text-xl font-extrabold text-white tabular-nums">
                    {items.length}
                  </div>
                </div>
              </div>

              <div className="inline-flex rounded-xl bg-[#09183e]/80 p-1 border border-white/15">
                <Link
                  href={`/affiliated/${boardSlug}/state`}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition no-underline ${
                    scope === 'state'
                      ? 'bg-[#f5c542] text-[#0b1f4d] shadow-xs'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  State Wise
                </Link>
                <Link
                  href={`/affiliated/${boardSlug}/city`}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition no-underline ${
                    scope === 'city'
                      ? 'bg-[#f5c542] text-[#0b1f4d] shadow-xs'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  City Wise
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Directory Workspace */}
      <div className="container-x py-7 sm:py-9 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Sidebar: Search + Vertical Board Switcher */}
          <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
            {/* Search Card */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs">
              <label htmlFor="affiliated-search" className="block text-[11px] font-bold uppercase tracking-wider text-[#0e1f4d] mb-2">
                Filter {scope === 'state' ? 'States & Hubs' : 'Cities & States'}
              </label>
              <div className="relative">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="affiliated-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={scope === 'state' ? 'e.g. Karnataka, Dehradun...' : 'e.g. Dehradun, Ooty...'}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 pl-9 pr-8 py-2 text-xs font-medium text-[#0e1f4d] placeholder-slate-400 outline-none focus:bg-white focus:border-[#1d4ed8] transition"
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

            {/* Affiliation Board Navigation */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0e1f4d] m-0">
                  Switch Board
                </h2>
                <span className="text-[11px] font-semibold text-slate-400">
                  {dedupedBoards.length} Boards
                </span>
              </div>

              {/* Mobile / Tablet horizontal scroll pills */}
              <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {dedupedBoards.map((b) => {
                  const active = b.slug === boardSlug || (boardSlug === 'ib-board' && b.slug === 'ib');
                  return (
                    <Link
                      key={b.slug}
                      href={`/affiliated/${b.slug}/${scope}`}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition no-underline ${
                        active
                          ? 'bg-[#0e1f4d] border-[#0e1f4d] text-white'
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

              {/* Desktop structured vertical board menu */}
              <nav aria-label="Affiliation Boards" className="hidden lg:flex flex-col gap-1">
                {dedupedBoards.map((b) => {
                  const active = b.slug === boardSlug || (boardSlug === 'ib-board' && b.slug === 'ib');
                  return (
                    <Link
                      key={b.slug}
                      href={`/affiliated/${b.slug}/${scope}`}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition no-underline ${
                        active
                          ? 'bg-[#0e1f4d] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-[#0e1f4d]'
                      }`}
                    >
                      <span className="truncate">{b.name} Schools</span>
                      <span
                        className={`ml-2 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-[#f5c542] text-[#0b1f4d]'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {b.count}
                      </span>
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <Link
                  href={`/explore-schools?type=${encodeURIComponent('Boarding School')}&board=${encodeURIComponent(boardLabel)}`}
                  className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-[#1d4ed8] hover:bg-[#163eb3] px-3 py-2.5 text-xs font-bold text-white transition no-underline shadow-xs"
                >
                  <span>Explore All {boardLabel}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Main Panel: Architectural Left-Aligned Location Directory Grid */}
          <section aria-label="Affiliated schools directory" className="lg:col-span-9 space-y-4">
            {/* Results Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/90 px-4 py-3 shadow-xs">
              <div className="text-xs sm:text-sm font-semibold text-[#0e1f4d]">
                Showing <span className="font-extrabold text-[#1d4ed8]">{filtered.length}</span>{' '}
                {scope === 'state' ? 'states' : 'cities'} for{' '}
                <span className="font-bold">{boardLabel}</span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSortBy('count')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    sortBy === 'count'
                      ? 'bg-white text-[#0e1f4d] shadow-2xs'
                      : 'text-slate-500 hover:text-[#0e1f4d]'
                  }`}
                >
                  Most Schools
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('alpha')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    sortBy === 'alpha'
                      ? 'bg-white text-[#0e1f4d] shadow-2xs'
                      : 'text-slate-500 hover:text-[#0e1f4d]'
                  }`}
                >
                  A – Z
                </button>
              </div>
            </div>

            {/* Cards Grid */}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
                {filtered.map((item, idx) => {
                  const cleanBoardSlug = boardSlug === 'ib-board' ? 'ib' : boardSlug;
                  const locSlug =
                    item.slug ||
                    item.name
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-+|-+$/g, '');
                  const targetHref = `/${cleanBoardSlug}/${
                    scope === 'state' ? 'boarding-school-available-in' : 'boarding-school-in'
                  }-${locSlug}`;

                  const topHubs =
                    scope === 'state'
                      ? (item.top_cities || []).slice(0, 3)
                      : [];
                  const accentStripe =
                    idx % 3 === 0
                      ? 'border-l-[#1d4ed8]'
                      : idx % 3 === 1
                        ? 'border-l-[#f5c542]'
                        : 'border-l-[#0e1f4d]';

                  return (
                    <Link
                      key={`${item.slug}-${item.name}`}
                      href={targetHref}
                      className={`group flex flex-col justify-between rounded-2xl bg-white border border-slate-200/90 border-l-4 ${accentStripe} p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md no-underline`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              #{String(idx + 1).padStart(2, '0')} · {scope === 'state' ? 'State' : 'City'}
                            </span>
                            <h2 className="mt-0.5 font-serif text-base sm:text-[17px] font-bold text-[#0e1f4d] group-hover:text-[#1d4ed8] transition-colors leading-snug truncate m-0">
                              {item.name}
                            </h2>
                          </div>

                          <span className="shrink-0 rounded-lg bg-[#eef4ff] border border-blue-100 px-2.5 py-1 text-[11px] font-extrabold text-[#1d4ed8] tabular-nums">
                            {item.count > 0 ? `${item.count} ${item.count === 1 ? 'School' : 'Schools'}` : boardLabel}
                          </span>
                        </div>

                        {scope === 'state' ? (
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
                        ) : (
                          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <PinIcon className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
                            <span className="truncate">{item.state || 'India'}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-[#0e1f4d] group-hover:text-[#1d4ed8]">
                        <span>View {boardLabel} Campuses</span>
                        <ArrowRightIcon className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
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
