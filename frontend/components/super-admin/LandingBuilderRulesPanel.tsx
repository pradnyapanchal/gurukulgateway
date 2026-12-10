'use client'

import { useMemo } from 'react'

export const SORT_GROUPS = [
  { group: 'Popularity', options: [
    ['views_desc', 'Views (High → Low)'], ['views_asc', 'Views (Low → High)'],
    ['reviews_desc', 'Reviews Count (High → Low)'], ['reviews_asc', 'Reviews Count (Low → High)'],
    ['enquiries_desc', 'Enquiries Count (High → Low)'], ['applications_desc', 'Applications Count (High → Low)'],
    ['saved_desc', 'Shortlisted / Saved (High → Low)'], ['compare_desc', 'Compare Count (High → Low)'],
    ['clicks_desc', 'Profile Clicks (High → Low)'],
  ]},
  { group: 'Quality', options: [
    ['rating_desc', 'Rating (High → Low)'], ['rating_asc', 'Rating (Low → High)'],
    ['ranking_asc', 'Site Ranking'], ['recommended_first', 'Recommended First'],
    ['featured_first', 'Featured First'], ['verified_first', 'Verified First'],
  ]},
  { group: 'Fees', options: [
    ['fee_asc', 'Annual Fee (Low → High)'], ['fee_desc', 'Annual Fee (High → Low)'],
    ['admission_fee_asc', 'Admission Fee (Low → High)'], ['monthly_fee_asc', 'Monthly Fee (Low → High)'],
    ['hostel_fee_asc', 'Hostel Fee (Low → High)'], ['transport_fee_asc', 'Transport Fee (Low → High)'],
  ]},
  { group: 'Content Quality', options: [
    ['faqs_desc', 'Number of FAQs (High → Low)'], ['completeness_desc', 'Profile Completeness % (High → Low)'],
    ['photos_desc', 'Number of Photos (High → Low)'], ['videos_desc', 'Number of Videos (High → Low)'],
    ['has_brochure', 'Has Brochure First'], ['has_virtual_tour', 'Has Virtual Tour First'],
  ]},
  { group: 'Size & Basics', options: [
    ['students_desc', 'Student Count (High → Low)'], ['teachers_desc', 'Teacher Count (High → Low)'],
    ['ratio_asc', 'Student-Teacher Ratio'], ['founded_asc', 'Established Year (Oldest First)'],
    ['campus_desc', 'Campus Size (Largest First)'], ['classes_desc', 'Classes Offered'],
  ]},
  { group: 'Dates & Alphabetical', options: [
    ['newest', 'Newest Listed'], ['updated_desc', 'Recently Updated'],
    ['reviewed_desc', 'Recently Reviewed'], ['deadline_asc', 'Nearest Admission Deadline'],
    ['name_asc', 'Name A → Z'], ['name_desc', 'Name Z → A'], ['city_asc', 'City A → Z'],
  ]},
]

export const FACILITY_OPTIONS = [
  'Hostel', 'Transport', 'Sports', 'Swimming Pool', 'Labs', 'Library',
  'Smart Classes', 'AC', 'CCTV', 'Medical Room', 'Canteen', 'Playground',
]

export const STATUS_FLAGS = [
  'Featured', 'Recommended', 'Verified', 'Claimed by Owner', 'Top-Ranked', 'New Listing', 'Sponsored',
]

export const CONTENT_FLAGS = [
  'Has FAQs', 'Has Photos', 'Has Videos', 'Has Brochure', 'Has Fee Structure',
]

export const OTHER_FLAGS = [
  'Minority School', 'Scholarships', 'Day Care', 'After-School Activities', 'Accreditation', 'Awards',
]

export interface BuilderRulesConfig {
  selectionMode?: 'auto' | 'manual'
  limitCount?: number | undefined
  multiSort?: string[]
  facilities?: string[]
  statusFlags?: string[]
  contentFlags?: string[]
  otherFlags?: string[]
  medium?: string
  classRange?: string
  minRating?: string
  minReviews?: string
  admissionsOpenOnly?: boolean
  excludedIds?: number[]
  pinnedIds?: Array<{ id: number; position: number }>
}

export function LandingBuilderRulesPanel({
  config,
  onChange,
  totalCatalogCount,
  selectedCount,
}: {
  config: BuilderRulesConfig
  onChange: (next: BuilderRulesConfig) => void
  totalCatalogCount: number
  selectedCount: number
}) {
  const multiSort = config.multiSort?.length ? config.multiSort : ['rating_desc']
  const facilities = config.facilities || []
  const statusFlags = config.statusFlags || []
  const contentFlags = config.contentFlags || []
  const otherFlags = config.otherFlags || []

  const toggleArr = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]

  const matchEstimate = useMemo(() => {
    if (config.selectionMode === 'manual') return selectedCount
    let est = totalCatalogCount || 0
    if (facilities.length) est = Math.max(1, Math.round(est * Math.pow(0.85, facilities.length)))
    if (statusFlags.length) est = Math.max(1, Math.round(est * Math.pow(0.8, statusFlags.length)))
    if (contentFlags.length) est = Math.max(1, Math.round(est * Math.pow(0.85, contentFlags.length)))
    if (config.minRating && Number(config.minRating) > 0) est = Math.max(1, Math.round(est * 0.7))
    if (config.admissionsOpenOnly) est = Math.max(1, Math.round(est * 0.85))
    return config.limitCount ? Math.min(est, config.limitCount) : est
  }, [config, totalCatalogCount, selectedCount, facilities.length, statusFlags.length, contentFlags.length])

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-slate-800">List Mode:</span>
          <button
            type="button"
            onClick={() => onChange({ ...config, selectionMode: 'auto' })}
            className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${(config.selectionMode || 'auto') === 'auto' ? 'bg-[#0e1f4d] text-white' : 'bg-white border border-slate-300'}`}
          >
            Automatic (Rules — Refreshes Live)
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...config, selectionMode: 'manual' })}
            className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${config.selectionMode === 'manual' ? 'bg-[#0e1f4d] text-white' : 'bg-white border border-slate-300'}`}
          >
            Manual (Fixed &amp; Drag Order)
          </button>
        </div>
        <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 font-bold text-[11px]">
          Live Preview: {matchEstimate} schools match
        </span>
      </div>

      {/* Number of schools (10, 20, 50, Custom) + Multi-Sort */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Number of Schools (Top N)</label>
          <div className="flex flex-wrap items-center gap-1.5">
            {[10, 20, 50].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChange({ ...config, limitCount: n })}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${config.limitCount === n ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300'}`}
              >
                Top {n}
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={500}
              value={config.limitCount || ''}
              onChange={(e) => onChange({ ...config, limitCount: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="Custom"
              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="font-bold text-slate-700">Multi-Sort Priority (1st → 2nd → 3rd)</label>
            <button
              type="button"
              onClick={() => onChange({ ...config, multiSort: [...multiSort, 'reviews_desc'] })}
              className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
            >
              + Add Sort Field
            </button>
          </div>
          <div className="space-y-1.5">
            {multiSort.map((val, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 w-5">#{idx + 1}</span>
                <select
                  value={val}
                  onChange={(e) => {
                    const next = [...multiSort]
                    next[idx] = e.target.value
                    onChange({ ...config, multiSort: next })
                  }}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                >
                  {SORT_GROUPS.map((g) => (
                    <optgroup key={g.group} label={g.group}>
                      {g.options.map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
                    </optgroup>
                  ))}
                </select>
                {multiSort.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...config, multiSort: multiSort.filter((_, i) => i !== idx) })}
                    className="text-rose-600 font-bold px-1.5 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Advanced Rule Filters (AND across groups, Any of within group) */}
      <details className="rounded-lg border border-slate-200 bg-white p-3">
        <summary className="cursor-pointer font-bold text-slate-800">
          Advanced Filter Rules (Class Range, Medium, Facilities, Ratings, Flags) — Combined with AND
        </summary>
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select value={config.classRange || ''} onChange={(e) => onChange({ ...config, classRange: e.target.value })} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs">
              <option value="">All Class Ranges</option>
              <option value="nursery_5">Nursery to Class 5</option>
              <option value="up_to_8">Up to Class 8</option>
              <option value="up_to_10">Up to Class 10</option>
              <option value="up_to_12">Up to Class 12</option>
            </select>
            <select value={config.medium || ''} onChange={(e) => onChange({ ...config, medium: e.target.value })} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs">
              <option value="">All Mediums</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Marathi">Marathi</option>
              <option value="Regional">Regional Languages</option>
            </select>
            <input type="number" step="0.5" min={0} max={5} value={config.minRating || ''} onChange={(e) => onChange({ ...config, minRating: e.target.value })} placeholder="Min Rating (e.g. 4.0)" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
            <input type="number" min={0} value={config.minReviews || ''} onChange={(e) => onChange({ ...config, minReviews: e.target.value })} placeholder="Min Reviews (e.g. 10)" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
          </div>

          <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={Boolean(config.admissionsOpenOnly)} onChange={(e) => onChange({ ...config, admissionsOpenOnly: e.target.checked })} />
            Admissions Open Only
          </label>

          <div>
            <div className="font-semibold text-slate-700 mb-1">Facilities (Any of):</div>
            <div className="flex flex-wrap gap-1.5">
              {FACILITY_OPTIONS.map((f) => (
                <button key={f} type="button" onClick={() => onChange({ ...config, facilities: toggleArr(facilities, f) })} className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${facilities.includes(f) ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="font-semibold text-slate-700 mb-1">Status &amp; Content Flags:</div>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_FLAGS.map((f) => (
                <button key={f} type="button" onClick={() => onChange({ ...config, statusFlags: toggleArr(statusFlags, f) })} className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${statusFlags.includes(f) ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {f}
                </button>
              ))}
              {CONTENT_FLAGS.map((f) => (
                <button key={f} type="button" onClick={() => onChange({ ...config, contentFlags: toggleArr(contentFlags, f) })} className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${contentFlags.includes(f) ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {f}
                </button>
              ))}
              {OTHER_FLAGS.map((f) => (
                <button key={f} type="button" onClick={() => onChange({ ...config, otherFlags: toggleArr(otherFlags, f) })} className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${otherFlags.includes(f) ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
