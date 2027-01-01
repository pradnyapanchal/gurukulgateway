'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { resolveClientApiUrl } from '@/lib/api-origin';
import {
  DEFAULT_HOMEPAGE_EDITORIAL,
  type HomepageEditorialConfig,
} from '@/lib/homepage-editorial-defaults';

export default function HomepageEditorial() {
  const [cfg, setCfg] = useState<HomepageEditorialConfig>(DEFAULT_HOMEPAGE_EDITORIAL);
  const [expandedPillar, setExpandedPillar] = useState<number | null>(null);

  useEffect(() => {
    const apiBase = resolveClientApiUrl();
    const load = (bust = false) => {
      fetch(`${apiBase}/site/homepage-editorial${bust ? `?_t=${Date.now()}` : ''}`, bust ? { cache: 'no-store' } : undefined)
        .then((r) => (r.ok ? r.json() : null))
        .then((raw) => {
          const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw;
          if (d && typeof d === 'object' && 'heading' in d) {
            setCfg(d as HomepageEditorialConfig);
          }
        })
        .catch(() => null);
    };
    load(false);

    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel('gg_homepage_editorial_sync');
        ch.onmessage = () => load(true);
      }
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'gg_homepage_editorial_ts') load(true);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      ch?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  if (cfg.enabled === false) return null;

  const isNavy = cfg.themeMode === 'navy';

  return (
    <section
      id="gurukul-clarity"
      className={`w-full min-w-0 max-w-full overflow-x-hidden py-12 sm:py-16 lg:py-20 border-t ${
        isNavy
          ? 'bg-gradient-to-b from-[#0a1940] via-[#0e2256] to-[#081536] border-white/10 text-white'
          : 'bg-gradient-to-b from-[#f8faff] via-white to-[#f4f7fd] border-slate-100 text-[#0e1f4d]'
      }`}
    >
      <div className="container-x min-w-0">
        {/* Top Clarity Lead Card */}
        <div
          className={`relative overflow-hidden rounded-3xl border p-5 sm:p-8 lg:p-10 shadow-[0_20px_50px_-22px_rgba(14,31,77,0.22)] ${
            isNavy
              ? 'border-blue-400/20 bg-white/5 backdrop-blur-sm'
              : 'border-blue-100 bg-white'
          }`}
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-4 min-w-0">
              {cfg.eyebrow && (
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${
                    isNavy
                      ? 'bg-[#f4c430]/15 border border-[#f4c430]/40 text-[#f4c430]'
                      : 'bg-blue-50 border border-blue-200 text-[#1d4ed8]'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f4c430]" />
                  {cfg.eyebrow}
                </span>
              )}

              <h2
                className={`font-serif text-2xl sm:text-3xl lg:text-[2.35rem] font-bold leading-tight tracking-tight ${
                  isNavy ? 'text-white' : 'text-[#0e1f4d]'
                }`}
              >
                {cfg.heading}
              </h2>

              <div
                className={`space-y-3 text-sm sm:text-[0.95rem] leading-relaxed ${
                  isNavy ? 'text-slate-200' : 'text-slate-600'
                }`}
              >
                {cfg.heroParagraphs.map((para, idx) => (
                  <p key={idx} className={idx === 0 ? 'font-bold text-base sm:text-lg' : ''}>
                    {para}
                  </p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-2xl border border-[#1d4ed8]/15 bg-gradient-to-br from-[#0d2152] via-[#132d73] to-[#1a43b8] p-6 sm:p-7 text-white shadow-xl">
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f4c430]">
                  Why GurukulGateway.com
                </p>
                <div className="space-y-2.5 pt-1">
                  {(cfg.taglineBullets || []).map((t, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm sm:text-base font-bold text-white"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f4c430] text-[#0e1f4d] text-xs font-extrabold">
                        ✓
                      </span>
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {cfg.ctaText && (
                  <Link
                    href={cfg.ctaHref || '/schools-in/india/boarding'}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f4c430] hover:bg-[#eab308] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#0e1f4d] shadow-md transition"
                  >
                    <span>{cfg.ctaText}</span>
                    <span>→</span>
                  </Link>
                )}
                {cfg.secondaryCtaText && (
                  <Link
                    href={cfg.secondaryCtaHref || '/counselling'}
                    className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition"
                  >
                    {cfg.secondaryCtaText}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 2 Editorial Pillars */}
        {Array.isArray(cfg.pillars) && cfg.pillars.length > 0 && (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {cfg.pillars.map((pillar, idx) => {
              const isExpanded = expandedPillar === idx;
              return (
                <article
                  key={`${pillar.title}-${idx}`}
                  className={`flex flex-col justify-between rounded-3xl border p-5 sm:p-7 transition-shadow duration-200 min-w-0 ${
                    isNavy
                      ? 'border-blue-400/20 bg-white/5 hover:border-blue-400/40'
                      : 'border-slate-200 bg-white shadow-[0_14px_34px_-20px_rgba(14,31,77,0.2)] hover:border-blue-300'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {pillar.badge && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider ${
                            isNavy
                              ? 'bg-blue-500/20 border border-blue-400/30 text-sky-200'
                              : 'bg-blue-50 border border-blue-200 text-[#1d4ed8]'
                          }`}
                        >
                          {pillar.badge}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedPillar(isExpanded ? null : idx)}
                        className={`sm:hidden text-[11px] font-bold cursor-pointer ${
                          isNavy ? 'text-[#f4c430]' : 'text-[#1d4ed8]'
                        }`}
                      >
                        {isExpanded ? 'Show concise ⌃' : 'Read full note ⌄'}
                      </button>
                    </div>

                    <h3
                      className={`font-serif text-xl sm:text-2xl font-bold leading-snug ${
                        isNavy ? 'text-white' : 'text-[#0e1f4d]'
                      }`}
                    >
                      {pillar.title}
                    </h3>

                    <div
                      className={`space-y-3 text-xs sm:text-[0.92rem] leading-relaxed ${
                        isNavy ? 'text-slate-200' : 'text-slate-600'
                      } ${!isExpanded ? 'line-clamp-6 sm:line-clamp-none' : ''}`}
                    >
                      {pillar.paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>{p}</p>
                      ))}
                    </div>
                  </div>

                  {Array.isArray(pillar.highlights) && pillar.highlights.length > 0 && (
                    <ul
                      className={`mt-5 pt-4 border-t grid gap-2 text-xs font-semibold ${
                        isNavy
                          ? 'border-white/10 text-blue-100'
                          : 'border-slate-100 text-[#0e1f4d]'
                      }`}
                    >
                      {pillar.highlights.map((hl, hIdx) => (
                        <li key={hIdx} className="flex items-start gap-2">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white text-[10px]">
                            ✓
                          </span>
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
