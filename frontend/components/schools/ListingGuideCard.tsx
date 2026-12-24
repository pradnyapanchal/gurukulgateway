'use client';

import { useState } from 'react';
import type { GGGuideSection } from '@/lib/listing-guide-defaults';

interface ListingGuideCardProps {
  id?: string;
  badgeText: string;
  sections: GGGuideSection[];
  alignment?: 'left' | 'center' | 'justify';
  spacing?: 'compact' | 'normal' | 'relaxed';
  pointerStyle?: 'disc' | 'check' | 'none';
  cardTheme?: 'light' | 'navy';
  footerRightText?: string;
  helplinePhone?: string;
  defaultExpanded?: boolean;
}

export default function ListingGuideCard({
  id,
  badgeText,
  sections,
  alignment = 'left',
  spacing = 'normal',
  pointerStyle = 'disc',
  cardTheme = 'light',
  footerRightText = 'GurukulGateway.com · 2026-27 Admissions Guide',
  helplinePhone = '',
  defaultExpanded = false,
}: ListingGuideCardProps) {
  const [selectedIdx, setSelectedIdx] = useState<string>('all');
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);

  if (!sections || sections.length === 0) return null;

  const alignCls =
    alignment === 'center'
      ? 'text-center'
      : alignment === 'justify'
        ? 'text-justify'
        : 'text-left';

  const spaceCls =
    spacing === 'compact'
      ? 'space-y-2'
      : spacing === 'relaxed'
        ? 'space-y-5'
        : 'space-y-3.5';

  const isNavy = cardTheme === 'navy';
  const surfaceCls = isNavy
    ? 'bg-[#0b1f4d] border-[#1e3a8a] text-white'
    : 'bg-white border-[#dbeafe] text-[#0e1f4d]';

  const visibleSections = sections.filter(
    (_, idx) => selectedIdx === 'all' || String(idx) === selectedIdx
  );

  return (
    <div
      id={id}
      className={`w-full rounded-2xl border shadow-[0_12px_32px_-16px_rgba(11,30,77,0.18)] overflow-hidden ${surfaceCls}`}
    >
      {/* Header Bar — wraps cleanly on mobile, zero text clipping */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2.5 border-b ${
          isNavy
            ? 'bg-[#0f2964] border-[#1e3a8a]'
            : 'bg-gradient-to-r from-[#eff6ff] via-[#f8fbff] to-[#ecfeff] border-[#dbeafe]'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full border text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider max-w-full break-words ${
            isNavy
              ? 'bg-[#1d4ed8]/30 border-[#60a5fa]/40 text-blue-100'
              : 'bg-[#dbeafe]/80 border-[#93c5fd] text-[#1d4ed8]'
          }`}
        >
          {badgeText}
        </span>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto flex-wrap">
          {helplinePhone && (
            <a
              href={`tel:${helplinePhone.replace(/[^\d+]/g, '')}`}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[10.5px] font-bold shadow-xs transition whitespace-nowrap"
            >
              <span>📞</span>
              <span>{helplinePhone}</span>
            </a>
          )}
          {sections.length > 1 && (
            <select
              aria-label="Select guide section"
              value={selectedIdx}
              onChange={(e) => {
                setSelectedIdx(e.target.value);
                if (e.target.value !== 'all') setExpanded(true);
              }}
              className="max-w-[138px] sm:max-w-[195px] truncate px-2.5 py-1 rounded-full bg-white border border-[#93c5fd] text-[10.5px] font-bold text-[#1d4ed8] outline-none cursor-pointer"
            >
              <option value="all">All Sections</option>
              {sections.map((sec, idx) => (
                <option key={idx} value={String(idx)}>
                  {sec.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-white border border-[#cbd5e1] text-[11px] font-bold text-[#0b2249] hover:border-[#1d4ed8] hover:text-[#1d4ed8] transition cursor-pointer"
          >
            {expanded ? 'Show Less ⌃' : 'Read More ⌄'}
          </button>
        </div>
      </div>

      {/* Collapsible Body */}
      <div
        className={`px-3.5 sm:px-7 py-4 min-w-0 overflow-hidden break-words ${
          isNavy ? 'bg-[#0b1f4d]' : 'bg-white'
        } ${alignCls}`}
      >
        <div
          className={`relative transition-all ${
            !expanded ? 'max-h-[144px] overflow-hidden' : ''
          }`}
        >
          <div
            className={`${spaceCls} text-xs sm:text-sm leading-relaxed ${
              isNavy ? 'text-blue-100' : 'text-[#2c4466]'
            }`}
          >
            {visibleSections.map((sec, sIdx) => (
              <div
                key={`${sec.title}-${sIdx}`}
                className={`space-y-1.5 pt-2.5 first:pt-0 first:border-t-0 border-t ${
                  isNavy ? 'border-blue-800/60' : 'border-[#dbe7f7]/80'
                }`}
              >
                {sIdx === 0 ? (
                  <h2
                    className={`text-base sm:text-xl font-bold m-0 ${
                      isNavy ? 'text-white' : 'text-[#0b2249]'
                    }`}
                  >
                    {sec.title}
                  </h2>
                ) : (
                  <h3
                    className={`text-sm sm:text-base font-bold m-0 ${
                      isNavy ? 'text-white' : 'text-[#0b2249]'
                    }`}
                  >
                    {sec.title}
                  </h3>
                )}

                {sec.intro && <p className="m-0">{sec.intro}</p>}

                {sec.paragraphs?.map((p, pi) => (
                  <p key={pi} className="m-0">
                    {p}
                  </p>
                ))}

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul
                    className={`space-y-1.5 m-0 ${
                      pointerStyle === 'disc'
                        ? 'pl-4 sm:pl-5 list-disc'
                        : pointerStyle === 'check'
                          ? 'pl-0 list-none'
                          : 'pl-0 list-none'
                    }`}
                  >
                    {sec.bullets.map((b, bi) => (
                      <li key={bi} className="flex items-start gap-1.5">
                        {pointerStyle === 'check' && (
                          <span className="text-emerald-600 font-bold shrink-0">✓</span>
                        )}
                        <span>
                          {b.label && (
                            <strong className={isNavy ? 'text-white' : 'text-[#0b2249]'}>
                              {b.label}:{' '}
                            </strong>
                          )}
                          {b.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {!expanded && (
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t ${
                isNavy ? 'from-[#0b1f4d]' : 'from-white'
              } to-transparent`}
            />
          )}
        </div>
      </div>

      {/* Footer Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-6 py-2 border-t text-[11px] ${
          isNavy
            ? 'bg-[#081738] border-[#1e3a8a] text-blue-200'
            : 'bg-[#f8fbff] border-[#dbeafe] text-[#4d6288]'
        }`}
      >
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`font-bold transition cursor-pointer ${
            isNavy ? 'text-sky-300 hover:text-white' : 'text-[#1d4ed8] hover:text-[#0b2249]'
          }`}
        >
          {expanded ? 'Collapse Complete Guide ⌃' : 'Expand Complete Guide ⌄'}
        </button>
        <span className="font-medium tabular-nums">{footerRightText}</span>
      </div>
    </div>
  );
}
