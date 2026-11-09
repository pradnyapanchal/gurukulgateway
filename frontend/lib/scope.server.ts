import { notFound } from "next/navigation";
import type { ApiSchool } from "./api";
import { normalizeSchool } from "./api";
import {
  SCOPE_PAGE_SIZE,
  SORT_TO_API,
  type Scope,
  type ScopeSort,
} from "./scope";
import { SERVER_API_URL } from "./seo";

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
async function get<T>(
  path: string,
): Promise<{ data: T; meta?: { total: number; pages: number; page: number } }> {
  const res = await fetch(`${SERVER_API_URL}${path}`, {
    next: { revalidate: 60, tags: ["scope"] },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  return res.json();
}

/**
 * Loads all schools for the root layout and shared SchoolsProvider.
 * Uses the existing paginated API client and school normalization.
 */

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
