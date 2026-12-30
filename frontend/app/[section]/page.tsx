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
import {
  buildGurukulCategoriesJsonLd,
  buildGurukulListingJsonLd,
  findGurukulLegacySeo,
  getSchoolDirectoryContent,
  type JsonLdSchoolInput,
} from "@/lib/gurukul-seo-helpers";

const MAIN_DIR_TYPE_MAP: Record<string, string> = {
  "boarding-schools": "Boarding School",
  "day-schools": "Day School",
  "play-schools": "Play School",
  "engineering-colleges": "Engineering College",
  "management-colleges": "Management College",
  "colleges": "College",
};

// Render homepage section routes (/featured, /why-us, /boards, etc.) and SEO pages dynamically on demand so live school counts are never stale 0s.
export const dynamic = "force-dynamic";
export const dynamicParams = true;
export const revalidate = 0;

type Params = Promise<{ section: string }>;
type Query = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  params,
}: Readonly<{ params: Params }>): Promise<Metadata> {
  const { section } = await params;
  if ((SECTION_SLUGS as readonly string[]).includes(section)) {
    return {};
  }

  const [cmsPage, parsed, legacy] = await Promise.all([
    resolveLandingPageBySlug(section),
    Promise.resolve(parseSeoListingSlug(section)),
    Promise.resolve(findGurukulLegacySeo(section)),
  ]);
  const mainDirType = MAIN_DIR_TYPE_MAP[section.toLowerCase()];

  if (!cmsPage && !parsed && !legacy && !mainDirType) {
    return { title: "Page Not Found | GurukulGateway" };
  }

  const dirContent = mainDirType && (mainDirType === "Boarding School" || mainDirType === "Day School" || mainDirType === "Play School")
    ? getSchoolDirectoryContent(mainDirType)
    : null;
  const slug = cmsPage?.urlPath || parsed?.slug || legacy?.slug || section;
  const title =
    cmsPage?.metaTitle ||
    legacy?.seo_title ||
    (cmsPage?.h1 ? `${cmsPage.h1} | GurukulGateway` : "") ||
    parsed?.metaTitle ||
    (dirContent ? `${dirContent.h1} | GurukulGateway` : "Schools in India | GurukulGateway");
  const description =
    cmsPage?.metaDescription ||
    legacy?.seo_description ||
    cmsPage?.introText?.slice(0, 160) ||
    parsed?.metaDescription ||
    dirContent?.intro ||
    "Compare verified schools, fees, boards, and genuine parent reviews on GurukulGateway.";
  const canonical =
    cmsPage?.canonicalUrl ||
    `${SITE_URL.replace(/\/+$/, "")}/${encodeURIComponent(slug)}`;

  return {
    title: { absolute: title },
    description,
    keywords: legacy?.focus_keyword || undefined,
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
    const sectionJsonLd = buildGurukulCategoriesJsonLd(section);
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: sectionJsonLd }}
        />
        <HomePage />
        <ScrollToSection id={section as SectionSlug} />
      </>
    );
  }

  // 2. Check Database Custom Landing Page, automatic SEO URL parser, and crawled legacy SEO
  const [cmsPage, parsed, legacy] = await Promise.all([
    resolveLandingPageBySlug(section),
    Promise.resolve(parseSeoListingSlug(section)),
    Promise.resolve(findGurukulLegacySeo(section)),
  ]);
  const mainDirType = MAIN_DIR_TYPE_MAP[section.toLowerCase()];

  if (!cmsPage && !parsed && !legacy && !mainDirType) notFound();

  const lockedScope: Scope = { ...(parsed?.lockedScope ?? {}) };
  if (mainDirType && !lockedScope.type) {
    lockedScope.type = mainDirType;
  }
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

  const dirKind = (lockedScope.type as "Boarding School" | "Day School" | "Play School") || "Boarding School";
  const dirContent = getSchoolDirectoryContent(dirKind, lockedScope.city || lockedScope.state || "India");

  const breadcrumbLabel =
    cmsPage?.breadcrumbLabel ||
    cmsPage?.h1 ||
    legacy?.h1 ||
    parsed?.breadcrumbLabel ||
    dirContent.h1;
  const pageTitle = cmsPage?.h1 || legacy?.h1 || parsed?.h1 || dirContent.h1;
  const pageIntro = cmsPage?.introText || parsed?.introParagraph || legacy?.seo_description || dirContent.intro;
  const canonicalUrl = `${SITE_URL.replace(/\/+$/, "")}/${encodeURIComponent(section)}`;
  const jsonLd = buildGurukulListingJsonLd({
    canonicalUrl,
    title: cmsPage?.metaTitle || legacy?.seo_title || pageTitle,
    description: pageIntro,
    breadcrumbs: [
      { name: "Home", item: `${SITE_URL.replace(/\/+$/, "")}/home` },
      { name: breadcrumbLabel, item: canonicalUrl },
    ],
    schools: (initial?.schools || []) as unknown as JsonLdSchoolInput[],
    faqs: dirContent.faqs,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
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
    </>
  );
}
