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
  type SortKey,
} from "@/components/schools/filters";
import type { Scope } from "@/lib/scope";
import { resolveLandingPageBySlug } from "@/lib/landing-cms";
import { browseSchools, type BrowseResult } from "@/lib/search";
import { SECTION_SLUGS, type SectionSlug } from "@/lib/sections";
import { parseSeoListingSlug } from "@/lib/seo-slug-parser";
import { SITE_URL } from "@/lib/seo";

// Allow homepage section slugs, DB-created custom landing pages, AND automatic root-level SEO listing URLs
export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 0;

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

  const [cmsPage, parsed] = await Promise.all([
    resolveLandingPageBySlug(section),
    Promise.resolve(parseSeoListingSlug(section)),
  ]);

  if (!cmsPage && !parsed) {
    return { title: "Page Not Found | GurukulGateway" };
  }

  const slug = cmsPage?.urlPath || parsed?.slug || section;
  const title =
    cmsPage?.metaTitle ||
    (cmsPage?.h1 ? `${cmsPage.h1} | GurukulGateway` : "") ||
    parsed?.metaTitle ||
    "Schools in India | GurukulGateway";
  const description =
    cmsPage?.metaDescription ||
    cmsPage?.introText?.slice(0, 160) ||
    parsed?.metaDescription ||
    "Compare verified schools, fees, boards, and genuine parent reviews on GurukulGateway.";
  const canonical =
    cmsPage?.canonicalUrl ||
    `${SITE_URL.replace(/\/+$/, "")}/${encodeURIComponent(slug)}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: cmsPage?.noIndex
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GurukulGateway",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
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

  // 2. Check Database Custom Landing Page FIRST, then automatic root-level SEO URL parser
  const [cmsPage, parsed] = await Promise.all([
    resolveLandingPageBySlug(section),
    Promise.resolve(parseSeoListingSlug(section)),
  ]);

  if (!cmsPage && !parsed) notFound();

  const lockedScope: Scope = { ...(parsed?.lockedScope ?? {}) };
  if (cmsPage) {
    if (cmsPage.type) lockedScope.type = cmsPage.type;
    if (cmsPage.state) lockedScope.state = cmsPage.state;
    if (cmsPage.city) lockedScope.city = cmsPage.city;
    if (cmsPage.board) lockedScope.board = cmsPage.board;
    if (cmsPage.gender) lockedScope.gender = cmsPage.gender;
  }

  const lockedSchoolIds =
    cmsPage?.selectedSchoolIds && cmsPage.selectedSchoolIds.length > 0
      ? cmsPage.selectedSchoolIds
      : undefined;
  const lockedFeeTo = cmsPage?.feeTo || parsed?.feeTo || "";
  const lockedInternational = Boolean(
    cmsPage?.international || parsed?.international,
  );
  const lowFees = Boolean(
    cmsPage?.lowFees ||
      parsed?.lowFees ||
      (lockedFeeTo && Number(lockedFeeTo) <= 300000),
  );
  const defaultSort = (cmsPage?.defaultSort ||
    parsed?.defaultSort ||
    "") as SortKey | "";

  const sp = await searchParams;
  const spObj = paramsFromRecord(sp);
  const f = stateFromParams(spObj);
  const page = Math.max(1, Number(spObj.get("page")) || 1);

  const mergedGroups: Record<string, readonly string[]> = { ...f.groups };
  if (!lockedSchoolIds) {
    for (const [k, v] of Object.entries(lockedScope)) {
      if (v) mergedGroups[k] = [v];
    }
  }

  const queryFilter: FilterState = {
    ...f,
    groups: mergedGroups,
    feeTo: lockedSchoolIds ? f.feeTo : f.feeTo || lockedFeeTo,
    international: lockedSchoolIds
      ? f.international
      : f.international || lockedInternational,
    sort: f.sort || defaultSort,
  };

  const initialKey = apiQuery(queryFilter, {
    page,
    limit: PAGE_SIZE,
    fixedIds: lockedSchoolIds,
  });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(queryFilter, {
        page,
        limit: PAGE_SIZE,
        facets: true,
        fixedIds: lockedSchoolIds,
      }),
    );
  } catch (error) {
    console.error("Could not load SEO listing schools:", error);
  }

  const breadcrumbLabel =
    cmsPage?.breadcrumbLabel ||
    cmsPage?.h1 ||
    parsed?.breadcrumbLabel ||
    section;
  const pageTitle = cmsPage?.h1 || parsed?.h1 || breadcrumbLabel;
  const pageIntro = cmsPage?.introText || parsed?.introParagraph || "";

  return (
    <Suspense fallback={<PageLoader label="Loading schools" />}>
      <SchoolListing
        initial={initial}
        initialKey={initialKey}
        lockedScope={
          !lockedSchoolIds && Object.keys(lockedScope).length > 0
            ? lockedScope
            : undefined
        }
        lockedSchoolIds={lockedSchoolIds}
        cmsContent={cmsPage}
        lockedFeeTo={lockedSchoolIds ? undefined : lockedFeeTo || undefined}
        lockedInternational={lockedSchoolIds ? false : lockedInternational}
        lowFees={lowFees}
        defaultSort={defaultSort}
        pageTitle={pageTitle}
        pageIntro={pageIntro}
        seoTitle={breadcrumbLabel}
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: breadcrumbLabel },
        ]}
        isScoped={true}
      />
    </Suspense>
  );
}
