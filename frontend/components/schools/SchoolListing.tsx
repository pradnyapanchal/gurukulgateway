"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SmartSearch, { type SearchPick } from "@/components/search/SmartSearch";
import { browseSchools, type BrowseResult, type Facets } from "@/lib/search";
import type { Scope } from "@/lib/scope";
import { buildScopedUrl } from "@/lib/scope";
import type { NearestScope } from "@/lib/scope.server";
import { DATA_UPDATED } from "./data";
import FilterSidebar from "./FilterSidebar";
import {
  addressQuery,
  apiQuery,
  emptyState,
  facetKey,
  FEE_BUCKETS,
  GROUPS,
  SORT_OPTIONS,
  stateFromParams,
  UNDER_6K,
  type FilterState,
  type SortKey,
} from "./filters";
import ListingCard from "./ListingCard";
import FeaturedListingCarousel from "./FeaturedListingCarousel";
import Pagination from "./Pagination";
import DirectorySeoContent from "./DirectorySeoContent";
import ListingGuideCard from "./ListingGuideCard";
import { useSiteBrand } from "@/components/home/SiteBrandContext";
import SmartBackButton from "@/components/ui/SmartBackButton";
import CategoryContactBar from "@/components/common/CategoryContactBar";
import {
  applyGuideSectionVars,
  fetchListingGuideConfig,
  getDefaultTopGuideSections,
  invalidateListingGuideCache,
  resolveEffectiveGuideConfig,
  resolveGGCategory,
  type ListingGuideConfig,
} from "@/lib/listing-guide-defaults";
import type { DynamicLandingPage } from "@/lib/landing-cms";
import { parentApi } from "@/lib/parent-api";
import { getSavedSnapshot } from "@/components/common/SaveShareButtons";

interface Props {
  /** First page, loaded on the server (so the page is not empty before the browser asks again). */
  initial: BrowseResult | null;
  /** The backend query that `initial` answers. */
  initialKey: string;
  /** Pre-selected scope filters that are locked on scoped pages (e.g. { state: 'Tamil Nadu', type: 'Boarding School' }). */
  lockedScope?: Scope | undefined;
  /** Explicit school IDs chosen by Super Admin for a curated dynamic landing page. */
  lockedSchoolIds?: readonly number[] | undefined;
  /** Optional DB-saved custom landing page content (overrides SEO sections, FAQs & author). */
  cmsContent?: DynamicLandingPage | null | undefined;
  /** Optional pre-applied fee cap (e.g. '300000' for low-fee SEO URLs). */
  lockedFeeTo?: string | undefined;
  /** Optional pre-applied international flag for international SEO URLs. */
  lockedInternational?: boolean | undefined;
  /** Whether this SEO URL specifically targets low-fee / affordable schools. */
  lowFees?: boolean | undefined;
  /** Optional default sort order (e.g. 'fee-low' on low-fee URLs). */
  defaultSort?: SortKey | "" | undefined;
  /** Custom H1 title for scoped pages (e.g. "Best Boarding Schools in India with Low Fees 2027-28"). */
  pageTitle?: string | undefined;
  /** Short editorial intro displayed immediately below the H1 (Ezyschooling-style). */
  pageIntro?: string | undefined;
  /** Clean title label used for headings in the SEO guide & reviews section below the cards. */
  seoTitle?: string | undefined;
  /** Custom breadcrumbs for scoped pages. */
  breadcrumbs?: Array<{ label: string; href?: string | undefined }> | undefined;
  /** Whether this is a scoped listing (lock system active) or general search (no lock system). */
  isScoped?: boolean | undefined;
  /** Hide the Featured Schools carousel (e.g. on /browse/featured where all cards are already featured). */
  hideFeaturedCarousel?: boolean | undefined;
  /** Helpful nearby scope links when a locked scope currently has 0 schools. */
  nearestScopes?: readonly NearestScope[] | undefined;
}

const MAX_COMPARE = 3;
const PAGE_SIZE = 12;

function Skeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      {[0, 1, 2, 3].map((k) => (
        <div
          key={k}
          className="h-[260px] animate-pulse rounded-2xl border border-slate-200 bg-white"
        />
      ))}
    </div>
  );
}

export default function SchoolListing({
  initial,
  initialKey,
  lockedScope,
  lockedSchoolIds,
  cmsContent = null,
  lockedFeeTo,
  lockedInternational = false,
  lowFees = false,
  defaultSort = "",
  pageTitle,
  pageIntro,
  seoTitle,
  breadcrumbs,
  isScoped = false,
  hideFeaturedCarousel = false,
  nearestScopes = [],
}: Readonly<Props>) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const spText = sp.toString();

  const [savedIds, setSavedIds] = useState<readonly number[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [compared, setCompared] = useState<readonly number[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState("");
  const [retry, setRetry] = useState(0);
  const ctxBrand = useSiteBrand();
  const [guideCfg, setGuideCfg] = useState<ListingGuideConfig | null>(() => {
    const g = ctxBrand?.listingGuideConfig;
    return g && typeof g === "object" ? (g as unknown as ListingGuideConfig) : null;
  });

  useEffect(() => {
    const loadGuide = (bust = false) => {
      if (bust) invalidateListingGuideCache();
      void fetchListingGuideConfig(bust).then((d) => {
        if (d) setGuideCfg(d);
      });
    };
    loadGuide(false);
    let ch: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        ch = new BroadcastChannel("gg_listing_guide_sync");
        ch.onmessage = () => loadGuide(true);
      }
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === "gg_listing_guide_ts") loadGuide(true);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      ch?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    getSavedSnapshot()
      .then((snap) => {
        if (alive && snap.authenticated) {
          setSavedIds(Array.from(snap.bySchool.keys()));
        }
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, []);

  // Everything the visitor chose is in the address bar + locked scope.
  const f: FilterState = useMemo(() => {
    const fromParams = stateFromParams(new URLSearchParams(spText));
    const mergedGroups: Record<string, readonly string[]> = {
      ...fromParams.groups,
    };
    if (lockedScope) {
      for (const [k, v] of Object.entries(lockedScope)) {
        if (v) mergedGroups[k] = [v];
      }
    }
    return {
      ...fromParams,
      groups: mergedGroups,
      feeTo: fromParams.feeTo || lockedFeeTo || "",
      international: fromParams.international || lockedInternational,
      sort: fromParams.sort || defaultSort || "",
      saved: savedOnly,
    };
  }, [spText, savedOnly, lockedScope, lockedFeeTo, lockedInternational, defaultSort]);

  const page = Math.max(1, Number(sp.get("page")) || 1);
  const key = apiQuery(f, { page, limit: PAGE_SIZE, savedIds, fixedIds: lockedSchoolIds });
  const fKey = facetKey(f);

  const [data, setData] = useState<BrowseResult | null>(initial);
  const [facets, setFacets] = useState<Facets | null>(initial?.facets ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const facetsFor = useRef<string | null>(initial?.facets ? fKey : null);
  const usedInitial = useRef(false);

  // Ask the backend for the page that the address bar describes.
  useEffect(() => {
    if (!usedInitial.current) {
      usedInitial.current = true;
      if (initial && key === initialKey && retry === 0) return undefined;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    const needFacets = facetsFor.current !== fKey;
    browseSchools(
      apiQuery(f, { page, limit: PAGE_SIZE, savedIds, fixedIds: lockedSchoolIds, facets: needFacets }),
      ctrl.signal,
    )
      .then((r) => {
        setData(r);
        if (r.facets) {
          setFacets(r.facets);
          facetsFor.current = fKey;
        }
        setLoading(false);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name === "AbortError") return;
        setError("We could not load schools right now. Please try again.");
        setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, retry]);

  const go = useCallback(
    (next: FilterState, nextPage = 1, mode: "replace" | "push" = "replace") => {
      // Ensure locked scope remains intact in groups
      const mergedGroups: Record<string, readonly string[]> = {
        ...next.groups,
      };
      if (lockedScope) {
        for (const [k, v] of Object.entries(lockedScope)) {
          if (v) mergedGroups[k] = [v];
        }
      }
      const stateToApply = { ...next, groups: mergedGroups };

      const qs = addressQuery(stateToApply, nextPage).toString();
      const base = pathname || (isScoped ? "/schools-in" : "/explore-schools");
      router[mode](qs ? `${base}?${qs}` : base, { scroll: false });
    },
    [router, pathname, lockedScope, isScoped],
  );

  const patch = (p: Partial<FilterState>) => {
    if ("saved" in p) setSavedOnly(!!p.saved);
    const { saved: _saved, ...rest } = p;
    void _saved;
    go({ ...f, ...rest });
  };

  const toggleOption = (groupId: string, value: string) => {
    // If this group is locked, do not allow changes
    if (lockedScope && lockedScope[groupId as keyof Scope]) {
      return;
    }
    const current = f.groups[groupId] ?? [];
    const isSingleSelect = groupId === "state" || groupId === "city";
    const next = isSingleSelect
      ? current.includes(value)
        ? []
        : [value]
      : current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
    go({ ...f, groups: { ...f.groups, [groupId]: next } });
  };

  const reset = () => {
    setSavedOnly(false);
    if (lockedScope && Object.keys(lockedScope).length > 0) {
      const lockedGroups: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(lockedScope)) {
        if (v) lockedGroups[k] = [v];
      }
      go({ ...emptyState(), groups: lockedGroups });
    } else {
      go(emptyState());
    }
  };

  const say = (message: string) => setToast(message);

  const onPick = (pick: SearchPick) => {
    if (pick.type === "school") {
      router.push(`/schools/${encodeURIComponent(pick.slug)}`);
      return;
    }
    setSavedOnly(false);
    if (pick.type === "text") {
      go({ ...emptyState(), q: pick.q });
      return;
    }
    const groups: Record<string, string[]> = {};
    for (const k of ["state", "city", "area", "board", "type"]) {
      if (lockedScope && lockedScope[k as keyof Scope]) {
        groups[k] = [lockedScope[k as keyof Scope]!];
      } else if (pick.params[k]) {
        groups[k] = [pick.params[k]];
      }
    }
    go({ ...emptyState(), groups });
  };

  const goPage = (p: number) => {
    go(f, p, "push");
    document
      .getElementById("results-top")
      ?.scrollIntoView({ behavior: "auto", block: "start" });
  };

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Clean overflow on mount
  useEffect(() => {
    document.body.style.removeProperty("overflow");
    const t = window.setTimeout(
      () => document.body.style.removeProperty("overflow"),
      0,
    );
    return () => window.clearTimeout(t);
  }, []);

  // Lock page scroll while the mobile filter drawer is open; Escape closes it.
  useEffect(() => {
    if (!drawer) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const total = data?.total ?? 0;
  const schools = data?.schools ?? [];
  const info = data?.search;

  // Quick filter chips under the search bar (counts come from backend).
  const board = (v: string) =>
    facets?.groups["board"]?.find(([name]) => name === v)?.[1] ?? 0;
  const gender = (v: string) =>
    facets?.groups["gender"]?.find(([name]) => name === v)?.[1] ?? 0;
  const has = !!facets;
  const quick: {
    label: string;
    count: number | null;
    active: boolean;
    toggle: () => void;
  }[] = [
    {
      label: "Admission open",
      count: has ? facets.flags.admissionsOpen : null,
      active: f.admissionsOpen,
      toggle: () => patch({ admissionsOpen: !f.admissionsOpen }),
    },
    {
      label: "Under ₹6K",
      count: has ? facets.flags.under6k : null,
      active: f.feeBucket === "under-6k",
      toggle: () =>
        patch({
          feeBucket: f.feeBucket === "under-6k" ? null : "under-6k",
          feeFrom: "",
          feeTo: "",
        }),
    },
    {
      label: "CBSE",
      count: has ? board("CBSE") : null,
      active: (f.groups["board"] ?? []).includes("CBSE"),
      toggle: () => toggleOption("board", "CBSE"),
    },
    {
      label: "International",
      count: has ? facets.flags.international : null,
      active: f.international,
      toggle: () => patch({ international: !f.international }),
    },
    {
      label: "4★ & above",
      count: has ? facets.flags.rating4 : null,
      active: f.minRating === 4,
      toggle: () => patch({ minRating: f.minRating === 4 ? null : 4 }),
    },
    {
      label: "Girls only",
      count: has ? gender("Girls") : null,
      active: (f.groups["gender"] ?? []).includes("Girls"),
      toggle: () => toggleOption("gender", "Girls"),
    },
    {
      label: "Saved",
      count: savedIds.length,
      active: f.saved,
      toggle: () => patch({ saved: !f.saved }),
    },
  ];

  // Chips that show what is applied. Locked filters get special locked treatment without an 'X' button.
  const applied: {
    key: string;
    label: string;
    isLocked?: boolean | undefined;
    remove?: (() => void) | undefined;
  }[] = [];

  if (f.q)
    applied.push({
      key: "q",
      label: `Search: ${f.q}`,
      remove: () => patch({ q: "" }),
    });

  for (const g of GROUPS) {
    const isLockedGroup = Boolean(
      lockedScope && lockedScope[g.id as keyof Scope],
    );
    const lockedVal = lockedScope?.[g.id as keyof Scope];
    for (const v of f.groups[g.id] ?? []) {
      const isThisLocked =
        isLockedGroup &&
        Boolean(lockedVal && lockedVal.toLowerCase() === v.toLowerCase());
      applied.push({
        key: `${g.id}-${v}`,
        label: `${g.title}: ${v}`,
        isLocked: isThisLocked,
        remove: isThisLocked ? undefined : () => toggleOption(g.id, v),
      });
    }
  }

  if (f.international)
    applied.push({
      key: "intl",
      label: "International Schools",
      remove: () => patch({ international: false }),
    });
  if (f.admissionsOpen)
    applied.push({
      key: "open",
      label: "Admission open",
      remove: () => patch({ admissionsOpen: false }),
    });
  if (f.saved)
    applied.push({
      key: "saved",
      label: "Saved",
      remove: () => patch({ saved: false }),
    });
  if (f.minRating !== null)
    applied.push({
      key: "rating",
      label: `Rating: ${f.minRating}+`,
      remove: () => patch({ minRating: null }),
    });
  if (f.feeBucket)
    applied.push({
      key: "fee",
      label: `Monthly fee: ${[...FEE_BUCKETS, UNDER_6K].find((b) => b.key === f.feeBucket)?.label ?? ""}`,
      remove: () => patch({ feeBucket: null }),
    });
  if (f.feeFrom !== "" || f.feeTo !== "")
    applied.push({
      key: "range",
      label: `Fee: ${f.feeFrom || 0} to ${f.feeTo || "any"}`,
      remove: () => patch({ feeFrom: "", feeTo: "" }),
    });

  const toggleSaved = async (id: number) => {
    try {
      const isSaved = savedIds.includes(id);
      if (isSaved) {
        setSavedIds((prev) => prev.filter((x) => x !== id));
        const res = await parentApi.getSaved().catch(() => null);
        const match = res?.data?.saved?.find((s) => s.schoolId === id);
        if (match) await parentApi.removeSaved(match.id);
        say("School removed from your saved list");
      } else {
        await parentApi.saveSchool(id);
        setSavedIds((prev) => [...prev, id]);
        say("School saved to your portal shortlist!");
      }
    } catch {
      const nextUrl = typeof window !== 'undefined' ? window.location.pathname : '/explore-schools';
      if (confirm('Please log in to save schools to your shortlist in the Student & Parent portal.\n\nWould you like to log in now?')) {
        router.push(`/login?next=${encodeURIComponent(nextUrl)}`);
      }
    }
  };

  const toggleCompare = (id: number) =>
    setCompared((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) {
        say(`You can compare up to ${MAX_COMPARE} schools.`);
        return prev;
      }
      return [...prev, id];
    });

  const sortValue: SortKey = f.sort || (f.q ? "relevance" : "popularity");
  const sortOptions = SORT_OPTIONS.filter((o) => o.key !== "relevance" || f.q);

  return (
    <div className="bg-[#f7f8fc] pb-16 min-h-screen">
      <div className="container-x">
        {/* Inline Back + Breadcrumb + Top-Right Contact Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 pt-5">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs sm:text-[0.85rem]"
          >
            <SmartBackButton fallbackHref="/home" />
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            {breadcrumbs && breadcrumbs.length > 0 ? (
              breadcrumbs.map((crumb, idx) => (
                <span key={`${crumb.label}-${idx}`} className="flex items-center gap-2">
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="text-slate-700 hover:text-[#3441d6] hover:underline"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-slate-800">
                      {crumb.label}
                    </span>
                  )}
                  {idx < breadcrumbs.length - 1 && (
                    <span className="text-slate-500" aria-hidden="true">
                      ›
                    </span>
                  )}
                </span>
              ))
            ) : (
              <span className="font-semibold text-slate-700">
                Search results
              </span>
            )}
          </nav>
          <div className="shrink-0">
            <CategoryContactBar
              category={(lockedScope?.type || f.groups.type?.[0] || "boarding").toLowerCase()}
              state={lockedScope?.state || f.groups.state?.[0] || ""}
              city={lockedScope?.city || f.groups.city?.[0] || ""}
              placement="listing"
            />
          </div>
        </div>

        <div className="mt-6 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#1d4ed8]">
            <span>{(lockedScope?.type || f.groups.type?.[0] || "Schools").toUpperCase()} DIRECTORY</span>
            {total > 0 && <span>• {total.toLocaleString("en-IN")} LISTED</span>}
          </div>
          <h1 className="mt-3 font-serif text-[clamp(1.7rem,1.25rem+1.6vw,2.45rem)] font-bold leading-tight tracking-tight text-[#0e1f4d]">
            {pageTitle || "Schools that fit your child"}
          </h1>
          <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-gradient-to-r from-[#f4c430] via-[#1d4ed8] to-[#0e1f4d]" />
        </div>
        {(() => {
          const gCat = resolveGGCategory(lockedScope?.type || f.groups.type?.[0] || "");
          const gCity = lockedScope?.city || f.groups.city?.[0] || "";
          const gState = lockedScope?.state || f.groups.state?.[0] || "";
          const gLoc = gCity || gState || "India";
          const resolved = resolveEffectiveGuideConfig(guideCfg, gCat, pathname, gCity, gState);
          const customTop =
            resolved.pageOverride?.top_sections && resolved.pageOverride.top_sections.length > 0
              ? resolved.pageOverride.top_sections
              : resolved.catCfg?.top_sections;
          const rawTopSections =
            Array.isArray(customTop) && customTop.length > 0
              ? customTop
              : getDefaultTopGuideSections(gCat, gLoc, resolved.phone, pageIntro, gState || gLoc, resolved.vars.session);
          const topSections = applyGuideSectionVars(rawTopSections, resolved.vars);
          return (
            <div className="mt-4">
              <ListingGuideCard
                id="gg-listing-guide"
                badgeText={`${resolved.vars.category.toUpperCase()} GUIDE · ${gLoc.toUpperCase()}`}
                sections={topSections}
                helplinePhone={resolved.phone}
                alignment={guideCfg?.alignment || "left"}
                spacing={guideCfg?.spacing || "normal"}
                pointerStyle={guideCfg?.pointer_style || "disc"}
                cardTheme={guideCfg?.card_theme || "light"}
                footerRightText={`${total.toLocaleString("en-IN")} ${total === 1 ? "school" : "schools"} found · Page ${data?.page || 1} of ${data?.pages || 1}`}
              />
            </div>
          );
        })()}
        <p
          id="results-top"
          className="mt-2.5 scroll-mt-28 text-[0.903rem] text-slate-600"
          aria-live="polite"
        >
          <b className="text-[#0e1f4d]">{total}</b>{" "}
          {total === 1 ? "school" : "schools"} found
          <span className="text-[0.828rem] text-slate-600">
            {" "}
            · updated {DATA_UPDATED}
          </span>
        </p>
        <CategoryContactBar
          category={(lockedScope?.type || f.groups.type?.[0] || "boarding").toLowerCase()}
          state={lockedScope?.state || f.groups.state?.[0] || ""}
          city={lockedScope?.city || f.groups.city?.[0] || ""}
          placement="mobile_sticky"
        />

        {/* Featured Schools Showcase Carousel */}
        <FeaturedListingCarousel
          type={lockedScope?.type || f.groups.type?.[0] || ""}
          state={lockedScope?.state || f.groups.state?.[0] || ""}
          city={lockedScope?.city || f.groups.city?.[0] || ""}
          board={lockedScope?.board || f.groups.board?.[0] || ""}
          hide={hideFeaturedCarousel || f.partner}
        />

        {/* Search and sort */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <SmartSearch
              variant="listing"
              initialValue={f.q}
              placeholder={
                lockedScope ?
                  `Search in ${pageTitle ?? "selected scope"}...`
                : "Search school, locality, city or state - in any language"
              }
              onPick={onPick}
            />
          </div>
          <select
            aria-label="Sort schools"
            value={sortValue}
            onChange={(e) => patch({ sort: e.target.value as SortKey })}
            className="h-11 sm:h-[54px] w-full shrink-0 cursor-pointer rounded-2xl border border-slate-200 bg-white px-4 sm:px-5 text-[0.86rem] text-[#0e1f4d] outline-hidden focus:border-[#3441d6] sm:w-[274px]"
          >
            {sortOptions.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* What the search understood */}
        {f.q && info && (info.didYouMean || info.interpreted) && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[0.84rem] text-amber-900">
            {info.detected.script !== "Latin" && (
              <>
                Detected <b>{info.detected.language}</b>.{" "}
              </>
            )}
            Showing results for <b>{info.didYouMean ?? info.interpreted}</b>
            <span className="text-amber-800/80"> · you typed “{f.q}”</span>
          </p>
        )}

        {/* Quick chips */}
        <div className="mt-5 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
          {quick.map((c) => {
            const disabled = c.count === 0 && !c.active;
            return (
              <button
                key={c.label}
                type="button"
                disabled={disabled}
                aria-pressed={c.active}
                onClick={c.toggle}
                className={`flex shrink-0 items-center gap-3 rounded-full border px-5 py-3 text-[0.874rem] font-semibold transition duration-200 active:scale-95 cursor-pointer ${
                  c.active ? "border-[#3441d6] bg-[#eef0ff] text-[#3441d6]"
                  : disabled ?
                    "cursor-not-allowed border-slate-200 bg-white/60 text-slate-400"
                  : "border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6] hover:text-[#3441d6]"
                }`}
              >
                {c.label}
                {c.count !== null && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[0.78rem] font-medium tabular-nums ${c.active ? "bg-white text-[#3441d6]" : "bg-slate-100 text-slate-700"}`}
                  >
                    {c.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Applied filters */}
        {applied.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2.5 items-center">
            {applied.map((a) =>
              a.isLocked ? (
                <span
                  key={a.key}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-[0.828rem] font-semibold text-amber-900 shadow-xs"
                  title="Selection locked for this page"
                >
                  <span className="text-[0.75rem]" aria-hidden="true">
                    🔒
                  </span>
                  <span>{a.label}</span>
                  <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-amber-950">
                    Locked
                  </span>
                </span>
              ) : (
                <span
                  key={a.key}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#c9d0ff] bg-[#eef0ff] px-3 py-1.5 text-[0.828rem] font-semibold text-[#2f3fc4]"
                >
                  {a.label}
                  {a.remove && (
                    <button
                      type="button"
                      onClick={a.remove}
                      aria-label={`Remove ${a.label}`}
                      className="text-[0.903rem] leading-none transition hover:text-rose-600 cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </span>
              ),
            )}
          </div>
        )}

        {/* Mobile: open the filters */}
        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-[0.874rem] font-semibold text-[#0e1f4d] lg:hidden cursor-pointer"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
          </svg>
          Filters{applied.length > 0 ? ` (${applied.length})` : ""}
        </button>

        {/* Filters + results */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[334px_1fr]">
          <div
            className={`fixed inset-0 z-50 bg-[#050d26]/55 transition-opacity duration-300 lg:hidden ${drawer ? "opacity-100" : "pointer-events-none opacity-0"}`}
            onClick={() => setDrawer(false)}
            aria-hidden="true"
          />
          {!drawer && (
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label="Open filters"
              className="fixed bottom-4 left-3 z-40 flex items-center gap-1.5 rounded-full bg-[#3441d6] py-2.5 px-4 text-[0.78rem] font-semibold text-white shadow-lg shadow-indigo-900/25 transition active:scale-95 lg:hidden cursor-pointer"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
              </svg>
              Filters{applied.length > 0 ? ` (${applied.length})` : ""}
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                aria-hidden="true"
              >
                <path
                  d="m9 6 6 6-6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
          <aside
            aria-label="Filters"
            className={`fixed inset-y-0 left-0 z-60 w-[86vw] max-w-[360px] overflow-y-auto bg-[#f7f8fc] p-3 shadow-2xl transition-[transform,visibility] duration-300 ease-out ${drawer ? "visible translate-x-0" : "invisible -translate-x-full"} lg:visible lg:sticky lg:bottom-auto lg:left-auto lg:top-[calc(var(--header-h,4.5rem)+1rem)] lg:z-auto lg:max-h-[calc(100dvh-var(--header-h,4.5rem)-2rem)] lg:w-auto lg:max-w-none lg:translate-x-0 lg:overscroll-contain lg:bg-transparent lg:p-0 lg:shadow-none lg:[scrollbar-width:thin]`}
          >
            <button
              type="button"
              onClick={() => setDrawer(false)}
              className="mb-3 flex w-full items-center justify-center rounded-xl bg-[#3441d6] py-2.5 text-[0.82rem] font-semibold text-white lg:hidden cursor-pointer"
            >
              Show {total} {total === 1 ? "school" : "schools"}
            </button>
            <FilterSidebar
              state={f}
              facets={facets}
              onToggleOption={toggleOption}
              onChange={patch}
              onReset={reset}
              lockedScope={lockedScope}
            />
          </aside>

          <section
            aria-label="School results"
            aria-busy={loading}
            className="min-w-0 space-y-5"
          >
            {error ?
              <div className="grid place-items-center rounded-2xl border border-slate-200 bg-white px-6 py-20 text-center">
                <p className="text-[0.989rem] font-bold text-[#0e1f4d]">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => setRetry((n) => n + 1)}
                  className="mt-5 rounded-lg bg-[#3441d6] px-6 py-3 text-[0.874rem] font-semibold text-white transition hover:bg-[#2a35b8] active:scale-95 cursor-pointer"
                >
                  Try again
                </button>
              </div>
            : !data ?
              <Skeleton />
            : schools.length === 0 && !loading ?
              <div className="grid place-items-center rounded-2xl border border-slate-200 bg-white px-6 py-20 text-center">
                <p className="text-[0.989rem] font-bold text-[#0e1f4d]">
                  {f.q ?
                    `No schools found for “${f.q}”`
                  : "No schools match these filters"}
                </p>
                <p className="mt-2 max-w-md text-[0.874rem] text-slate-500">
                  Try removing a filter, checking the spelling, or searching by
                  locality, city or state.
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-5 rounded-lg bg-[#3441d6] px-6 py-3 text-[0.874rem] font-semibold text-white transition hover:bg-[#2a35b8] active:scale-95 cursor-pointer"
                >
                  {lockedScope ? "Reset filters" : "Reset all filters"}
                </button>
                {nearestScopes.length > 0 && (
                  <div className="mt-6 w-full max-w-lg border-t border-slate-100 pt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Explore nearby options
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {nearestScopes.map((ns) => (
                        <Link
                          key={ns.query}
                          href={buildScopedUrl(ns.scope)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/70 px-3.5 py-1.5 text-xs font-semibold text-[#1d4ed8] transition hover:bg-[#1d4ed8] hover:text-white"
                        >
                          <span>{ns.label}</span>
                          <span className="opacity-80">({ns.total})</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            : <div
                className={`space-y-5 transition-opacity duration-200 ${loading ? "opacity-50" : "opacity-100"}`}
              >
                {schools.map((s) => (
                  <ListingCard
                    key={s.id}
                    school={s}
                    saved={savedIds.includes(s.id)}
                    compared={compared.includes(s.id)}
                    onSave={() => toggleSaved(s.id)}
                    onCompare={() => toggleCompare(s.id)}
                  />
                ))}
                <Pagination
                  page={data.page}
                  pages={data.pages}
                  total={data.total}
                  limit={data.limit}
                  onPage={goPage}
                />
              </div>
            }
          </section>
        </div>

        {/* Ezyschooling-style Rich Informational, Fee Tables, FAQs & Real Matching Parent Reviews */}
        <DirectorySeoContent
          type={lockedScope?.type || f.groups["type"]?.[0] || ""}
          city={lockedScope?.city || f.groups["city"]?.[0] || sp.get("location") || ""}
          state={lockedScope?.state || f.groups["state"]?.[0] || ""}
          board={lockedScope?.board || f.groups["board"]?.[0] || ""}
          gender={lockedScope?.gender || f.groups["gender"]?.[0] || ""}
          feeTo={f.feeTo || lockedFeeTo || ""}
          international={f.international || lockedInternational}
          lowFees={lowFees || Boolean(f.feeTo && Number(f.feeTo) <= 300000)}
          seoTitle={seoTitle}
          count={data?.total ?? 0}
          selectedSchoolIds={lockedSchoolIds}
          cmsContent={cmsContent}
          schools={schools}
        />
      </div>

      {/* Compare bar and toast */}
      {compared.length > 0 && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between gap-4 rounded-2xl bg-[#0b1f4d] px-5 py-3 text-white shadow-[0_18px_40px_rgba(5,13,38,.4)] sm:bottom-6">
          <span className="text-[0.828rem]">
            <b>{compared.length}</b> of {MAX_COMPARE} selected to compare
          </span>
          <span className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCompared([])}
              className="text-[0.782rem] text-white/70 hover:text-white cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                const idsQuery = compared.join(',')
                router.push(`/compare?ids=${idsQuery}`)
              }}
              className="rounded-lg bg-[#f5c542] px-4 py-2 text-[0.782rem] font-bold text-[#0e1a3d] transition active:scale-95 cursor-pointer hover:bg-[#eab308]"
            >
              Compare →
            </button>
          </span>
        </div>
      )}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 animate-dropdown rounded-xl bg-[#0b1f4d] px-5 py-3 text-[0.828rem] font-medium text-white shadow-xl sm:bottom-8"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
