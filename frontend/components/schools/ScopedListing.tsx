import { Suspense } from "react";
import PageLoader from "@/components/ui/Loading";
import type { Scope, ScopeSort } from "@/lib/scope";
import { scopeCrumbs, scopePath, scopeSeo } from "@/lib/scope";
import { loadScope, type ScopeInfo } from "@/lib/scope.server";
import { resolveLandingPageBySlug } from "@/lib/landing-cms";
import { SITE_URL } from "@/lib/seo";
import {
  buildGurukulListingJsonLd,
  getSchoolDirectoryContent,
  type JsonLdSchoolInput,
} from "@/lib/gurukul-seo-helpers";
import { browseSchools, type BrowseResult } from "@/lib/search";
import SchoolListing from "./SchoolListing";
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
  type FilterState,
} from "./filters";

const PAGE_SIZE = 12;

export default async function ScopedListing({
  scope,
  page,
  sort,
  info: preloaded,
  searchParams: rawSp = {},
}: Readonly<{
  scope: Scope;
  page: number;
  sort: ScopeSort;
  info?: ScopeInfo | undefined;
  searchParams?: Record<string, string | string[] | undefined>;
}>) {
  const info = preloaded ?? (await loadScope(scope));
  const locked = info.scope;
  const seo = scopeSeo(locked, info.total, SITE_URL);
  const canonicalPath = (scopePath(locked) || "").replace(/^\/+/, "");
  const cmsPage = canonicalPath
    ? await resolveLandingPageBySlug(canonicalPath)
    : null;
  const lockedSchoolIds =
    cmsPage?.selectedSchoolIds && cmsPage.selectedSchoolIds.length > 0
      ? cmsPage.selectedSchoolIds
      : undefined;
  const crumbs = scopeCrumbs(locked).map((c) => ({
    label: c.name,
    href: c.href,
  }));

  const params = paramsFromRecord(rawSp);
  const f = stateFromParams(params);
  const groups: Record<string, readonly string[]> = { ...f.groups };
  if (!lockedSchoolIds) {
    if (locked.state) groups["state"] = [locked.state];
    if (locked.city) groups["city"] = [locked.city];
    if (locked.type) groups["type"] = [locked.type];
    if (locked.board) groups["board"] = [locked.board];
    if (locked.gender) groups["gender"] = [locked.gender];
  }

  const sortVal: FilterState["sort"] =
    f.sort ? f.sort
    : sort === "fee-low" ? "fee-low"
    : sort === "rating" ? "rating"
    : "";

  const scopedFilter = {
    ...f,
    groups,
    sort: sortVal,
  };

  const initialKey = apiQuery(scopedFilter, {
    page,
    limit: PAGE_SIZE,
    fixedIds: lockedSchoolIds,
  });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(scopedFilter, {
        page,
        limit: PAGE_SIZE,
        facets: true,
        fixedIds: lockedSchoolIds,
      }),
    );
  } catch (error) {
    console.error("Could not load scoped schools from browse API:", error);
  }

  const subject = (locked.type ?? "school").toLowerCase();
  const defaultIntro = `Choosing the best ${subject} is a big decision for any parent, especially as the definition of "best" varies by family needs. To help parents out, we have curated this verified directory of ${seo.h1.replace(/\s*\(\d+\)\s*$/, "")}, evaluated on academic excellence, infrastructure, safety, verified fees, parent ratings, and reviews. Scroll down to compare schools, inspect fee structures, read authentic parent reviews, and connect directly with schools via GurukulGateway.`;

  const dirKind = (locked.type as "Boarding School" | "Day School" | "Play School") || "Boarding School";
  const dirContent = getSchoolDirectoryContent(dirKind, locked.city || locked.state || "India");
  const jsonLd = buildGurukulListingJsonLd({
    canonicalUrl: seo.canonical,
    title: cmsPage?.metaTitle || seo.title,
    description: cmsPage?.metaDescription || seo.description,
    breadcrumbs: crumbs.map((c) => ({
      name: c.label,
      ...(c.href ? { item: `${SITE_URL.replace(/\/+$/, "")}${c.href}` } : {}),
    })),
    schools: (initial?.schools || []) as unknown as JsonLdSchoolInput[],
    faqs: dirContent.faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <Suspense fallback={<PageLoader label="Searching schools" />}>
        <SchoolListing
          initial={initial}
          initialKey={initialKey}
          lockedScope={lockedSchoolIds ? undefined : locked}
          lockedSchoolIds={lockedSchoolIds}
          cmsContent={cmsPage}
          pageTitle={cmsPage?.h1 || seo.h1}
          pageIntro={cmsPage?.introText || defaultIntro}
          seoTitle={cmsPage?.breadcrumbLabel || seo.h1.replace(/\s*\(\d+\)\s*$/, "")}
          breadcrumbs={crumbs}
          isScoped={true}
          nearestScopes={info.nearest_scopes}
        />
      </Suspense>
    </>
  );
}
