// // // // import { notFound } from "next/navigation";
// // // // import type { ApiSchool } from "./api";
// // // // import { normalizeSchool, getSchoolExtras, type SchoolExtrasData } from "./api";
// // // // import {
// // // //   SCOPE_PAGE_SIZE,
// // // //   SORT_TO_API,
// // // //   type Scope,
// // // //   type ScopeSort,
// // // // } from "./scope";
// // // // import { SERVER_API_URL } from "./seo";

// // // // export async function loadSchoolExtras(
// // // //   id: number | string,
// // // // ): Promise<SchoolExtrasData | null> {
// // // //   try {
// // // //     return await getSchoolExtras(id);
// // // //   } catch (error) {
// // // //     console.error(`Could not load extras for school ${id}:`, error);
// // // //     return null;
// // // //   }
// // // // }

// // // // export async function loadSchools(): Promise<ApiSchool[]> {
// // // //   const all: ApiSchool[] = [];
// // // //   let page = 1;
// // // //   let pages = 1;
// // // //   do {
// // // //     const { data, meta } = await get<ApiSchool[]>(
// // // //       `/schools?limit=100&sort=name&page=${page}`,
// // // //       5, // remember for 5 minutes
// // // //       ["schools"], // lets you clear this cache later with revalidateTag("schools")
// // // //     );
// // // //     all.push(...data.map(normalizeSchool));
// // // //     pages = meta?.pages ?? 1;
// // // //     page += 1;
// // // //   } while (page <= pages);

// // // //   const seen = new Set<string>();
// // // //   return all.filter((s) => {
// // // //     const k = String(s.slug ?? s.id);
// // // //     if (seen.has(k)) return false;
// // // //     seen.add(k);
// // // //     return true;
// // // //   });
// // // // }
// // // // export interface NearestScope {
// // // //   label: string;
// // // //   query: string;
// // // //   scope: Scope;
// // // //   total: number;
// // // // }
// // // // export interface ScopeInfo {
// // // //   valid: boolean;
// // // //   label: string;
// // // //   total: number;
// // // //   scope: Scope;
// // // //   nearest_scopes: NearestScope[];
// // // // }

// // // // async function get<T>(
// // // //   path: string,
// // // //   revalidate = 60,
// // // //   tags: string[] = ["scope"],
// // // // ): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
// // // //   const res = await fetch(`${SERVER_API_URL}${path}`, {
// // // //     next: { revalidate, tags },
// // // //   });
// // // //   if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
// // // //   return res.json();
// // // // }

// // // // /** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
// // // // export async function loadScope(scope: Scope): Promise<ScopeInfo> {
// // // //   const qs = new URLSearchParams(scope as Record<string, string>);
// // // //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data; // backend down = 500, not a fake 404
// // // //   if (!info.valid) notFound();
// // // //   return info;
// // // // }

// // // // /** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
// // // // export async function loadScopeByPath(
// // // //   parts: readonly string[],
// // // // ): Promise<ScopeInfo> {
// // // //   const qs = new URLSearchParams({ path: parts.join("/") });
// // // //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
// // // //   if (!info.valid) notFound();
// // // //   return info;
// // // // }

// // // // /** The locked values go INTO the API call. Nothing is filtered on the client. */
// // // // export async function loadScopedSchools(
// // // //   scope: Scope,
// // // //   page: number,
// // // //   sort: ScopeSort,
// // // // ) {
// // // //   const qs = new URLSearchParams(scope as Record<string, string>);
// // // //   qs.set("limit", String(SCOPE_PAGE_SIZE));
// // // //   qs.set("page", String(page));
// // // //   qs.set("sort", SORT_TO_API[sort]);
// // // //   const { data, meta } = await get<ApiSchool[]>(`/schools?${qs}`);
// // // //   return {
// // // //     schools: data.map(normalizeSchool),
// // // //     total: meta?.total ?? data.length,
// // // //     pages: meta?.pages ?? 1,
// // // //   };
// // // // }

// // // import { notFound } from "next/navigation";
// // // import type { ApiSchool } from "./api";
// // // import { normalizeSchool, getSchoolExtras, type SchoolExtrasData } from "./api";
// // // import {
// // //   SCOPE_PAGE_SIZE,
// // //   SORT_TO_API,
// // //   type Scope,
// // //   type ScopeSort,
// // // } from "./scope";
// // // import { SERVER_API_URL } from "./seo";

// // // export async function loadSchoolExtras(
// // //   id: number | string,
// // // ): Promise<SchoolExtrasData | null> {
// // //   try {
// // //     return await getSchoolExtras(id);
// // //   } catch (error) {
// // //     console.error(`Could not load extras for school ${id}:`, error);
// // //     return null;
// // //   }
// // // }

// // // /**
// // //  * Every school, fetched page by page.
// // //  * - Page 1 must succeed (otherwise we know nothing, so it throws).
// // //  * - Remaining pages are fetched in small parallel batches.
// // //  * - A page that still fails after retries is skipped and logged instead of failing the whole build.
// // //  *   To fail the build instead, replace the console.error below with: throw r.reason
// // //  */
// // // export async function loadSchools(): Promise<ApiSchool[]> {
// // //   const fetchPage = (page: number) =>
// // //     get<ApiSchool[]>(
// // //       `/schools?limit=100&sort=name&page=${page}`,
// // //       5, // remember for 5 minutes
// // //       ["schools"], // lets you clear this cache later with revalidateTag("schools")
// // //     );

// // //   const first = await fetchPage(1);
// // //   const all: ApiSchool[] = first.data.map(normalizeSchool);
// // //   const pages = first.meta?.pages ?? 1;

// // //   const BATCH = 3;
// // //   for (let start = 2; start <= pages; start += BATCH) {
// // //     const batch = Array.from(
// // //       { length: Math.min(BATCH, pages - start + 1) },
// // //       (_, i) => start + i,
// // //     );
// // //     const results = await Promise.allSettled(batch.map(fetchPage));
// // //     for (const [i, r] of results.entries()) {
// // //       if (r.status === "fulfilled") {
// // //         all.push(...r.value.data.map(normalizeSchool));
// // //       } else {
// // //         console.error(`loadSchools: page ${batch[i]} failed`, r.reason);
// // //       }
// // //     }
// // //   }

// // //   // Paging can return the same school twice, so keep one copy of each.
// // //   const seen = new Set<string>();
// // //   return all.filter((s) => {
// // //     const k = String(s.slug ?? s.id);
// // //     if (seen.has(k)) return false;
// // //     seen.add(k);
// // //     return true;
// // //   });
// // // }

// // // export interface NearestScope {
// // //   label: string;
// // //   query: string;
// // //   scope: Scope;
// // //   total: number;
// // // }
// // // export interface ScopeInfo {
// // //   valid: boolean;
// // //   label: string;
// // //   total: number;
// // //   scope: Scope;
// // //   nearest_scopes: NearestScope[];
// // // }

// // // const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// // // /**
// // //  * GET from the backend with retries.
// // //  * Retries network errors, timeouts, 429 and 5xx (502/503/504 are common while a backend wakes up).
// // //  * Never retries 4xx like 404.
// // //  */
// // // async function get<T>(
// // //   path: string,
// // //   revalidate = 60,
// // //   tags: string[] = ["scope"],
// // //   attempts = 4,
// // // ): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
// // //   let lastError: unknown;
// // //   for (let i = 0; i < attempts; i++) {
// // //     let retryable = true;
// // //     try {
// // //       const res = await fetch(`${SERVER_API_URL}${path}`, {
// // //         next: { revalidate, tags },
// // //         signal: AbortSignal.timeout(20_000),
// // //       });
// // //       if (res.ok) return res.json();
// // //       lastError = new Error(`API ${res.status} for ${path}`);
// // //       retryable = res.status >= 500 || res.status === 429;
// // //     } catch (e) {
// // //       lastError = e; // network error or timeout: retry
// // //     }
// // //     if (!retryable || i === attempts - 1) break;
// // //     await sleep(500 * 2 ** i); // 0.5s, 1s, 2s
// // //   }
// // //   throw lastError;
// // // }

// // // /** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
// // // export async function loadScope(scope: Scope): Promise<ScopeInfo> {
// // //   const qs = new URLSearchParams(scope as Record<string, string>);
// // //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data; // backend down = 500, not a fake 404
// // //   if (!info.valid) notFound();
// // //   return info;
// // // }

// // // /** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
// // // export async function loadScopeByPath(
// // //   parts: readonly string[],
// // // ): Promise<ScopeInfo> {
// // //   const qs = new URLSearchParams({ path: parts.join("/") });
// // //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
// // //   if (!info.valid) notFound();
// // //   return info;
// // // }

// // // /** The locked values go INTO the API call. Nothing is filtered on the client. */
// // // export async function loadScopedSchools(
// // //   scope: Scope,
// // //   page: number,
// // //   sort: ScopeSort,
// // // ) {
// // //   const qs = new URLSearchParams(scope as Record<string, string>);
// // //   qs.set("limit", String(SCOPE_PAGE_SIZE));
// // //   qs.set("page", String(page));
// // //   qs.set("sort", SORT_TO_API[sort]);
// // //   const { data, meta } = await get<ApiSchool[]>(`/schools?${qs}`);
// // //   return {
// // //     schools: data.map(normalizeSchool),
// // //     total: meta?.total ?? data.length,
// // //     pages: meta?.pages ?? 1,
// // //   };
// // // }

// // // import { notFound } from "next/navigation";
// // // import type { ApiSchool } from "./api";
// // // import { normalizeSchool, getSchoolExtras, type SchoolExtrasData } from "./api";
// // // import {
// // //   SCOPE_PAGE_SIZE,
// // //   SORT_TO_API,
// // //   type Scope,
// // //   type ScopeSort,
// // // } from "./scope";
// // // import { SERVER_API_URL } from "./seo";

// // // export async function loadSchoolExtras(
// // //   id: number | string,
// // // ): Promise<SchoolExtrasData | null> {
// // //   try {
// // //     return await getSchoolExtras(id);
// // //   } catch (error) {
// // //     console.error(`Could not load extras for school ${id}:`, error);
// // //     return null;
// // //   }
// // // }

// // // export async function loadSchools(): Promise<ApiSchool[]> {
// // //   const all: ApiSchool[] = [];
// // //   let page = 1;
// // //   let pages = 1;
// // //   do {
// // //     const { data, meta } = await get<ApiSchool[]>(
// // //       `/schools?limit=100&sort=name&page=${page}`,
// // //       5, // remember for 5 minutes
// // //       ["schools"], // lets you clear this cache later with revalidateTag("schools")
// // //     );
// // //     all.push(...data.map(normalizeSchool));
// // //     pages = meta?.pages ?? 1;
// // //     page += 1;
// // //   } while (page <= pages);

// // //   const seen = new Set<string>();
// // //   return all.filter((s) => {
// // //     const k = String(s.slug ?? s.id);
// // //     if (seen.has(k)) return false;
// // //     seen.add(k);
// // //     return true;
// // //   });
// // // }
// // // export interface NearestScope {
// // //   label: string;
// // //   query: string;
// // //   scope: Scope;
// // //   total: number;
// // // }
// // // export interface ScopeInfo {
// // //   valid: boolean;
// // //   label: string;
// // //   total: number;
// // //   scope: Scope;
// // //   nearest_scopes: NearestScope[];
// // // }

// // // async function get<T>(
// // //   path: string,
// // //   revalidate = 60,
// // //   tags: string[] = ["scope"],
// // // ): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
// // //   const res = await fetch(`${SERVER_API_URL}${path}`, {
// // //     next: { revalidate, tags },
// // //   });
// // //   if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
// // //   return res.json();
// // // }

// // // /** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
// // // export async function loadScope(scope: Scope): Promise<ScopeInfo> {
// // //   const qs = new URLSearchParams(scope as Record<string, string>);
// // //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data; // backend down = 500, not a fake 404
// // //   if (!info.valid) notFound();
// // //   return info;
// // // }

// // // /** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
// // // export async function loadScopeByPath(
// // //   parts: readonly string[],
// // // ): Promise<ScopeInfo> {
// // //   const qs = new URLSearchParams({ path: parts.join("/") });
// // //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
// // //   if (!info.valid) notFound();
// // //   return info;
// // // }

// // // /** The locked values go INTO the API call. Nothing is filtered on the client. */
// // // export async function loadScopedSchools(
// // //   scope: Scope,
// // //   page: number,
// // //   sort: ScopeSort,
// // // ) {
// // //   const qs = new URLSearchParams(scope as Record<string, string>);
// // //   qs.set("limit", String(SCOPE_PAGE_SIZE));
// // //   qs.set("page", String(page));
// // //   qs.set("sort", SORT_TO_API[sort]);
// // //   const { data, meta } = await get<ApiSchool[]>(`/schools?${qs}`);
// // //   return {
// // //     schools: data.map(normalizeSchool),
// // //     total: meta?.total ?? data.length,
// // //     pages: meta?.pages ?? 1,
// // //   };
// // // }

// // import { notFound } from "next/navigation";
// // import type { ApiSchool } from "./api";
// // import { normalizeSchool, getSchoolExtras, type SchoolExtrasData } from "./api";
// // import {
// //   SCOPE_PAGE_SIZE,
// //   SORT_TO_API,
// //   type Scope,
// //   type ScopeSort,
// // } from "./scope";
// // import { SERVER_API_URL } from "./seo";

// // export async function loadSchoolExtras(
// //   id: number | string,
// // ): Promise<SchoolExtrasData | null> {
// //   try {
// //     return await getSchoolExtras(id);
// //   } catch (error) {
// //     console.error(`Could not load extras for school ${id}:`, error);
// //     return null;
// //   }
// // }

// // /**
// //  * Every school, fetched page by page.
// //  * - Page 1 must succeed (otherwise we know nothing, so it throws).
// //  * - Remaining pages are fetched in small parallel batches.
// //  * - A page that still fails after retries is skipped and logged instead of failing the whole build.
// //  *   To fail the build instead, replace the console.error below with: throw r.reason
// //  */

// // export async function loadSchools(): Promise<ApiSchool[]> {
// //   try {
// //     return await loadSchoolsUnsafe();
// //   } catch (e) {
// //     // Backend asleep / down: show the page with an empty list instead of a spinner that never ends.
// //     console.error("loadSchools failed, rendering without schools", e);
// //     return [];
// //   }
// // }

// // async function loadSchoolsUnsafe(): Promise<ApiSchool[]> {
// //   const fetchPage = (page: number) =>
// //     get<ApiSchool[]>(
// //       `/schools?limit=100&sort=name&page=${page}`,
// //       600, // remember for 10 minutes
// //       ["schools"], // lets you clear this cache later with revalidateTag("schools")
// //     );

// //   const first = await fetchPage(1);
// //   const all: ApiSchool[] = first.data.map(normalizeSchool);
// //   const pages = first.meta?.pages ?? 1;

// //   const BATCH = 6; // fetch pages in parallel
// //   for (let start = 2; start <= pages; start += BATCH) {
// //     const batch = Array.from(
// //       { length: Math.min(BATCH, pages - start + 1) },
// //       (_, i) => start + i,
// //     );
// //     const results = await Promise.allSettled(batch.map(fetchPage));
// //     for (const [i, r] of results.entries()) {
// //       if (r.status === "fulfilled") {
// //         all.push(...r.value.data.map(normalizeSchool));
// //       } else {
// //         console.error(`loadSchools: page ${batch[i]} failed`, r.reason);
// //       }
// //     }
// //   }

// //   // Paging can return the same school twice, so keep one copy of each.
// //   const seen = new Set<string>();
// //   return all.filter((s) => {
// //     const k = String(s.slug ?? s.id);
// //     if (seen.has(k)) return false;
// //     seen.add(k);
// //     return true;
// //   });
// // }

// // export interface NearestScope {
// //   label: string;
// //   query: string;
// //   scope: Scope;
// //   total: number;
// // }
// // export interface ScopeInfo {
// //   valid: boolean;
// //   label: string;
// //   total: number;
// //   scope: Scope;
// //   nearest_scopes: NearestScope[];
// // }

// // const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// // /**
// //  * GET from the backend with retries.
// //  * Retries network errors, timeouts, 429 and 5xx (502/503/504 are common while a backend wakes up).
// //  * Never retries 4xx like 404.
// //  */
// // async function get<T>(
// //   path: string,
// //   revalidate = 60,
// //   tags: string[] = ["scope"],
// //   attempts = 2,
// // ): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
// //   let lastError: unknown;
// //   for (let i = 0; i < attempts; i++) {
// //     let retryable = true;
// //     try {
// //       const res = await fetch(`${SERVER_API_URL}${path}`, {
// //         next: { revalidate, tags },
// //         signal: AbortSignal.timeout(8_000),
// //       });
// //       if (res.ok) return res.json();
// //       lastError = new Error(`API ${res.status} for ${path}`);
// //       retryable = res.status >= 500 || res.status === 429;
// //     } catch (e) {
// //       lastError = e; // network error or timeout: retry
// //     }
// //     if (!retryable || i === attempts - 1) break;
// //     await sleep(500 * 2 ** i); // 0.5s, 1s, 2s
// //   }
// //   throw lastError;
// // }

// // /** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
// // export async function loadScope(scope: Scope): Promise<ScopeInfo> {
// //   const qs = new URLSearchParams(scope as Record<string, string>);
// //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data; // backend down = 500, not a fake 404
// //   if (!info.valid) notFound();
// //   return info;
// // }

// // /** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
// // export async function loadScopeByPath(
// //   parts: readonly string[],
// // ): Promise<ScopeInfo> {
// //   const qs = new URLSearchParams({ path: parts.join("/") });
// //   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
// //   if (!info.valid) notFound();
// //   return info;
// // }

// // /** The locked values go INTO the API call. Nothing is filtered on the client. */
// // export async function loadScopedSchools(
// //   scope: Scope,
// //   page: number,
// //   sort: ScopeSort,
// // ) {
// //   const qs = new URLSearchParams(scope as Record<string, string>);
// //   qs.set("limit", String(SCOPE_PAGE_SIZE));
// //   qs.set("page", String(page));
// //   qs.set("sort", SORT_TO_API[sort]);
// //   const { data, meta } = await get<ApiSchool[]>(`/schools?${qs}`);
// //   return {
// //     schools: data.map(normalizeSchool),
// //     total: meta?.total ?? data.length,
// //     pages: meta?.pages ?? 1,
// //   };
// // }

// import { notFound } from "next/navigation";
// import type { ApiSchool } from "./api";
// import { normalizeSchool, getSchoolExtras, type SchoolExtrasData } from "./api";
// import {
//   SCOPE_PAGE_SIZE,
//   SORT_TO_API,
//   type Scope,
//   type ScopeSort,
// } from "./scope";
// import { SERVER_API_URL } from "./seo";

// export async function loadSchoolExtras(
//   id: number | string,
// ): Promise<SchoolExtrasData | null> {
//   try {
//     return await getSchoolExtras(id);
//   } catch (error) {
//     console.error(`Could not load extras for school ${id}:`, error);
//     return null;
//   }
// }

// /**
//  * Every school, fetched page by page.
//  * - Page 1 must succeed (otherwise we know nothing, so it throws).
//  * - Remaining pages are fetched in small parallel batches.
//  * - A page that still fails after retries is skipped and logged instead of failing the whole build.
//  *   To fail the build instead, replace the console.error below with: throw r.reason
//  */
// export async function loadSchools(): Promise<ApiSchool[]> {
//   try {
//     return await loadSchoolsUnsafe();
//   } catch (e) {
//     // Backend asleep / down: show the page with an empty list instead of a spinner that never ends.
//     console.error("loadSchools failed, rendering without schools", e);
//     return [];
//   }
// }

// async function loadSchoolsUnsafe(): Promise<ApiSchool[]> {
//   const fetchPage = (page: number) =>
//     get<ApiSchool[]>(
//       `/schools?limit=100&sort=name&page=${page}`,
//       600, // remember for 10 minutes (600s)
//       ["schools"], // lets you clear this cache later with revalidateTag("schools")
//     );

//   const first = await fetchPage(1);
//   const all: ApiSchool[] = first.data.map(normalizeSchool);
//   const pages = first.meta?.pages ?? 1;

//   const BATCH = 6; // fetch pages in parallel
//   for (let start = 2; start <= pages; start += BATCH) {
//     const batch = Array.from(
//       { length: Math.min(BATCH, pages - start + 1) },
//       (_, i) => start + i,
//     );
//     const results = await Promise.allSettled(batch.map(fetchPage));
//     for (const [i, r] of results.entries()) {
//       if (r.status === "fulfilled") {
//         all.push(...r.value.data.map(normalizeSchool));
//       } else {
//         console.error(`loadSchools: page ${batch[i]} failed`, r.reason);
//       }
//     }
//   }

//   // Paging can return the same school twice, so keep one copy of each.
//   const seen = new Set<string>();
//   return all.filter((s) => {
//     const k = String(s.slug ?? s.id);
//     if (seen.has(k)) return false;
//     seen.add(k);
//     return true;
//   });
// }

// export interface NearestScope {
//   label: string;
//   query: string;
//   scope: Scope;
//   total: number;
// }
// export interface ScopeInfo {
//   valid: boolean;
//   label: string;
//   total: number;
//   scope: Scope;
//   nearest_scopes: NearestScope[];
// }

// const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// /**
//  * GET from the backend with retries.
//  * Retries network errors, timeouts, 429 and 5xx (502/503/504 are common while a backend wakes up).
//  * Never retries 4xx like 404.
//  */
// async function get<T>(
//   path: string,
//   revalidate = 60,
//   tags: string[] = ["scope"],
//   attempts = 2,
// ): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
//   let lastError: unknown;
//   for (let i = 0; i < attempts; i++) {
//     let retryable = true;
//     try {
//       const res = await fetch(`${SERVER_API_URL}${path}`, {
//         next: { revalidate, tags },
//         signal: AbortSignal.timeout(8_000),
//       });
//       if (res.ok) return res.json();
//       lastError = new Error(`API ${res.status} for ${path}`);
//       retryable = res.status >= 500 || res.status === 429;
//     } catch (e) {
//       lastError = e; // network error or timeout: retry
//     }
//     if (!retryable || i === attempts - 1) break;
//     await sleep(500 * 2 ** i); // 0.5s, 1s, 2s
//   }
//   throw lastError;
// }

// /** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
// export async function loadScope(scope: Scope): Promise<ScopeInfo> {
//   const qs = new URLSearchParams(scope as Record<string, string>);
//   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data; // backend down = 500, not a fake 404
//   if (!info.valid) notFound();
//   return info;
// }

// /** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
// export async function loadScopeByPath(
//   parts: readonly string[],
// ): Promise<ScopeInfo> {
//   const qs = new URLSearchParams({ path: parts.join("/") });
//   const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
//   if (!info.valid) notFound();
//   return info;
// }

// /** The locked values go INTO the API call. Nothing is filtered on the client. */
// export async function loadScopedSchools(
//   scope: Scope,
//   page: number,
//   sort: ScopeSort,
// ) {
//   const qs = new URLSearchParams(scope as Record<string, string>);
//   qs.set("limit", String(SCOPE_PAGE_SIZE));
//   qs.set("page", String(page));
//   qs.set("sort", SORT_TO_API[sort]);
//   const { data, meta } = await get<ApiSchool[]>(`/schools?${qs}`);
//   return {
//     schools: data.map(normalizeSchool),
//     total: meta?.total ?? data.length,
//     pages: meta?.pages ?? 1,
//   };
// }

import { notFound } from "next/navigation";
import type { ApiSchool } from "./api";
import { normalizeSchool, getSchoolExtras, type SchoolExtrasData } from "./api";
import {
  SCOPE_PAGE_SIZE,
  SORT_TO_API,
  type Scope,
  type ScopeSort,
} from "./scope";
import { SERVER_API_URL } from "./seo";

export async function loadSchoolExtras(
  id: number | string,
): Promise<SchoolExtrasData | null> {
  try {
    return await getSchoolExtras(id);
  } catch (error) {
    console.error(`Could not load extras for school ${id}:`, error);
    return null;
  }
}

/**
 * Strips heavy fields (galleries, long text, videos, class fees) so the Home Page
 * payload stays lightweight instead of 8.6 MB, eliminating the spinning loader.
 */
function toLightweightSchool(raw: ApiSchool): ApiSchool {
  return {
    id: raw.id,
    slug: raw.slug,
    name: raw.name ?? "Unnamed school",
    initials: raw.initials ?? "",
    city: raw.city ?? "",
    state: raw.state ?? "",
    area: raw.area ?? "",
    type: raw.type ?? "Day School",
    boards: raw.boards ?? [],
    classes: raw.classes ?? "",
    classLevels: raw.classLevels ?? [],
    gender: raw.gender ?? "Co-ed",
    session: raw.session ?? "2027-28",
    rating: raw.rating ?? 0,
    reviews: raw.reviews ?? 0,
    feeMin: raw.feeMin ?? 0,
    feeMax: raw.feeMax ?? raw.feeMin ?? 0,
    feeLabel: raw.feeLabel ?? "On request",
    hostel: raw.hostel ?? false,
    admissionsOpen: raw.admissionsOpen ?? true,
    international: raw.international ?? false,
    partner: raw.partner ?? false,
    pinRecommended: raw.pinRecommended ?? false,
    categories: raw.categories ?? [],
    facilities: raw.facilities ?? [],
    image: raw.image ?? "",
    views: raw.views ?? 0,
    description: "",
  };
}

/**
 * Loads schools safely for the Home Page.
 * - Caps at max 200 schools (plenty for the 15 cards shown on the home page).
 * - Strips heavy fields to keep payload ultra-fast (sub-second load).
 * - Returns [] immediately if the backend is down/sleeping instead of hanging.
 */
export async function loadSchools(): Promise<ApiSchool[]> {
  try {
    return await loadSchoolsUnsafe();
  } catch (e) {
    console.error("loadSchools failed, rendering without schools:", e);
    return [];
  }
}

async function loadSchoolsUnsafe(): Promise<ApiSchool[]> {
  const fetchPage = (page: number) =>
    get<ApiSchool[]>(
      `/schools?limit=100&sort=name&page=${page}`,
      3600, // cache for 1 hour
      ["schools"],
    );

  const first = await fetchPage(1);
  const all: ApiSchool[] = first.data
    .map(normalizeSchool)
    .map(toLightweightSchool);

  // Fetch at most page 2 so we don't spam 17 backend requests on large databases
  const pages = Math.min(first.meta?.pages ?? 1, 2);
  if (pages > 1) {
    const results = await Promise.allSettled(
      Array.from({ length: pages - 1 }, (_, i) => fetchPage(i + 2)),
    );
    for (const r of results) {
      if (r.status === "fulfilled") {
        all.push(...r.value.data.map(normalizeSchool).map(toLightweightSchool));
      }
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  return all.filter((s) => {
    const k = String(s.slug ?? s.id);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export interface NearestScope {
  label: string;
  query: string;
  scope: Scope;
  total: number;
}
export interface ScopeInfo {
  valid: boolean;
  label: string;
  total: number;
  scope: Scope;
  nearest_scopes: NearestScope[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * GET from backend with fast-fail 3-second timeout.
 */
async function get<T>(
  path: string,
  revalidate = 3600,
  tags: string[] = ["scope"],
  attempts = 1,
): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    let retryable = true;
    try {
      const res = await fetch(`${SERVER_API_URL}${path}`, {
        next: { revalidate, tags },
        signal: AbortSignal.timeout(3_000), // Max 3 seconds
      });
      if (res.ok) return res.json();
      lastError = new Error(`API ${res.status} for ${path}`);
      retryable = res.status >= 500 || res.status === 429;
    } catch (e) {
      lastError = e;
    }
    if (!retryable || i === attempts - 1) break;
    await sleep(300);
  }
  throw lastError;
}

/** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
export async function loadScope(scope: Scope): Promise<ScopeInfo> {
  const qs = new URLSearchParams(scope as Record<string, string>);
  const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
  if (!info.valid) notFound();
  return info;
}

/** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
export async function loadScopeByPath(
  parts: readonly string[],
): Promise<ScopeInfo> {
  const qs = new URLSearchParams({ path: parts.join("/") });
  const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data;
  if (!info.valid) notFound();
  return info;
}

/** The locked values go INTO the API call. Nothing is filtered on the client. */
export async function loadScopedSchools(
  scope: Scope,
  page: number,
  sort: ScopeSort,
) {
  const qs = new URLSearchParams(scope as Record<string, string>);
  qs.set("limit", String(SCOPE_PAGE_SIZE));
  qs.set("page", String(page));
  qs.set("sort", SORT_TO_API[sort]);
  const { data, meta } = await get<ApiSchool[]>(`/schools?${qs}`);
  return {
    schools: data.map(normalizeSchool),
    total: meta?.total ?? data.length,
    pages: meta?.pages ?? 1,
  };
}