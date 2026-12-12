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
): Promise<{ data: T; meta?: { total: number; pages: number; page: number } } | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, {
      ...(process.env.NEXT_PHASE === "phase-production-build" ? { next: { revalidate: 0, tags: ["scope"] } } : { cache: "no-store" as const }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      console.warn(`[Scope API] HTTP ${res.status} for ${path}`);
      return null;
    }
    return res.json();
  } catch (err) {
    console.warn(`[Scope API] Fetch failed or timed out for ${path}:`, err);
    return null;
  }
}

/** Fallback scope generator so pages never throw a 500 error when Render backend is waking up */
function fallbackScopeInfo(parts: readonly string[]): ScopeInfo {
  const scope: Scope = {};
  const segs = parts.map((p) => p.toLowerCase());
  
  if (segs.includes("boarding") || segs.some((s) => s.includes("boarding"))) {
    scope.type = "Boarding School";
  } else if (segs.includes("day") || segs.some((s) => s.includes("day"))) {
    scope.type = "Day School";
  } else if (segs.includes("play") || segs.some((s) => s.includes("play"))) {
    scope.type = "Play School";
  }

  if (segs.some((s) => s.includes("cbse"))) scope.board = "CBSE";
  else if (segs.some((s) => s.includes("icse"))) scope.board = "ICSE";
  else if (segs.some((s) => s.includes("ib"))) scope.board = "IB";

  const first = segs[0];
  if (first && first !== "india") {
    scope.state = first.charAt(0).toUpperCase() + first.slice(1);
  }

  const label = [
    scope.board,
    scope.type ? scope.type.replace(/ School$/, "") : "",
    "Schools",
    scope.state ? `in ${scope.state}` : "in India",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    valid: true,
    label,
    total: 0,
    scope,
    nearest_scopes: [],
  };
}

/** Validates the scope on the server. Unknown values -> 404 page (never an empty page that looks valid). */
export async function loadScope(scope: Scope): Promise<ScopeInfo> {
  const qs = new URLSearchParams(scope as Record<string, string>);
  const res = await get<ScopeInfo>(`/schools/scope?${qs}`);
  if (!res?.data) {
    return {
      valid: true,
      label: "Schools in India",
      total: 0,
      scope,
      nearest_scopes: [],
    };
  }
  if (!res.data.valid) notFound();
  return res.data;
}

/** Clean URL version: /schools-in/maharashtra/cbse-boarding -> parts ['maharashtra','cbse-boarding']. Unknown path -> 404. */
export async function loadScopeByPath(
  parts: readonly string[],
): Promise<ScopeInfo> {
  const qs = new URLSearchParams({ path: parts.join("/") });
  const res = await get<ScopeInfo>(`/schools/scope?${qs}`);
  if (!res?.data) {
    // If backend is sleeping or timed out, gracefully return fallback scope rather than throwing a 500 error!
    return fallbackScopeInfo(parts);
  }
  if (!res.data.valid) notFound();
  return res.data;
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
  const res = await get<ApiSchool[]>(`/schools?${qs}`);
  const data = res?.data || [];
  const meta = res?.meta;
  return {
    schools: data.map(normalizeSchool),
    total: meta?.total ?? data.length,
    pages: meta?.pages ?? 1,
  };
}
