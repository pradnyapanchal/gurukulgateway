"use client";

/**
 * Types, API calls and the browser-side template renderer for the admin SEO page (/admin/seo).
 * The renderer is a line-for-line port of backend/core/seo.py (render_template / tidy / validate_template) so the preview that updates
 * while typing is identical to what the backend will publish. The backend re-validates every save, so this is a convenience, not a trust boundary.
 */
import { api, ApiFail } from "./admin-api";

export interface SeoRow {
  id: number;
  name: string;
  branchName: string;
  city: string;
  state: string;
  slug: string;
  type: string;
  status: string;
  url: string;
  title: string;
  description: string;
  titleSource: string;
  descriptionSource: string;
  fallbacks: string[];
  variables: Record<string, string>;
  titleTemplate: string;
  descriptionTemplate: string;
  titleOverrideEnabled: boolean;
  titleOverride: string;
  descriptionOverrideEnabled: boolean;
  descriptionOverride: string;
  noindex: boolean;
  /** Changes on every save. Sent back with the next save so a stale form can never overwrite someone else's edit. */
  version: string;
}
export interface SeoMeta {
  variables: { name: string; label: string }[];
  limits: {
    titleWarn: number;
    titleMax: number;
    descWarn: number;
    descMax: number;
    templateMax: number;
  };
  fallbacks: Record<string, string>;
  types: string[];
  boards: string[];
  statuses: string[];
  states: string[];
  cities: Record<string, string[]>;
  templates: {
    id: number;
    name: string;
    titleTemplate: string;
    descriptionTemplate: string;
    scope: Record<string, string>;
    isDefault: boolean;
  }[];
  defaultTemplate: DefaultTemplate;
}
export interface DefaultTemplate {
  id: number | null;
  titleTemplate: string;
  descriptionTemplate: string;
  isBuiltin: boolean;
  version: string;
  updatedBy: string;
}
export interface SeoFilters {
  q: string;
  state: string;
  type: string;
  override: string;
  page: number;
}
export interface BulkResult {
  total: number;
  updated: number;
  will_update: number;
  skipped: number;
  failed: number;
  conflicts: number;
  mass_noindex: boolean;
  duplicate_titles: number;
  duplicate_descriptions: number;
  reasons: { reason: string; count: number }[];
  dry_run: boolean;
}
export interface PreviewResult {
  title: string;
  description: string;
  errors: string[];
  warnings: string[];
  fallbacks: string[];
  requestId?: number;
}
/** true = the public site's cache was purged, false = the purge call failed (page still refreshes within 60 s), null = not configured / nothing changed. */
export type Revalidated = boolean | null;

type Wrapped<T> = {
  success: boolean;
  data: T;
  meta?: { total: number; page: number; pages: number; limit: number };
  revalidated?: Revalidated;
  changed?: boolean;
};

export const seoApi = {
  meta: () => api<Wrapped<SeoMeta>>("/admin/seo/meta"),
  schools: (f: SeoFilters, limit = 25) => {
    const p = new URLSearchParams({
      page: String(f.page),
      limit: String(limit),
    });
    if (f.q.trim()) p.set("q", f.q.trim());
    if (f.state) p.set("state", f.state);
    if (f.type) p.set("type", f.type);
    if (f.override) p.set("override", f.override);
    return api<Wrapped<SeoRow[]>>(`/admin/seo/schools?${p}`);
  },
  saveSchool: (id: number, body: Record<string, unknown>) =>
    api<Wrapped<SeoRow>>(`/admin/seo/schools/${id}`, "PATCH", body),
  resetSchool: (id: number) =>
    api<Wrapped<SeoRow>>(`/admin/seo/schools/${id}/reset`, "POST", {}),
  saveDefault: (body: {
    titleTemplate: string;
    descriptionTemplate: string;
    version: string;
  }) =>
    api<Wrapped<DefaultTemplate>>("/admin/seo/default-template", "PUT", body),
  preview: (body: {
    titleTemplate: string;
    descriptionTemplate: string;
    schoolId: number | null;
    requestId: number;
  }) => api<Wrapped<PreviewResult>>("/admin/seo/preview", "POST", body),
  bulk: (body: {
    action: string;
    selection: unknown;
    options: Record<string, unknown>;
    dryRun: boolean;
    confirmReplace?: boolean;
  }) => api<Wrapped<BulkResult>>("/admin/seo/bulk", "POST", body),
};

// ---------------------------------------------------------------------------------------------- renderer (port of core/seo.py)
const PLACEHOLDER = /\{([^{}]*)\}/g;

export function tidy(text: string, hadFallback: boolean): string {
  let s = text.replace(/\s+/g, " ");
  if (hadFallback) {
    s = s.replace(/\b(?:in|at|of|from)\s*(?=[,.|]|$)/gi, "");
    s = s.replace(/([,;])\s*(?=[,;])/g, "");
    s = s.replace(/[,;]\s*(?=\|)/g, " ");
    s = s.replace(/(\|\s*)(?=\|)/g, "");
  }
  s = s.replace(/\s+([,.;:])/g, "$1");
  s = s.replace(/^[\s,;|:\-–]+|[\s,;|:\-–]+$/g, "");
  return s.replace(/\s+/g, " ").trim();
}

/** Fills {variables}. `missing` lists variables that had no value (they are tidied away or replaced by a safe fallback). */
export function renderTemplate(
  text: string,
  vars: Record<string, string>,
  fallbacks: Record<string, string>,
  known: readonly string[],
): { text: string; missing: string[] } {
  const missing: string[] = [];
  const out = (text || "").replace(PLACEHOLDER, (_m, name: string) => {
    if (!known.includes(name)) return "";
    const v = (vars[name] ?? "").trim();
    if (!v) {
      missing.push(name);
      return fallbacks[name] ?? "";
    }
    return v;
  });
  return { text: tidy(out, missing.length > 0), missing };
}

/** Same rules as seo.validate_template: empty text, unknown {variables}, unclosed braces, too long. Empty list = valid. */
export function validateTemplate(
  text: string,
  label: string,
  known: readonly string[],
  max: number,
): string[] {
  const errors: string[] = [];
  if (!text.trim()) return [`${label} is empty.`];
  if (text.length > max)
    errors.push(`${label} is longer than ${max} characters.`);
  for (const m of text.matchAll(PLACEHOLDER)) {
    const name = m[1] ?? "";
    if (!known.includes(name))
      errors.push(`${label}: unknown variable {${name}}.`);
  }
  const rest = text.replace(PLACEHOLDER, "");
  if (rest.includes("{") || rest.includes("}"))
    errors.push(
      `${label}: a curly brace is not closed. Variables look like {city}.`,
    );
  return errors;
}

/** Same rules as seo.validate_override. */
export function validateOverride(
  kind: "title" | "description",
  enabled: boolean,
  text: string,
  max: number,
): string[] {
  const t = text.trim();
  const errs: string[] = [];
  if (t.includes("{") || t.includes("}"))
    errs.push(
      `The custom ${kind} cannot contain { }. It is shown exactly as typed; use a template for variables.`,
    );
  if (t.length > max)
    errs.push(`The custom ${kind} is ${t.length} characters (maximum ${max}).`);
  if (enabled && !t)
    errs.push(`Type the custom ${kind}, or turn its override off.`);
  return errs;
}

export type Level = "ok" | "warn" | "error";
export function lengthLevel(len: number, warn: number, max: number): Level {
  return (
    len > max ? "error"
    : len > warn ? "warn"
    : "ok"
  );
}

export const errMessage = (e: unknown): string =>
  e instanceof Error ? e.message : "Something went wrong";

/** Every message the backend returned for a rejected save (it lists each validation problem separately). */
export const errList = (e: unknown): string[] =>
  e instanceof ApiFail && e.details?.["seo"]?.length ?
    e.details["seo"]
  : [errMessage(e)];
export const isConflict = (e: unknown): boolean =>
  e instanceof ApiFail && e.status === 409;
