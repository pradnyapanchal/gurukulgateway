import { notFound } from "next/navigation";
import { Suspense } from "react";
import SchoolListing from "@/components/schools/SchoolListing";
import {
  COLLECTIONS,
  type CollectionKey,
} from "@/components/home/collections";
import { browseSchools, type BrowseResult } from "@/lib/search";
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
  type FilterState,
} from "@/components/schools/filters";
import type { Scope } from "@/lib/scope";
import PageLoader from "@/components/ui/Loading";

export const dynamicParams = false;
export const generateStaticParams = () =>
  (Object.keys(COLLECTIONS) as CollectionKey[]).map((collection) => ({
    collection,
  }));

type Params = Promise<{ collection: string }>;
type Query = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v;

export default async function BrowseRoute({
  params,
  searchParams,
}: Readonly<{ params: Params; searchParams: Query }>) {
  const { collection } = await params;
  if (!(collection in COLLECTIONS)) notFound();
  const sp = await searchParams;
  const colKey = collection as CollectionKey;
  const meta = COLLECTIONS[colKey];

  const paramsObj = paramsFromRecord(sp);
  const f = stateFromParams(paramsObj);
  const page = Math.max(1, Number(paramsObj.get("page")) || 1);

  // Apply collection-specific defaults
  const groups: Record<string, readonly string[]> = { ...f.groups };
  let admissionsOpen = f.admissionsOpen;
  let sort = f.sort;

  if (colKey === "recommended" && !sp["open"]) {
    admissionsOpen = true;
  }
  if (colKey === "rankings" && !sp["sort"]) {
    sort = "rating";
  }
  if (colKey === "featured" && !sp["sort"]) {
    sort = "popularity";
  }

  // Build locked scope from the parameters passed to this collection
  // If the user arrived with pre-selected filters (e.g. from Budget, Gender, Category, Rankings, Board),
  // lock those selections on the listing page so the user stays in that scoped view.
  const lockedScope: Scope = {};
  const t = first(sp["type"]); if (t) lockedScope.type = t;
  const s = first(sp["state"]); if (s) lockedScope.state = s;
  const c = first(sp["city"]); if (c) lockedScope.city = c;
  const b = first(sp["board"]); if (b) lockedScope.board = b;
  const g = first(sp["gender"]); if (g) lockedScope.gender = g;

  const hasLocked = Object.keys(lockedScope).length > 0;

  // Ensure locked parameters are also included in the initial filter state
  if (lockedScope.type && !groups["type"]) groups["type"] = [lockedScope.type];
  if (lockedScope.state && !groups["state"]) groups["state"] = [lockedScope.state];
  if (lockedScope.city && !groups["city"]) groups["city"] = [lockedScope.city];
  if (lockedScope.board && !groups["board"]) groups["board"] = [lockedScope.board];
  if (lockedScope.gender && !groups["gender"]) groups["gender"] = [lockedScope.gender];

  const queryFilter: FilterState = {
    ...f,
    groups,
    admissionsOpen,
    sort,
  };

  const initialKey = apiQuery(queryFilter, { page, limit: 12 });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(
      apiQuery(queryFilter, { page, limit: 12, facets: true }),
    );
  } catch (error) {
    console.error("Could not load collection schools:", error);
  }

  return (
    <Suspense fallback={<PageLoader label="Loading schools" />}>
      <SchoolListing
        initial={initial}
        initialKey={initialKey}
        pageTitle={meta.title}
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: meta.title },
        ]}
        lockedScope={hasLocked ? lockedScope : undefined}
        isScoped={hasLocked}
      />
    </Suspense>
  );
}
