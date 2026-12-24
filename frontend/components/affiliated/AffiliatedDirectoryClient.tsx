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
  boards,
  items,
}: Props) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.state || '').toLowerCase().includes(q) ||
        (item.top_cities || []).some((c) => c.toLowerCase().includes(q)),
    );
  }, [items, query]);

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

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#eef4ff] via-[#f8fbff] to-[#e7effe] text-[#0e1f4d]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute -top-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-[#1d4ed8]/10 border border-[#93c5fd]/35" />
        <div className="absolute top-32 right-8 w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-[#f5c542]/12 border border-[#f5c542]/30" />
        <div className="absolute bottom-16 -right-16 w-72 h-72 rounded-full bg-[#2563eb]/10 border border-[#bfdbfe]/35" />
      </div>

      <div className="relative z-10 w-full px-3 sm:px-6 lg:px-10 pt-5 pb-14">
        <div className="flex flex-col items-center text-center space-y-2 max-w-3xl mx-auto mb-6">
          <div className="w-full flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 pb-1">
            <div className="flex flex-col items-start text-left gap-1">
              <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
                <Link href="/home" className="hover:text-[#1d4ed8] transition no-underline text-slate-500">
                  Home
                </Link>
                <span>/</span>
                <Link href="/boarding-schools" className="hover:text-[#1d4ed8] transition no-underline text-slate-500">
                  Boarding Schools
                </Link>
                <span>/</span>
                <span className="text-[#1d4ed8] font-semibold">
                  {scopeTitle} {boardLabel} Boarding Schools
                </span>
              </nav>

              <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1d4ed8]">
                BOARDING SCHOOLS GEOGRAPHY &bull; {boardLabel.toUpperCase()}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <Link
                href={`/affiliated/${boardSlug}/state`}
                className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all no-underline ${
                  scope === 'state'
                    ? 'bg-[#0e1f4d] border-[#0e1f4d] text-white shadow-sm'
                    : 'bg-white/90 border-blue-200 text-[#0e1f4d] hover:border-[#1d4ed8]'
                }`}
              >
                State Wise
              </Link>
              <Link
                href={`/affiliated/${boardSlug}/city`}
                className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all no-underline ${
                  scope === 'city'
                    ? 'bg-[#0e1f4d] border-[#0e1f4d] text-white shadow-sm'
                    : 'bg-white/90 border-blue-200 text-[#0e1f4d] hover:border-[#1d4ed8]'
                }`}
              >
                City Wise
              </Link>
            </div>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl lg:text-[40px] font-bold tracking-tight text-[#0e1f4d] leading-[1.12] m-0">
            {scopeTitle} {boardLabel} Boarding Schools
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 m-0 leading-relaxed max-w-2xl">
            Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India{' '}
            {scope === 'state' ? 'by state' : 'by city'}.
          </p>
        </div>

        {/* Scrollable Board Filter Pills + Search */}
        <div className="w-full flex flex-col lg:flex-row lg:items-center justify-center gap-2.5 mb-6">
          <div
            className="flex items-center gap-2 overflow-x-auto whitespace-nowrap py-1 px-1 max-w-full lg:max-w-[calc(100%-280px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Affiliated Boards"
          >
            {dedupedBoards.map((b) => {
              const active = b.slug === boardSlug || (boardSlug === 'ib-board' && b.slug === 'ib');
              return (
                <Link
                  key={b.slug}
                  href={`/affiliated/${b.slug}/${scope}`}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 no-underline ${
                    active
                      ? 'bg-[#0e1f4d] border-[#0e1f4d] text-white shadow-sm'
                      : 'bg-white/95 border-blue-200 text-[#0e1f4d] hover:border-[#1d4ed8] hover:bg-blue-50'
                  }`}
                >
                  {b.name} Schools
                </Link>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72 lg:w-64 mx-auto lg:mx-0 shrink-0">
            <SearchIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${scope} or hub...`}
              className="w-full rounded-full bg-white/95 border border-blue-200 pl-10 pr-4 py-2 text-xs font-medium text-[#0e1f4d] placeholder-slate-400 outline-none focus:border-[#1d4ed8] shadow-xs transition"
            />
          </div>
        </div>

        {/* Staggered 5-4 Desktop / Responsive Mobile Cards */}
        {filtered.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-2xl bg-white/95 border border-blue-200 p-8 sm:p-10 text-center space-y-3 shadow-xs">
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
          <div className="w-full space-y-2.5 sm:space-y-3.5">
            {(() => {
              const rows: AffiliatedItem[][] = [];
              let cursor = 0;
              let takeFive = true;
              while (cursor < filtered.length) {
                const size = takeFive ? 5 : 4;
                rows.push(filtered.slice(cursor, cursor + size));
                cursor += size;
                takeFive = !takeFive;
              }
              let globalIdx = 0;
              const accents = [
                { border: '#1d4ed8', soft: 'rgba(29,78,216,0.16)', pillBg: '#eff6ff', pillText: '#1d4ed8', topArc: false },
                { border: '#f59e0b', soft: 'rgba(245,158,11,0.16)', pillBg: '#fffbeb', pillText: '#b45309', topArc: true },
                { border: '#0e1f4d', soft: 'rgba(14,31,77,0.16)', pillBg: '#eef2ff', pillText: '#0e1f4d', topArc: true },
                { border: '#2563eb', soft: 'rgba(37,99,235,0.16)', pillBg: '#eff6ff', pillText: '#1e40af', topArc: false },
              ];

              return rows.map((rowItems, rowIdx) => (
                <div
                  key={`row-${rowIdx}`}
                  className="w-full flex flex-wrap justify-center gap-2 sm:gap-3"
                >
                  {rowItems.map((item) => {
                    const idx = globalIdx++;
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
                    const subtitle =
                      scope === 'state'
                        ? item.top_cities && item.top_cities.length > 0
                          ? item.top_cities.join(', ')
                          : 'Multiple Boarding Hubs'
                        : item.state || 'India';
                    const acc = accents[idx % accents.length] ?? accents[0]!;

                    return (
                      <Link
                        key={`${item.slug}-${item.name}`}
                        href={targetHref}
                        className="group relative block w-[calc(50%-4px)] sm:w-[210px] lg:w-[228px] p-[3px] sm:p-1 rounded-[16px] sm:rounded-[18px] border border-[#0e1f4d]/20 bg-white/50 transition-all duration-300 no-underline hover:-translate-y-0.5"
                        style={{ boxShadow: `0 10px 24px -14px ${acc.soft}` }}
                      >
                        {acc.topArc ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-[2px] -left-[2px] w-7 h-7 sm:w-9 sm:h-9 rounded-tl-[16px] sm:rounded-tl-[18px] border-t-[3px] border-l-[3px] transition-all duration-300 group-hover:w-11 group-hover:h-11"
                            style={{ borderColor: acc.border }}
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-[2px] -left-[2px] w-7 h-7 sm:w-9 sm:h-9 rounded-bl-[16px] sm:rounded-bl-[18px] border-b-[3px] border-l-[3px] transition-all duration-300 group-hover:w-11 group-hover:h-11"
                            style={{ borderColor: acc.border }}
                          />
                        )}
                        {acc.topArc ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-[2px] -right-[2px] w-6 h-6 sm:w-8 sm:h-8 rounded-br-[16px] sm:rounded-br-[18px] border-b-[3px] border-r-[3px] opacity-75 transition-all duration-300 group-hover:w-10 group-hover:h-10"
                            style={{ borderColor: acc.border }}
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-[2px] -right-[2px] w-6 h-6 sm:w-8 sm:h-8 rounded-tr-[16px] sm:rounded-tr-[18px] border-t-[3px] border-r-[3px] opacity-75 transition-all duration-300 group-hover:w-10 group-hover:h-10"
                            style={{ borderColor: acc.border }}
                          />
                        )}

                        <div className="relative z-10 rounded-[13px] sm:rounded-[14px] bg-white border border-slate-200 px-2.5 py-2 sm:px-3 sm:py-2.5 flex flex-col justify-between gap-1.5 shadow-xs h-full">
                          <div className="flex items-center justify-between gap-1.5">
                            <h2 className="font-serif text-[13px] sm:text-[15px] font-semibold text-[#0e1f4d] group-hover:text-[#1d4ed8] transition-colors m-0 leading-tight truncate">
                              {item.name}
                            </h2>
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-300"
                              style={{ backgroundColor: acc.pillBg, color: acc.pillText }}
                            >
                              <ArrowRightIcon className="w-3 h-3 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </span>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-1.5">
                            <span
                              className="inline-block w-fit px-1.5 sm:px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10.5px] font-extrabold truncate max-w-full"
                              style={{ backgroundColor: acc.pillBg, color: acc.pillText }}
                            >
                              {item.count > 0 ? `${item.count} ${boardLabel}` : `${boardLabel}`}
                            </span>
                            <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-500 m-0 truncate sm:max-w-[52%]" title={subtitle}>
                              {subtitle}
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ));
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
