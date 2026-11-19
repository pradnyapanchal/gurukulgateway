import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/ui/Loading";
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

/**
 * Explore all verified schools across India with full search, city/state filters,
 * board filters (CBSE, ICSE, IB, Cambridge), fee ranges, and gender filters.
 */
export default async function ExploreSchoolsPage({
  searchParams,
}: Readonly<{ searchParams: Query }>) {
  const sp = await searchParams;
  const params = paramsFromRecord(sp);
  const f = stateFromParams(params);

  const page = Math.max(1, Number(params.get("page")) || 1);
  const initialKey = apiQuery(f, { page, limit: PAGE_SIZE });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(f, { page, limit: PAGE_SIZE, facets: true }),
    );
  } catch (error) {
    console.error("Could not load schools:", error);
  }

  return (
    <Suspense fallback={<PageLoader label="Loading schools directory..." />}>
      <SchoolListing initial={initial} initialKey={initialKey} />
    </Suspense>
  );
}
