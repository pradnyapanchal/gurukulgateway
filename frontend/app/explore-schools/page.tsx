import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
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
 * Explore schools directory with specific query or filter parameters.
 * When visited without filters, redirects to /top-schools to avoid dumping all database schools.
 */
export default async function ExploreSchoolsPage({
  searchParams,
}: Readonly<{ searchParams: Query }>) {
  const sp = await searchParams;
  const params = paramsFromRecord(sp);
  const f = stateFromParams(params);

  // If no search filter or query is active, redirect to curated Top Schools instead of dumping all schools
  const filterKeys = Array.from(params.keys()).filter((k) => k !== "page" && k !== "sort");
  const hasFilter = filterKeys.some((k) => {
    const val = params.get(k);
    return val !== null && val.trim() !== "";
  });

  if (!hasFilter) {
    redirect("/top-schools");
  }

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
