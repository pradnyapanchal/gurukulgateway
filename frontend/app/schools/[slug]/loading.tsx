import { Skeleton } from '@/components/ui/Loading'
import { WRAP } from '@/components/profile/ui'

/**
 * Dedicated full-screen skeleton for School Profile pages (/schools/[slug] and /schools/[slug]/[section]).
 * Matches the layout of ProfileHero, ProfileTabs, Overview, and Admissions sections.
 * Ensures the page immediately fills the viewport during data fetching so the footer never flashes or shows first.
 */
export default function SchoolProfileLoading() {
  return (
    <div data-gg-loading="1" className="min-h-[115vh] bg-[#f6f8fc]" role="status" aria-label="Loading school profile">
      {/* Hero Section Skeleton */}
      <section className="relative isolate overflow-hidden bg-slate-800 text-white pb-6 pt-5">
        <div className="absolute inset-0 -z-10 bg-linear-to-br from-slate-900 via-slate-800 to-slate-700 opacity-90" />
        <div className={WRAP}>
          {/* Breadcrumbs & Verified Badge */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-12 rounded bg-white/20 animate-pulse" />
              <span className="text-white/30">/</span>
              <div className="h-3.5 w-16 rounded bg-white/20 animate-pulse" />
              <span className="text-white/30">/</span>
              <div className="h-3.5 w-28 rounded bg-white/30 animate-pulse" />
            </div>
            <div className="h-7 w-32 rounded-lg bg-teal-900/60 border border-teal-500/30 animate-pulse" />
          </div>

          {/* School Identity */}
          <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="h-20 w-20 shrink-0 rounded-2xl bg-white/15 animate-pulse shadow-md" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="h-8 w-3/4 max-w-md rounded-lg bg-white/25 animate-pulse" />
              <div className="h-4 w-1/2 max-w-xs rounded bg-white/15 animate-pulse" />
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="h-6 w-20 rounded-md bg-white/10 animate-pulse" />
                <div className="h-6 w-24 rounded-md bg-white/10 animate-pulse" />
                <div className="h-6 w-16 rounded-md bg-white/10 animate-pulse" />
                <div className="h-6 w-28 rounded-md bg-white/10 animate-pulse" />
              </div>
            </div>
          </div>

          {/* Floating Summary Bar */}
          <div className="mt-8 rounded-2xl bg-white p-4 shadow-[0_18px_40px_rgba(2,10,40,.2)] lg:px-6 lg:py-4">
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4 items-center">
              <div className="space-y-1.5 sm:pr-4">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-6 w-32" />
              </div>
              <div className="space-y-1.5 sm:border-l sm:border-slate-200 sm:px-6">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-6 w-36" />
              </div>
              <div className="space-y-1.5 sm:border-l sm:border-slate-200 sm:px-6">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-6 w-28" />
              </div>
              <div className="flex items-center gap-3 sm:col-span-3 lg:col-span-1 justify-end">
                <Skeleton className="h-10 w-28 rounded-lg" />
                <Skeleton className="h-10 w-28 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="mt-6 h-[3px] bg-linear-to-r from-amber-400 via-teal-400 to-indigo-500 opacity-60" />
      </section>

      {/* Tabs Placeholder */}
      <div className="sticky top-[var(--header-h,5.5rem)] z-30 border-b border-slate-200 bg-white/95 backdrop-blur py-3">
        <div className={`${WRAP} flex gap-6 overflow-hidden`}>
          {['Overview', 'Admissions', 'Fee Structure', 'Facilities', 'Photos', 'Reviews', 'Alumni', 'FAQs'].map((tab) => (
            <div key={tab} className="h-5 w-20 shrink-0 rounded bg-slate-200 animate-pulse" />
          ))}
        </div>
      </div>

      {/* Profile Sections Skeleton Grid */}
      <main className={`${WRAP} py-8 grid grid-cols-1 lg:grid-cols-12 gap-8`}>
        {/* Left Column (Overview, Facilities, etc.) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Overview Panel Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-6 w-40" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Facts Panel Skeleton */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-6 w-48" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (Admission / Enquiry Form Skeleton) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-6 w-36" />
            </div>
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </main>
    </div>
  )
}
