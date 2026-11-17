import { Suspense } from "react";
import PageLoader from "@/components/ui/Loading";
import type { Scope, ScopeSort } from "@/lib/scope";
import { scopeCrumbs, scopeSeo } from "@/lib/scope";
import { loadScope, type ScopeInfo } from "@/lib/scope.server";
import { SITE_URL } from "@/lib/seo";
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
  const crumbs = scopeCrumbs(locked).map((c) => ({
    label: c.name,
    href: c.href,
  }));

  const params = paramsFromRecord(rawSp);
  const f = stateFromParams(params);
  const groups: Record<string, readonly string[]> = { ...f.groups };
  if (locked.state) groups["state"] = [locked.state];
  if (locked.city) groups["city"] = [locked.city];
  if (locked.type) groups["type"] = [locked.type];
  if (locked.board) groups["board"] = [locked.board];
  if (locked.gender) groups["gender"] = [locked.gender];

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

  const initialKey = apiQuery(scopedFilter, { page, limit: PAGE_SIZE });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(scopedFilter, { page, limit: PAGE_SIZE, facets: true }),
    );
  } catch (error) {
    console.error("Could not load scoped schools from browse API:", error);
  }

  const subject = (locked.type ?? "school").toLowerCase();
  const pageIntro = `Choosing the best ${subject} is a big decision for any parent, especially as the definition of "best" varies by family needs. To help parents out, we have curated this verified directory of ${seo.h1.replace(/\s*\(\d+\)\s*$/, "")}, evaluated on academic excellence, infrastructure, safety, verified fees, parent ratings, and reviews. Scroll down to compare schools, inspect fee structures, read authentic parent reviews, and connect directly with schools via GurukulGateway.`;

  return (
    <Suspense fallback={<PageLoader label="Searching schools" />}>
      <SchoolListing
        initial={initial}
        initialKey={initialKey}
        lockedScope={locked}
        pageTitle={seo.h1}
        pageIntro={pageIntro}
        seoTitle={seo.h1.replace(/\s*\(\d+\)\s*$/, "")}
        breadcrumbs={crumbs}
        isScoped={true}
      />
    </Suspense>
  );
}
