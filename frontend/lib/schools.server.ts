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
//  * Every school as a LIGHT card record (?light=1, 300 per page).
//  * - Page 1 must succeed (it also tells us how many pages exist); otherwise this throws.
//  * - If the backend is older and rejects light mode (HTTP 400), fall back to the old full list (100 per page)
//  *   so a deploy-order mistake never breaks the build.
//  * - All remaining pages are fetched in parallel; a page that still fails is skipped and logged.
//  * - Cached for 5 minutes (ISR); clear it with revalidateTag("schools").
//  */
// export async function loadSchools(): Promise<ApiSchool[]> {
//   let light = true;

//   const fetchPage = (page: number) =>
//     get<ApiSchool[]>(
//       light ?
//         `/schools?light=1&limit=300&sort=name&page=${page}`
//       : `/schools?limit=100&sort=name&page=${page}`,
//       300, // remember for 5 minutes
//       ["schools"], // lets you clear this cache later with revalidateTag("schools")
//     );

//   let first: Awaited<ReturnType<typeof fetchPage>>;
//   try {
//     first = await fetchPage(1);
//   } catch (e) {
//     if (!String(e).includes("API 400")) throw e;
//     light = false; // backend not updated yet: use the old list
//     console.warn(
//       "loadSchools: backend has no light mode yet, using the full list",
//     );
//     first = await fetchPage(1);
//   }

//   const all: ApiSchool[] = first.data.map(normalizeSchool);
//   const pages = Math.min(first.meta?.pages ?? 1, 40);

//   const rest = await Promise.allSettled(
//     Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchPage(i + 2)),
//   );
//   for (const [i, r] of rest.entries()) {
//     if (r.status === "fulfilled")
//       all.push(...r.value.data.map(normalizeSchool));
//     else console.error(`loadSchools: page ${i + 2} failed`, r.reason);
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
//   attempts = 4,
// ): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
//   let lastError: unknown;
//   for (let i = 0; i < attempts; i++) {
//     let retryable = true;
//     try {
//       const res = await fetch(`${SERVER_API_URL}${path}`, {
//         next: { revalidate, tags },
//         signal: AbortSignal.timeout(20_000),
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
 * Every school as a LIGHT card record (?light=1, 300 per page), like VidyaVista.
 * - Page 1 must succeed (it also tells us how many pages exist); otherwise this throws.
 * - If the backend is older and rejects light mode (HTTP 400), fall back to the old full list (100 per page)
 *   so a deploy-order mistake never breaks the build.
 * - All remaining pages are fetched in parallel; a page that still fails is skipped and logged.
 * - Cached for 5 minutes (ISR); clear it with revalidateTag("schools").
 */
export async function loadSchools(): Promise<ApiSchool[]> {
  let light = true;

  const fetchPage = (page: number) =>
    get<ApiSchool[]>(
      light ?
        `/schools?light=1&limit=300&sort=name&page=${page}`
      : `/schools?limit=100&sort=name&page=${page}`,
      300, // remember for 5 minutes
      ["schools"], // lets you clear this cache later with revalidateTag("schools")
    );

  let first: Awaited<ReturnType<typeof fetchPage>>;
  try {
    first = await fetchPage(1);
  } catch (e) {
    if (!String(e).includes("API 400")) throw e;
    light = false; // backend not updated yet: use the old list
    console.warn(
      "loadSchools: backend has no light mode yet, using the full list",
    );
    first = await fetchPage(1);
  }

  const all: ApiSchool[] = first.data.map(normalizeSchool);
  const pages = Math.min(first.meta?.pages ?? 1, 40);

  const rest = await Promise.allSettled(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchPage(i + 2)),
  );
  for (const [i, r] of rest.entries()) {
    if (r.status === "fulfilled")
      all.push(...r.value.data.map(normalizeSchool));
    else console.error(`loadSchools: page ${i + 2} failed`, r.reason);
  }

  // Paging can return the same school twice, so keep one copy of each.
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
 * GET from the backend with retries.
 * Retries network errors, timeouts, 429 and 5xx (502/503/504 are common while a backend wakes up).
 * Never retries 4xx like 404.
 */
async function get<T>(
  path: string,
  revalidate = 60,
  tags: string[] = ["scope"],
  attempts = 4,
): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    let retryable = true;
    try {
      const res = await fetch(`${SERVER_API_URL}${path}`, {
        next: { revalidate, tags },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) return res.json();
      lastError = new Error(`API ${res.status} for ${path}`);
      retryable = res.status >= 500 || res.status === 429;
    } catch (e) {
      lastError = e; // network error or timeout: retry
    }
    if (!retryable || i === attempts - 1) break;
    await sleep(500 * 2 ** i); // 0.5s, 1s, 2s
  }
  throw lastError;
}

/** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
export async function loadScope(scope: Scope): Promise<ScopeInfo> {
  const qs = new URLSearchParams(scope as Record<string, string>);
  const info = (await get<ScopeInfo>(`/schools/scope?${qs}`)).data; // backend down = 500, not a fake 404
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
