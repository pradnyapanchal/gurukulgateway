import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PageLoader from "@/components/ui/Loading";
import SmartBackButton from "@/components/ui/SmartBackButton";
import SchoolListing from "@/components/schools/SchoolListing";
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
} from "@/components/schools/filters";
import { listingMetadata } from "@/lib/seo";
import { browseSchools, type BrowseResult } from "@/lib/search";

type Query = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: Readonly<{ searchParams: Query }>): Promise<Metadata> {
  return listingMetadata(await searchParams);
}

const PAGE_SIZE = 12;

const QUICK_CATEGORIES = [
  { label: "Boarding Schools in India (Low Fees)", href: "/boarding-schools-in-india-with-low-fees", badge: "Popular" },
  { label: "Boarding Schools for Girls in India", href: "/boarding-schools-for-girls-in-india", badge: "Girls" },
  { label: "Best Boarding Schools for Boys in India", href: "/best-boarding-schools-for-boys-in-india", badge: "Boys" },
  { label: "Best Coed Boarding Schools in India", href: "/best-coed-boarding-schools-in-india", badge: "Co-ed" },
  { label: "International Boarding Schools in India", href: "/international-boarding-schools-in-india", badge: "IB / IGCSE" },
  { label: "CBSE Boarding Schools in India", href: "/best-cbse-boarding-schools-in-india", badge: "CBSE" },
] as const;

const POPULAR_CITIES = [
  { label: "Dehradun Boarding Schools", href: "/boarding-schools-in-dehradun" },
  { label: "Pune Boarding Schools", href: "/boarding-schools-in-pune" },
  { label: "Mumbai Top 10 Schools", href: "/top-10-schools-in-mumbai" },
  { label: "Bengaluru Schools", href: "/schools-in/karnataka/bengaluru" },
  { label: "Jaipur Boarding Schools", href: "/schools-in/rajasthan/jaipur/boarding" },
  { label: "Maharashtra Boarding Schools", href: "/boarding-schools-in-maharashtra" },
  { label: "Uttarakhand Boarding Schools", href: "/boarding-schools-in-uttarakhand" },
  { label: "Chennai Schools", href: "/schools-in/tamil-nadu/chennai" },
] as const;

/**
 * Guided School Finder when visited without filters (no bulk dump of all schools at once!).
 * When a user searches (?q=...) or applies a specific filter (?city=..., ?type=..., ?board=...), renders the filtered listing.
 */
export default async function ExploreSchoolsPage({
  searchParams,
}: Readonly<{ searchParams: Query }>) {
  const sp = await searchParams;
  const params = paramsFromRecord(sp);
  const f = stateFromParams(params);

  const hasActiveFilter =
    Boolean(f.q) ||
    Object.values(f.groups).some((arr) => arr.length > 0) ||
    f.international ||
    f.partner ||
    f.admissionsOpen ||
    Boolean(f.feeBucket) ||
    Boolean(f.feeFrom) ||
    Boolean(f.feeTo) ||
    f.minRating !== null;

  if (!hasActiveFilter) {
    return (
      <div className="min-h-screen bg-[#f7f8fc] pb-16">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pt-8 sm:pt-12 space-y-10">
          {/* Guided Search Hero */}
          <div className="rounded-3xl bg-linear-to-br from-[#0e1f4d] via-[#132b6e] to-[#1a3c94] p-6 sm:p-10 text-white shadow-lg space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <SmartBackButton variant="dark" fallbackHref="/home" />
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
                Guided School Finder
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Find Schools by City, Board, Budget or Type
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-200 leading-relaxed">
              Pick a category or enter a school name, city, state, or board to view a focused, filtered list—no cluttered bulk dumps.
            </p>
            <form
              action="/explore-schools"
              method="get"
              className="flex flex-col sm:flex-row gap-2.5 max-w-2xl pt-1"
            >
              <input
                type="text"
                name="q"
                required
                placeholder="Search by school name, city, state or board (e.g. Dehradun, CBSE)…"
                className="flex-1 rounded-xl bg-white px-4 py-3 text-xs sm:text-sm text-[#0e1f4d] placeholder:text-slate-400 outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-amber-400 px-6 py-3 text-xs sm:text-sm font-extrabold text-[#0e1f4d] hover:bg-amber-300 transition cursor-pointer shrink-0"
              >
                Search Schools →
              </button>
            </form>
          </div>

          {/* Focused Curated Categories */}
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0e1f4d]">
              Browse by Category &amp; Budget
            </h2>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {QUICK_CATEGORIES.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs hover:border-[#3441d6] hover:shadow-md transition"
                >
                  <div>
                    <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-[#3441d6]">
                      {item.badge}
                    </span>
                    <div className="mt-1.5 text-sm font-bold text-[#0e1f4d] group-hover:text-[#3441d6]">
                      {item.label}
                    </div>
                  </div>
                  <span className="text-slate-400 group-hover:text-[#3441d6] font-bold">→</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Popular Cities & States */}
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0e1f4d]">
              Browse by Popular City &amp; State
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {POPULAR_CITIES.map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-bold text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6] transition"
                >
                  <span>{c.label}</span>
                  <span className="text-slate-400">→</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  const page = Math.max(1, Number(params.get("page")) || 1);
  const initialKey = apiQuery(f, { page, limit: PAGE_SIZE });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(f, { page, limit: PAGE_SIZE, facets: true }),
    );
  } catch (error) {
    console.error("Could not load filtered schools:", error);
  }
  return (
    <Suspense fallback={<PageLoader label="Searching schools" />}>
      <SchoolListing initial={initial} initialKey={initialKey} />
    </Suspense>
  );
}
