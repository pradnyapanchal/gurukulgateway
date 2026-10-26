"use client";
import { useEffect, useState, type ReactNode } from "react";
import { lengthLevel, type Level, type Revalidated } from "@/lib/seo-admin";

const LEVEL_TEXT: Record<Level, string> = {
  ok: "text-emerald-700",
  warn: "text-amber-600",
  error: "text-rose-600",
};

/** "47 / 60": green while short, amber past the recommended length, red past the hard limit. */
export function CharCounter({
  value,
  warn,
  max,
  label,
}: Readonly<{ value: string; warn: number; max: number; label: string }>) {
  const n = value.trim().length;
  const level = lengthLevel(n, warn, max);
  return (
    <span
      className={`text-xs font-medium tabular-nums ${LEVEL_TEXT[level]}`}
      aria-live="polite"
      aria-label={`${label}: ${n} characters, recommended up to ${warn}, maximum ${max}`}
    >
      {n} / {warn}
      {level === "error" ? ` (max ${max})` : ""}
    </span>
  );
}

/** Search-result style preview. The description is shown in full here and in its own labelled box on the editor. */
export function SerpPreview({
  title,
  url,
  description,
  titleLimit,
  descLimit,
}: Readonly<{ title: string; url: string; description: string; titleLimit: number; descLimit: number }>) {
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return (
    <div className="rounded-xl border border-(--ad-line) bg-white p-4" aria-label="Search result preview">
      <p className="truncate text-xs text-emerald-700">{url}</p>
      <p className="mt-0.5 text-lg leading-snug text-[#1a0dab]">
        {title ? cut(title, titleLimit) : <span className="text-slate-400">(empty title)</span>}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        {description ? cut(description, descLimit) : <span className="text-slate-400">(empty description)</span>}
      </p>
    </div>
  );
}

/** Clickable {variable} chips. Clicking inserts the variable where the cursor is in the field you last used. */
export function VariableChips({
  variables,
  onInsert,
}: Readonly<{ variables: { name: string; label: string }[]; onInsert: (name: string) => void }>) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Insert a variable">
      {variables.map((v) => (
        <button
          key={v.name}
          type="button"
          title={v.label}
          onClick={() => onInsert(v.name)}
          className="rounded-md border border-(--ad-line-strong) bg-slate-50 px-2 py-1 font-mono text-[0.6875rem] text-(--ad-ink) transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft) hover:text-(--ad-primary)"
        >
          {`{${v.name}}`}
        </button>
      ))}
    </div>
  );
}

/** Inserts `{name}` at the caret of a controlled input/textarea, then restores focus + caret. */
export function insertAtCaret(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  current: string,
  name: string,
  set: (v: string) => void,
) {
  const token = `{${name}}`;
  const start = el?.selectionStart ?? current.length;
  const end = el?.selectionEnd ?? current.length;
  set(current.slice(0, start) + token + current.slice(end));
  requestAnimationFrame(() => {
    el?.focus();
    el?.setSelectionRange(start + token.length, start + token.length);
  });
}

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

/** One honest status line: it only says "Saved" after the backend has confirmed. */
export function SaveStatus({
  state,
  revalidated,
  savedAt,
}: Readonly<{ state: SaveState; revalidated: Revalidated; savedAt: Date | null }>) {
  if (state === "saving")
    return <span className="text-xs font-medium text-(--ad-muted)" role="status">Saving…</span>;
  if (state === "dirty")
    return <span className="text-xs font-semibold text-amber-600" role="status">Unsaved changes</span>;
  if (state === "error")
    return <span className="text-xs font-semibold text-rose-600" role="status">Not saved</span>;
  if (state === "saved") {
    const when = savedAt ? ` at ${savedAt.toLocaleTimeString("en-IN")}` : "";
    return (
      <span className="text-xs font-semibold text-emerald-700" role="status">
        Saved{when}
        {revalidated === true && " · live site updated"}
        {revalidated === false && " · site refresh failed, it will catch up within a minute"}
        {revalidated === null && " · live site refreshes within a minute (SEO_REVALIDATE_SECRET not set)"}
      </span>
    );
  }
  return <span className="text-xs text-(--ad-muted)">All changes saved</span>;
}

/** Warn before closing the tab / navigating away while there are unsaved edits. */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return undefined;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
}

/** Debounced copy of a value: changes only after `ms` of quiet. */
export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}

export const Field = ({
  label,
  hint,
  right,
  children,
  htmlFor,
}: Readonly<{ label: string; hint?: string; right?: ReactNode; children: ReactNode; htmlFor?: string }>) => (
  <div>
    <div className="mb-1 flex items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[0.8125rem] font-semibold text-(--ad-ink)">{label}</label>
      {right}
    </div>
    {children}
    {hint && <p className="mt-1 text-xs text-(--ad-muted)">{hint}</p>}
  </div>
);

export const Problems = ({ items, tone = "error" }: Readonly<{ items: string[]; tone?: "error" | "warn" }>) =>
  items.length === 0 ? null : (
    <ul
      className={`mt-2 space-y-0.5 rounded-lg px-3 py-2 text-xs ${tone === "error" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {items.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  );
