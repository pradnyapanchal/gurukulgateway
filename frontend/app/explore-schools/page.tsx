import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/ui/Loading";
import SchoolListing from "@/components/schools/SchoolListing";
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
} from "@/components/schools/filters";
import {
  listingMetadata,
  SITE_URL,
} from "@/lib/seo";
import { browseSchools, type BrowseResult } from "@/lib/search";
import {
  buildGurukulListingJsonLd,
  getSchoolDirectoryContent,
  type JsonLdSchoolInput,
} from "@/lib/gurukul-seo-helpers";

type Query = Promise<Record<string, string | string[] | undefined>>;

export const dynamic = "force-dynamic";
export const revalidate = 0;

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

  const loc =
    (f.groups["city"]?.[0] || f.groups["state"]?.[0] || "India");
  const typeKind =
    (f.groups["type"]?.[0] as "Boarding School" | "Day School" | "Play School") ||
    "Boarding School";
  const dirContent = getSchoolDirectoryContent(typeKind, loc);
  const canonicalUrl = `${SITE_URL.replace(/\/+$/, "")}/explore-schools`;
  const jsonLd = buildGurukulListingJsonLd({
    canonicalUrl,
    title: dirContent.h1,
    description: dirContent.intro,
    breadcrumbs: [
      { name: "Home", item: `${SITE_URL.replace(/\/+$/, "")}/home` },
      { name: "Explore Schools", item: canonicalUrl },
    ],
    schools: (initial?.schools || []) as unknown as JsonLdSchoolInput[],
    faqs: dirContent.faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <Suspense fallback={<PageLoader label="Loading schools directory..." />}>
        <SchoolListing initial={initial} initialKey={initialKey} />
      </Suspense>
    </>
  );
}
