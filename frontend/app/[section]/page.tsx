import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HomePage from "@/components/home/page";
import ScrollToSection from "@/components/home/ScrollToSection";
import SchoolListing from "@/components/schools/SchoolListing";
import PageLoader from "@/components/ui/Loading";
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
  type FilterState,
} from "@/components/schools/filters";
import { browseSchools, type BrowseResult } from "@/lib/search";
import { SECTION_SLUGS, type SectionSlug } from "@/lib/sections";
import { parseSeoListingSlug } from "@/lib/seo-slug-parser";
import { SITE_URL } from "@/lib/seo";

// Allow both homepage section slugs AND dynamic root-level SEO listing URLs (e.g. /boarding-schools-in-india-with-low-fees)
export const dynamicParams = true;
export const revalidate = 60;

export function generateStaticParams() {
  return SECTION_SLUGS.map((section) => ({ section }));
}

type Params = Promise<{ section: string }>;
type Query = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  params,
}: Readonly<{ params: Params }>): Promise<Metadata> {
  const { section } = await params;
  if ((SECTION_SLUGS as readonly string[]).includes(section)) {
    return {};
  }

  const parsed = parseSeoListingSlug(section);
  if (!parsed) {
    return { title: "Page Not Found | GurukulGateway" };
  }

  const canonical = `${SITE_URL.replace(/\/+$/, "")}/${encodeURIComponent(parsed.slug)}`;
  return {
    title: { absolute: parsed.metaTitle },
    description: parsed.metaDescription,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title: parsed.metaTitle,
      description: parsed.metaDescription,
      url: canonical,
      siteName: "GurukulGateway",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: parsed.metaTitle,
      description: parsed.metaDescription,
    },
  };
}

const PAGE_SIZE = 12;

export default async function SectionOrSeoListingPage({
  params,
  searchParams,
}: Readonly<{ params: Params; searchParams: Query }>) {
  const { section } = await params;

  // 1. Existing homepage anchor sections (/search, /rankings, /budget, /faq, ...)
  if ((SECTION_SLUGS as readonly string[]).includes(section)) {
    return (
      <>
        <HomePage />
        <ScrollToSection id={section as SectionSlug} />
      </>
    );
  }

  // 2. Dynamic root-level SEO filtered listing URLs (/boarding-schools-in-india-with-low-fees, /top-10-schools-in-mumbai, ...)
  const parsed = parseSeoListingSlug(section);
  if (!parsed) notFound();

  const sp = await searchParams;
  const spObj = paramsFromRecord(sp);
  const f = stateFromParams(spObj);
  const page = Math.max(1, Number(spObj.get("page")) || 1);

  const mergedGroups: Record<string, readonly string[]> = { ...f.groups };
  for (const [k, v] of Object.entries(parsed.lockedScope)) {
    if (v) mergedGroups[k] = [v];
  }

  const queryFilter: FilterState = {
    ...f,
    groups: mergedGroups,
    feeTo: f.feeTo || parsed.feeTo || "",
    international: f.international || parsed.international,
    sort: f.sort || parsed.defaultSort || "",
  };

  const initialKey = apiQuery(queryFilter, { page, limit: PAGE_SIZE });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(queryFilter, { page, limit: PAGE_SIZE, facets: true }),
    );
  } catch (error) {
    console.error("Could not load SEO listing schools:", error);
  }

  return (
    <Suspense fallback={<PageLoader label="Loading schools" />}>
      <SchoolListing
        initial={initial}
        initialKey={initialKey}
        lockedScope={
          Object.keys(parsed.lockedScope).length > 0
            ? parsed.lockedScope
            : undefined
        }
        lockedFeeTo={parsed.feeTo || undefined}
        lockedInternational={parsed.international}
        lowFees={parsed.lowFees}
        defaultSort={parsed.defaultSort}
        pageTitle={parsed.h1}
        pageIntro={parsed.introParagraph}
        seoTitle={parsed.breadcrumbLabel}
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: parsed.breadcrumbLabel },
        ]}
        isScoped={true}
      />
    </Suspense>
  );
}
