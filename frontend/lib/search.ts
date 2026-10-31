// // // import { normalizeSchool, type ApiSchool } from "./api";

// // // /** Client for the smart-search endpoints (backend/core/views_search.py). Works on the server and in the browser. */
// // // const API_URL = (
// // //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // // ).replace(/\/+$/, "");

// // // export interface SuggestSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   area: string;
// // //   city: string;
// // //   state: string;
// // //   type: string;
// // //   boards: string[];
// // //   rating: number;
// // // }

// // // export type PlaceKind = "locality" | "city" | "state" | "board" | "type";

// // // export interface SuggestPlace {
// // //   kind: PlaceKind;
// // //   label: string;
// // //   sub: string;
// // //   count: number;
// // //   /** What to filter by when picked, e.g. { area: "Koramangala", city: "Bangalore", state: "Karnataka" }. */
// // //   params: Record<string, string>;
// // // }

// // // export interface Detected {
// // //   script: string;
// // //   language: string;
// // //   /** The typed text written in English letters (only for non-English scripts). */
// // //   converted: string | null;
// // // }

// // // export interface SuggestData {
// // //   query: string;
// // //   detected: Detected;
// // //   intent: "school" | PlaceKind | null;
// // //   didYouMean: string | null;
// // //   interpreted: string | null;
// // //   groups: {
// // //     schools: SuggestSchool[];
// // //     localities: SuggestPlace[];
// // //     cities: SuggestPlace[];
// // //     states: SuggestPlace[];
// // //     boards: SuggestPlace[];
// // //     types: SuggestPlace[];
// // //   };
// // //   total: number;
// // //   popular?: { cities: SuggestPlace[]; states: SuggestPlace[] };
// // // }

// // // export async function fetchSuggest(
// // //   q: string,
// // //   signal?: AbortSignal,
// // // ): Promise<SuggestData> {
// // //   const res = await fetch(
// // //     `${API_URL}/search/suggest?q=${encodeURIComponent(q)}&limit=6`,
// // //     { signal: signal ?? null },
// // //   );
// // //   if (!res.ok) throw new Error(`Search failed (${res.status})`);
// // //   const json = (await res.json()) as { data: SuggestData };
// // //   return json.data;
// // // }

// // // export interface Facets {
// // //   groups: Record<string, [string, number][]>;
// // //   flags: {
// // //     international: number;
// // //     partner: number;
// // //     admissionsOpen: number;
// // //     rating45: number;
// // //     rating4: number;
// // //     rating3: number;
// // //     under6k: number;
// // //   };
// // //   fee: Record<string, number>;
// // // }

// // // export interface SearchInfo {
// // //   query: string;
// // //   detected: Detected;
// // //   didYouMean: string | null;
// // //   interpreted: string | null;
// // //   intent: string | null;
// // // }

// // // export interface BrowseResult {
// // //   schools: ApiSchool[];
// // //   total: number;
// // //   page: number;
// // //   pages: number;
// // //   limit: number;
// // //   search?: SearchInfo;
// // //   facets?: Facets;
// // // }

// // // /** One page of schools. `query` is the query string built by apiQuery() in components/schools/filters.ts. */
// // // export async function browseSchools(
// // //   query: string,
// // //   signal?: AbortSignal,
// // // ): Promise<BrowseResult> {
// // //   const url = `${API_URL}/schools/browse?${query}`;
// // //   const res = await fetch(url, {
// // //     cache: "no-store",
// // //     signal: signal ?? null,
// // //   });
// // //   if (!res.ok) {
// // //     const body = (await res.text()).slice(0, 200);
// // //     throw new Error(
// // //       `Could not load schools (${res.status}) from ${url} -> ${body}`,
// // //     );
// // //   }
// // //   const json = (await res.json()) as {
// // //     data: ApiSchool[];
// // //     meta?: { total: number; page: number; limit: number; pages: number };
// // //     search?: SearchInfo;
// // //     facets?: Facets;
// // //   };
// // //   const meta = json.meta ?? {
// // //     total: json.data.length,
// // //     page: 1,
// // //     limit: json.data.length,
// // //     pages: 1,
// // //   };
// // //   return {
// // //     schools: json.data.map(normalizeSchool),
// // //     total: meta.total,
// // //     page: meta.page,
// // //     pages: meta.pages,
// // //     limit: meta.limit,
// // //     ...(json.search ? { search: json.search } : {}),
// // //     ...(json.facets ? { facets: json.facets } : {}),
// // //   };
// // // }

// // // /** Address of the results page for a picked place / typed text: /explore-schools?city=Bangalore&state=Karnataka */
// // // export function exploreUrl(params: Record<string, string>): string {
// // //   const qs = new URLSearchParams();
// // //   for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
// // //   const text = qs.toString();
// // //   return text ? `/explore-schools?${text}` : "/explore-schools";
// // // }

// // import { normalizeSchool, type ApiSchool } from "./api";
// // import { cleanFacetRows, cleanPlace, normalizeState } from "./india";

// // /** Client for the smart-search endpoints (backend/core/views_search.py). Works on the server and in the browser. */
// // const API_URL = (
// //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // ).replace(/\/+$/, "");

// // export interface SuggestSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   area: string;
// //   city: string;
// //   state: string;
// //   type: string;
// //   boards: string[];
// //   rating: number;
// // }

// // export type PlaceKind = "locality" | "city" | "state" | "board" | "type";

// // export interface SuggestPlace {
// //   kind: PlaceKind;
// //   label: string;
// //   sub: string;
// //   count: number;
// //   /** What to filter by when picked, e.g. { area: "Koramangala", city: "Bangalore", state: "Karnataka" }. */
// //   params: Record<string, string>;
// // }

// // export interface Detected {
// //   script: string;
// //   language: string;
// //   /** The typed text written in English letters (only for non-English scripts). */
// //   converted: string | null;
// // }

// // export interface SuggestData {
// //   query: string;
// //   detected: Detected;
// //   intent: "school" | PlaceKind | null;
// //   didYouMean: string | null;
// //   interpreted: string | null;
// //   groups: {
// //     schools: SuggestSchool[];
// //     localities: SuggestPlace[];
// //     cities: SuggestPlace[];
// //     states: SuggestPlace[];
// //     boards: SuggestPlace[];
// //     types: SuggestPlace[];
// //   };
// //   total: number;
// //   popular?: { cities: SuggestPlace[]; states: SuggestPlace[] };
// // }

// // export async function fetchSuggest(
// //   q: string,
// //   signal?: AbortSignal,
// // ): Promise<SuggestData> {
// //   const res = await fetch(
// //     `${API_URL}/search/suggest?q=${encodeURIComponent(q)}&limit=6`,
// //     { signal: signal ?? null },
// //   );
// //   if (!res.ok) throw new Error(`Search failed (${res.status})`);
// //   const json = (await res.json()) as { data: SuggestData };
// //   return cleanSuggest(json.data);
// // }

// // const cleanPlaceItem = (p: SuggestPlace): SuggestPlace => ({
// //   ...p,
// //   label: cleanPlace(p.label),
// //   sub: cleanPlace(p.sub),
// //   params: Object.fromEntries(
// //     Object.entries(p.params).map(([k, v]) => [
// //       k,
// //       k === "state" ? normalizeState(v) || cleanPlace(v) : cleanPlace(v),
// //     ]),
// //   ),
// // });

// // /** Search-box suggestions: no "| 12 km from X" text, and the same place is not listed twice. */
// // function cleanSuggest(d: SuggestData): SuggestData {
// //   const uniq = (rows: SuggestPlace[]) => {
// //     const seen = new Set<string>();
// //     return rows.map(cleanPlaceItem).filter((p) => {
// //       const k = `${p.kind}|${p.label.toLowerCase()}|${p.sub.toLowerCase()}`;
// //       return p.label && !seen.has(k) && !!seen.add(k);
// //     });
// //   };
// //   return {
// //     ...d,
// //     groups: {
// //       ...d.groups,
// //       schools: d.groups.schools.map((s) => ({
// //         ...s,
// //         area: cleanPlace(s.area),
// //         city: cleanPlace(s.city),
// //         state: normalizeState(s.state) || cleanPlace(s.state),
// //       })),
// //       localities: uniq(d.groups.localities),
// //       cities: uniq(d.groups.cities),
// //       states: uniq(d.groups.states),
// //     },
// //     ...(d.popular ?
// //       {
// //         popular: {
// //           cities: uniq(d.popular.cities),
// //           states: uniq(d.popular.states),
// //         },
// //       }
// //     : {}),
// //   };
// // }

// // export interface Facets {
// //   groups: Record<string, [string, number][]>;
// //   flags: {
// //     international: number;
// //     partner: number;
// //     admissionsOpen: number;
// //     rating45: number;
// //     rating4: number;
// //     rating3: number;
// //     under6k: number;
// //   };
// //   fee: Record<string, number>;
// // }

// // export interface SearchInfo {
// //   query: string;
// //   detected: Detected;
// //   didYouMean: string | null;
// //   interpreted: string | null;
// //   intent: string | null;
// // }

// // export interface BrowseResult {
// //   schools: ApiSchool[];
// //   total: number;
// //   page: number;
// //   pages: number;
// //   limit: number;
// //   search?: SearchInfo;
// //   facets?: Facets;
// // }

// // /** One page of schools. `query` is the query string built by apiQuery() in components/schools/filters.ts. */
// // export async function browseSchools(
// //   query: string,
// //   signal?: AbortSignal,
// // ): Promise<BrowseResult> {
// //   const url = `${API_URL}/schools/browse?${query}`;
// //   const res = await fetch(url, {
// //     cache: "no-store",
// //     signal: signal ?? null,
// //   });
// //   if (!res.ok) {
// //     const body = (await res.text()).slice(0, 200);
// //     throw new Error(
// //       `Could not load schools (${res.status}) from ${url} -> ${body}`,
// //     );
// //   }
// //   const json = (await res.json()) as {
// //     data: ApiSchool[];
// //     meta?: { total: number; page: number; limit: number; pages: number };
// //     search?: SearchInfo;
// //     facets?: Facets;
// //   };
// //   const meta = json.meta ?? {
// //     total: json.data.length,
// //     page: 1,
// //     limit: json.data.length,
// //     pages: 1,
// //   };
// //   return {
// //     schools: json.data.map(normalizeSchool),
// //     total: meta.total,
// //     page: meta.page,
// //     pages: meta.pages,
// //     limit: meta.limit,
// //     ...(json.search ? { search: json.search } : {}),
// //     ...(json.facets ? { facets: cleanFacets(json.facets) } : {}),
// //   };
// // }

// // /** State, city and area filter lists: strip "| 12 km from X" text and merge duplicates so each place shows once. */
// // function cleanFacets(f: Facets): Facets {
// //   const groups = { ...f.groups };
// //   for (const g of ["state", "city", "area"]) {
// //     if (groups[g]) groups[g] = cleanFacetRows(g, groups[g]);
// //   }
// //   return { ...f, groups };
// // }

// // /** Address of the results page for a picked place / typed text: /explore-schools?city=Bangalore&state=Karnataka */
// // export function exploreUrl(params: Record<string, string>): string {
// //   const qs = new URLSearchParams();
// //   for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
// //   const text = qs.toString();
// //   return text ? `/explore-schools?${text}` : "/explore-schools";
// // }

// import { normalizeSchool, type ApiSchool } from "./api";
// import {
//   cleanFacetRows,
//   cleanPlace,
//   isCityName,
//   normalizeState,
// } from "./india";

// /** Client for the smart-search endpoints (backend/core/views_search.py). Works on the server and in the browser. */
// const API_URL = (
//   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// ).replace(/\/+$/, "");

// export interface SuggestSchool {
//   id: number;
//   slug: string;
//   name: string;
//   area: string;
//   city: string;
//   state: string;
//   type: string;
//   boards: string[];
//   rating: number;
// }

// export type PlaceKind = "locality" | "city" | "state" | "board" | "type";

// export interface SuggestPlace {
//   kind: PlaceKind;
//   label: string;
//   sub: string;
//   count: number;
//   /** What to filter by when picked, e.g. { area: "Koramangala", city: "Bangalore", state: "Karnataka" }. */
//   params: Record<string, string>;
// }

// export interface Detected {
//   script: string;
//   language: string;
//   /** The typed text written in English letters (only for non-English scripts). */
//   converted: string | null;
// }

// export interface SuggestData {
//   query: string;
//   detected: Detected;
//   intent: "school" | PlaceKind | null;
//   didYouMean: string | null;
//   interpreted: string | null;
//   groups: {
//     schools: SuggestSchool[];
//     localities: SuggestPlace[];
//     cities: SuggestPlace[];
//     states: SuggestPlace[];
//     boards: SuggestPlace[];
//     types: SuggestPlace[];
//   };
//   total: number;
//   popular?: { cities: SuggestPlace[]; states: SuggestPlace[] };
// }

// export async function fetchSuggest(
//   q: string,
//   signal?: AbortSignal,
// ): Promise<SuggestData> {
//   const res = await fetch(
//     `${API_URL}/search/suggest?q=${encodeURIComponent(q)}&limit=6`,
//     { signal: signal ?? null },
//   );
//   if (!res.ok) throw new Error(`Search failed (${res.status})`);
//   const json = (await res.json()) as { data: SuggestData };
//   return cleanSuggest(json.data);
// }

// const cleanPlaceItem = (p: SuggestPlace): SuggestPlace => ({
//   ...p,
//   label: cleanPlace(p.label),
//   sub: cleanPlace(p.sub),
//   params: Object.fromEntries(
//     Object.entries(p.params).map(([k, v]) => [
//       k,
//       k === "state" ? normalizeState(v) : cleanPlace(v),
//     ]),
//   ),
// });

// /** Search-box suggestions: no "| 12 km from X" text, and the same place is not listed twice. */
// function cleanSuggest(d: SuggestData): SuggestData {
//   const uniq = (rows: SuggestPlace[], keep: (p: SuggestPlace) => boolean) => {
//     const seen = new Set<string>();
//     return rows
//       .map(cleanPlaceItem)
//       .filter(keep)
//       .filter((p) => {
//         const k = `${p.kind}|${p.label.toLowerCase()}|${p.sub.toLowerCase()}`;
//         return !seen.has(k) && !!seen.add(k);
//       });
//   };
//   const isState = (p: SuggestPlace) =>
//     !!normalizeState(p.params["state"] ?? p.label);
//   const isCity = (p: SuggestPlace) => isCityName(p.label);
//   return {
//     ...d,
//     groups: {
//       ...d.groups,
//       schools: d.groups.schools.map((s) => ({
//         ...s,
//         area: cleanPlace(s.area),
//         city: cleanPlace(s.city),
//         state: normalizeState(s.state),
//       })),
//       localities: uniq(d.groups.localities, isCity),
//       cities: uniq(d.groups.cities, isCity),
//       states: uniq(d.groups.states, isState),
//     },
//     ...(d.popular ?
//       {
//         popular: {
//           cities: uniq(d.popular.cities, isCity),
//           states: uniq(d.popular.states, isState),
//         },
//       }
//     : {}),
//   };
// }

import { normalizeSchool, type ApiSchool } from "./api";
import {
  cleanFacetRows,
  cleanPlace,
  isCityName,
  normalizeState,
} from "./india";

/** Client for the smart-search endpoints (backend/core/views_search.py). Works on the server and in the browser. */
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
).replace(/\/+$/, "");

export interface SuggestSchool {
  id: number;
  slug: string;
  name: string;
  area: string;
  city: string;
  state: string;
  type: string;
  boards: string[];
  rating: number;
}

export type PlaceKind = "locality" | "city" | "state" | "board" | "type";

export interface SuggestPlace {
  kind: PlaceKind;
  label: string;
  sub: string;
  count: number;
  /** What to filter by when picked, e.g. { area: "Koramangala", city: "Bangalore", state: "Karnataka" }. */
  params: Record<string, string>;
}

export interface Detected {
  script: string;
  language: string;
  /** The typed text written in English letters (only for non-English scripts). */
  converted: string | null;
}

export interface SuggestData {
  query: string;
  detected: Detected;
  intent: "school" | PlaceKind | null;
  didYouMean: string | null;
  interpreted: string | null;
  groups: {
    schools: SuggestSchool[];
    localities: SuggestPlace[];
    cities: SuggestPlace[];
    states: SuggestPlace[];
    boards: SuggestPlace[];
    types: SuggestPlace[];
  };
  total: number;
  popular?: { cities: SuggestPlace[]; states: SuggestPlace[] };
}

export async function fetchSuggest(
  q: string,
  signal?: AbortSignal,
): Promise<SuggestData> {
  const res = await fetch(
    `${API_URL}/search/suggest?q=${encodeURIComponent(q)}&limit=6`,
    { signal: signal ?? null },
  );
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const json = (await res.json()) as { data: SuggestData };
  return cleanSuggest(json.data);
}

const cleanPlaceItem = (p: SuggestPlace): SuggestPlace => ({
  ...p,
  label: cleanPlace(p.label),
  sub: cleanPlace(p.sub),
  params: Object.fromEntries(
    Object.entries(p.params).map(([k, v]) => [
      k,
      k === "state" ? normalizeState(v) : cleanPlace(v),
    ]),
  ),
});

/** Search-box suggestions, strict: no "| 12 km from X" text, no duplicates, states only for real states, cities never a state name. */
function cleanSuggest(d: SuggestData): SuggestData {
  const uniq = (rows: SuggestPlace[], keep: (p: SuggestPlace) => boolean) => {
    const seen = new Set<string>();
    return rows
      .map(cleanPlaceItem)
      .filter(keep)
      .filter((p) => {
        const k = `${p.kind}|${p.label.toLowerCase()}|${p.sub.toLowerCase()}`;
        return !seen.has(k) && !!seen.add(k);
      });
  };
  const isState = (p: SuggestPlace) =>
    !!normalizeState(p.params["state"] ?? p.label);
  const isCity = (p: SuggestPlace) => isCityName(p.label);
  return {
    ...d,
    groups: {
      ...d.groups,
      schools: d.groups.schools.map((s) => ({
        ...s,
        area: cleanPlace(s.area),
        city: cleanPlace(s.city),
        state: normalizeState(s.state),
      })),
      localities: uniq(d.groups.localities, isCity),
      cities: uniq(d.groups.cities, isCity),
      states: uniq(d.groups.states, isState),
    },
    ...(d.popular ?
      {
        popular: {
          cities: uniq(d.popular.cities, isCity),
          states: uniq(d.popular.states, isState),
        },
      }
    : {}),
  };
}

export interface Facets {
  groups: Record<string, [string, number][]>;
  flags: {
    international: number;
    partner: number;
    admissionsOpen: number;
    rating45: number;
    rating4: number;
    rating3: number;
    under6k: number;
  };
  fee: Record<string, number>;
}

export interface SearchInfo {
  query: string;
  detected: Detected;
  didYouMean: string | null;
  interpreted: string | null;
  intent: string | null;
}

export interface BrowseResult {
  schools: ApiSchool[];
  total: number;
  page: number;
  pages: number;
  limit: number;
  search?: SearchInfo;
  facets?: Facets;
}

/** One page of schools. `query` is the query string built by apiQuery() in components/schools/filters.ts. */
export async function browseSchools(
  query: string,
  signal?: AbortSignal,
): Promise<BrowseResult> {
  const url = `${API_URL}/schools/browse?${query}`;
  const res = await fetch(url, {
    cache: "no-store",
    signal: signal ?? null,
  });
  if (!res.ok) {
    const body = (await res.text()).slice(0, 200);
    throw new Error(
      `Could not load schools (${res.status}) from ${url} -> ${body}`,
    );
  }
  const json = (await res.json()) as {
    data: ApiSchool[];
    meta?: { total: number; page: number; limit: number; pages: number };
    search?: SearchInfo;
    facets?: Facets;
  };
  const meta = json.meta ?? {
    total: json.data.length,
    page: 1,
    limit: json.data.length,
    pages: 1,
  };
  return {
    schools: json.data.map(normalizeSchool),
    total: meta.total,
    page: meta.page,
    pages: meta.pages,
    limit: meta.limit,
    ...(json.search ? { search: json.search } : {}),
    ...(json.facets ? { facets: cleanFacets(json.facets) } : {}),
  };
}

/** State / City / Area filter lists, strict: State only real states, City and Area never a state name; duplicates merged. */
function cleanFacets(f: Facets): Facets {
  const groups = { ...f.groups };
  for (const g of ["state", "city", "area"]) {
    const rows = groups[g];
    if (rows) groups[g] = cleanFacetRows(g, rows);
  }
  return { ...f, groups };
}

/** Address of the results page for a picked place / typed text: /explore-schools?city=Bangalore&state=Karnataka */
export function exploreUrl(params: Record<string, string>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const text = qs.toString();
  return text ? `/explore-schools?${text}` : "/explore-schools";
}
