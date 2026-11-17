// import type { ListedSchool } from './types'

// export type SortKey = 'popularity' | 'rating' | 'fee-low' | 'fee-high' | 'name'

// export const SORT_OPTIONS: readonly { key: SortKey; label: string }[] = [
//   { key: 'popularity', label: 'Sort by - Popularity' },
//   { key: 'rating', label: 'Sort by - Rating' },
//   { key: 'fee-low', label: 'Sort by - Fee: low to high' },
//   { key: 'fee-high', label: 'Sort by - Fee: high to low' },
//   { key: 'name', label: 'Sort by - Name A-Z' },
// ]

// /** Fee ranges in rupees. */
// export const FEE_BUCKETS: readonly { key: string; label: string; min: number; max: number }[] = [
//   { key: 'below-3000', label: 'Below 3,000', min: 0, max: 2999 },
//   { key: '3000-6000', label: '3,000 to 6,000', min: 3000, max: 6000 },
//   { key: '6001-10000', label: '6,001 to 10,000', min: 6001, max: 10000 },
//   { key: '10001-15000', label: '10,001 to 15,000', min: 10001, max: 15000 },
//   { key: 'above-15000', label: 'More than 15,000', min: 15001, max: Number.POSITIVE_INFINITY },
// ]

// /** The "Under ₹6K" quick chip is a fee range too, but it has no radio in the sidebar. */
// export const UNDER_6K = { key: 'under-6k', label: 'Under ₹6K', min: 0, max: 6000 } as const

// export const RATING_OPTIONS: readonly { value: number; label: string }[] = [
//   { value: 4.5, label: '4.5 & above' },
//   { value: 4, label: '4 & above' },
//   { value: 3, label: '3 & above' },
// ]

// /** A checkbox group in the sidebar. `values` lists which options a school belongs to. */
// export interface GroupDef {
//   readonly id: string
//   readonly title: string
//   readonly open: boolean
//   readonly values: (s: ListedSchool) => readonly string[]
// }

// export const GROUPS: readonly GroupDef[] = [
//   { id: 'state', title: 'State', open: true, values: (s) => [s.state] },
//   { id: 'area', title: 'Popular Area', open: false, values: (s) => [s.area] },
//   { id: 'city', title: 'City', open: true, values: (s) => [s.city] },
//   { id: 'class', title: 'Class', open: false, values: (s) => [s.classes] },
//   { id: 'gender', title: 'Gender', open: true, values: (s) => [s.gender] },
//   { id: 'session', title: 'Beginning / Closing', open: false, values: (s) => [s.session] },
//   { id: 'type', title: 'School Type', open: true, values: (s) => [s.type] },
//   { id: 'board', title: 'Board', open: true, values: (s) => s.boards },
//   { id: 'level', title: 'Class level', open: true, values: (s) => s.classLevels },
//   { id: 'category', title: 'School category', open: false, values: (s) => s.categories },
//   { id: 'activities', title: 'Facilities & activities', open: false, values: (s) => s.facilities },
//   { id: 'facilities', title: 'Facilities', open: false, values: (s) => (s.hostel ? ['Hostel'] : []) },
// ]

// export interface FilterState {
//   q: string
//   sort: SortKey
//   /** Selected options per group id. */
//   groups: Readonly<Record<string, readonly string[]>>
//   international: boolean
//   partner: boolean
//   admissionsOpen: boolean
//   saved: boolean
//   feeBucket: string | null
//   feeFrom: string
//   feeTo: string
//   minRating: number | null
// }

// export function initialState(init: { type?: string; location?: string; state?: string; q?: string }): FilterState {
//   const groups: Record<string, readonly string[]> = {}
//   if (init.type) groups['type'] = [init.type]
//   if (init.state) groups['state'] = [init.state]
//   if (init.location) groups['city'] = [init.location === 'Bengaluru' ? 'Bangalore' : init.location]
//   return {
//     q: init.q ?? '', sort: 'popularity', groups,
//     international: false, partner: false, admissionsOpen: false, saved: false,
//     feeBucket: null, feeFrom: '', feeTo: '', minRating: null,
//   }
// }

// function feeOverlaps(s: ListedSchool, min: number, max: number): boolean {
//   return s.feeMin <= max && s.feeMax >= min
// }

// export function matches(s: ListedSchool, f: FilterState, savedIds: ReadonlySet<number>): boolean {
//   const q = f.q.trim().toLowerCase()
//   if (q && ![s.name, s.city, s.state, s.area, ...s.boards].some((t) => t.toLowerCase().includes(q))) return false
//   for (const g of GROUPS) {
//     const chosen = f.groups[g.id]
//     if (chosen && chosen.length > 0 && !g.values(s).some((v) => chosen.includes(v))) return false
//   }
//   if (f.international && !s.international) return false
//   if (f.partner && !s.partner) return false
//   if (f.admissionsOpen && !s.admissionsOpen) return false
//   if (f.saved && !savedIds.has(s.id)) return false
//   if (f.minRating !== null && s.rating < f.minRating) return false
//   const bucket = [...FEE_BUCKETS, UNDER_6K].find((b) => b.key === f.feeBucket)
//   if (bucket && !feeOverlaps(s, bucket.min, bucket.max)) return false
//   const from = f.feeFrom === '' ? 0 : Number(f.feeFrom)
//   const to = f.feeTo === '' ? Number.POSITIVE_INFINITY : Number(f.feeTo)
//   if ((f.feeFrom !== '' || f.feeTo !== '') && !feeOverlaps(s, from, to)) return false
//   return true
// }

// export function sortSchools(list: readonly ListedSchool[], key: SortKey): ListedSchool[] {
//   const copy = [...list]
//   switch (key) {
//     case 'rating': return copy.sort((a, b) => b.rating - a.rating)
//     case 'fee-low': return copy.sort((a, b) => a.feeMin - b.feeMin)
//     case 'fee-high': return copy.sort((a, b) => b.feeMax - a.feeMax)
//     case 'name': return copy.sort((a, b) => a.name.localeCompare(b.name))
//     default: return copy
//   }
// }

// /** How many schools in `all` belong to each option of a group. */
// export function countOptions(all: readonly ListedSchool[], g: GroupDef): [string, number][] {
//   const counts = new Map<string, number>()
//   for (const s of all) for (const v of new Set(g.values(s))) counts.set(v, (counts.get(v) ?? 0) + 1)
//   return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
// }

// export function countFee(all: readonly ListedSchool[], min: number, max: number): number {
//   return all.filter((s) => feeOverlaps(s, min, max)).length
// }

/**
 * Filter state of the results page. The state lives in the address bar (so links can be shared and the Back button works),
 * and every filter is applied by the backend (/api/schools/browse). Nothing here filters schools in the browser any more.
 */

export type SortKey =
  | "relevance"
  | "popularity"
  | "rating"
  | "fee-low"
  | "fee-high"
  | "name";

export const SORT_OPTIONS: readonly { key: SortKey; label: string }[] = [
  { key: "relevance", label: "Sort by - Best match" },
  { key: "popularity", label: "Sort by - Popularity" },
  { key: "rating", label: "Sort by - Rating" },
  { key: "fee-low", label: "Sort by - Fee: low to high" },
  { key: "fee-high", label: "Sort by - Fee: high to low" },
  { key: "name", label: "Sort by - Name A-Z" },
];

/** Fee ranges in rupees (same ranges as backend FEE_BUCKETS in views_search.py). */
export const FEE_BUCKETS: readonly {
  key: string;
  label: string;
  min: number;
  max: number;
}[] = [
  { key: "below-3000", label: "Below 3,000", min: 0, max: 2999 },
  { key: "3000-6000", label: "3,000 to 6,000", min: 3000, max: 6000 },
  { key: "6001-10000", label: "6,001 to 10,000", min: 6001, max: 10000 },
  { key: "10001-15000", label: "10,001 to 15,000", min: 10001, max: 15000 },
  {
    key: "above-15000",
    label: "More than 15,000",
    min: 15001,
    max: Number.POSITIVE_INFINITY,
  },
];

/** The "Under ₹6K" quick chip is a fee range too, but it has no radio in the sidebar. */
export const UNDER_6K = {
  key: "under-6k",
  label: "Under ₹6K",
  min: 0,
  max: 6000,
} as const;

export const RATING_OPTIONS: readonly {
  value: number;
  label: string;
  flag: "rating45" | "rating4" | "rating3";
}[] = [
  { value: 4.5, label: "4.5 & above", flag: "rating45" },
  { value: 4, label: "4 & above", flag: "rating4" },
  { value: 3, label: "3 & above", flag: "rating3" },
];

/** A checkbox group in the sidebar. The id is also the address-bar parameter and the backend parameter. */
export interface GroupDef {
  readonly id: string;
  readonly title: string;
  readonly open: boolean;
}

export const GROUPS: readonly GroupDef[] = [
  { id: "state", title: "State", open: true },
  { id: "area", title: "Popular Area", open: false },
  { id: "city", title: "City", open: true },
  { id: "class", title: "Class", open: false },
  { id: "gender", title: "Gender", open: true },
  { id: "session", title: "Beginning / Closing", open: false },
  { id: "type", title: "School Type", open: true },
  { id: "board", title: "Board", open: true },
  { id: "level", title: "Class level", open: true },
  { id: "category", title: "School category", open: false },
  { id: "activities", title: "Facilities & activities", open: false },
  { id: "facilities", title: "Facilities", open: false },
];

export interface FilterState {
  q: string;
  /** "" = the default (Best match when searching, otherwise Popularity). */
  sort: SortKey | "";
  /** Selected options per group id. */
  groups: Readonly<Record<string, readonly string[]>>;
  international: boolean;
  partner: boolean;
  admissionsOpen: boolean;
  /** Only the schools saved (hearted) in this visit. Not kept in the address. */
  saved: boolean;
  feeBucket: string | null;
  feeFrom: string;
  feeTo: string;
  minRating: number | null;
}

export const emptyState = (): FilterState => ({
  q: "",
  sort: "",
  groups: {},
  international: false,
  partner: false,
  admissionsOpen: false,
  saved: false,
  feeBucket: null,
  feeFrom: "",
  feeTo: "",
  minRating: null,
});

type Read = {
  get(name: string): string | null;
  getAll(name: string): string[];
};

/** Reads the address bar (?q=...&board=CBSE&board=ICSE&page=2). Old links (?location=, ?city=) keep working. */
export function stateFromParams(sp: Read): FilterState {
  const groups: Record<string, string[]> = {};
  for (const g of GROUPS) {
    const values = sp
      .getAll(g.id)
      .flatMap((v) => v.split(","))
      .map((v) => v.trim())
      .filter(Boolean);
    if (values.length) {
      groups[g.id] =
        g.id === "state" || g.id === "city" ? values.slice(0, 1) : values;
    }
  }
  const location = sp.get("location");
  if (location && !groups["city"]) groups["city"] = [location];
  const sort = sp.get("sort") ?? "";
  const rating = Number(sp.get("rating"));
  return {
    ...emptyState(),
    q: (sp.get("q") ?? "").trim(),
    sort: SORT_OPTIONS.some((o) => o.key === sort) ? (sort as SortKey) : "",
    groups,
    international: sp.get("intl") === "1",
    partner: sp.get("partner") === "1",
    admissionsOpen: sp.get("open") === "1",
    feeBucket:
      [...FEE_BUCKETS, UNDER_6K].some((b) => b.key === sp.get("fee")) ?
        sp.get("fee")
      : null,
    feeFrom: (sp.get("feeFrom") ?? "").replace(/\D/g, ""),
    feeTo: (sp.get("feeTo") ?? "").replace(/\D/g, ""),
    minRating: Number.isFinite(rating) && rating > 0 ? rating : null,
  };
}

/** Turns a Next.js searchParams object into something stateFromParams can read. */
export function paramsFromRecord(
  rec: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(rec)) {
    if (Array.isArray(v)) v.forEach((x) => out.append(k, x));
    else if (v !== undefined) out.append(k, v);
  }
  return out;
}

/** The address-bar form of a state (what goes after /explore-schools?). */
export function addressQuery(f: FilterState, page = 1): URLSearchParams {
  const qs = new URLSearchParams();
  if (f.q) qs.set("q", f.q);
  for (const g of GROUPS)
    for (const v of f.groups[g.id] ?? []) qs.append(g.id, v);
  if (f.international) qs.set("intl", "1");
  if (f.partner) qs.set("partner", "1");
  if (f.admissionsOpen) qs.set("open", "1");
  if (f.feeBucket) qs.set("fee", f.feeBucket);
  if (f.feeFrom) qs.set("feeFrom", f.feeFrom);
  if (f.feeTo) qs.set("feeTo", f.feeTo);
  if (f.minRating !== null) qs.set("rating", String(f.minRating));
  if (f.sort) qs.set("sort", f.sort);
  if (page > 1) qs.set("page", String(page));
  return qs;
}

/** The query string for /api/schools/browse. `savedIds` is used only when the "Saved" chip is on. */
export function apiQuery(
  f: FilterState,
  opts: {
    page: number;
    limit?: number;
    facets?: boolean;
    savedIds?: readonly number[];
    fixedIds?: readonly number[] | undefined;
  },
): string {
  const qs = addressQuery(f, 1);
  const bucket = [...FEE_BUCKETS, UNDER_6K].find((b) => b.key === f.feeBucket);
  qs.delete("fee");
  if (bucket) {
    qs.set("feeFrom", String(bucket.min));
    if (Number.isFinite(bucket.max)) qs.set("feeTo", String(bucket.max));
  }
  if (f.saved) {
    qs.set("ids", (opts.savedIds?.length ? opts.savedIds : [0]).join(","));
  } else if (opts.fixedIds && opts.fixedIds.length > 0) {
    qs.set("ids", opts.fixedIds.join(","));
  }
  qs.set("page", String(opts.page));
  qs.set("limit", String(opts.limit ?? 12));
  if (opts.facets) qs.set("facets", "1");
  return qs.toString();
}

/** Same filters, ignoring page and sort: when this changes the sidebar counts must be asked for again. */
export function facetKey(f: FilterState): string {
  const qs = addressQuery({ ...f, sort: "" }, 1);
  qs.sort();
  return qs.toString();
}
