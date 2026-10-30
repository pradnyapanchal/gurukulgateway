"use client";
import { useEffect, type ChangeEvent, type ReactNode } from "react";
import { btn, btnDanger, input, textarea } from "./ui";

/* Form building blocks for the admin screens: one label style, one control height (40px), one spacing scale.
   Every grid collapses to a single column on phones, so nothing overflows at 320px. */

// export function FormField({
//   label,
//   hint,
//   error,
//   required,
//   className = "",
//   children,
// }: Readonly<{
//   label: string;
//   hint?: string;
//   error?: string;
//   required?: boolean;
//   className?: string;
//   children: ReactNode;
// }>) {

export function FormField({
  label,
  hint,
  error,
  required,
  className = "",
  children,
}: Readonly<{
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
}>) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-[0.8125rem] font-medium text-(--ad-ink)">
        {label}
        {required && (
          <span className="ml-0.5 text-rose-600" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {children}
      {hint && !error && (
        <span className="mt-1 block text-xs text-(--ad-muted)">{hint}</span>
      )}
      {error && (
        <span className="mt-1 block text-xs text-rose-700" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

// type Common = {
//   label: string;
//   hint?: string;
//   error?: string;
//   required?: boolean;
//   className?: string;
// };
// type Change = (v: string) => void;

type Common = {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  className?: string | undefined;
};
type Change = (v: string) => void;

export function TextField({
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  type = "text",
  placeholder,
  maxLength,
  inputMode,
}: Readonly<
  Common & {
    value: string;
    onChange: Change;
    type?: string;
    placeholder?: string;
    maxLength?: number;
    inputMode?: "text" | "numeric" | "decimal" | "tel" | "email" | "url";
  }
>) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className ?? ""}
    >
      <input
        className={input}
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          onChange(e.target.value)
        }
      />
    </FormField>
  );
}

export function NumberField(
  props: Readonly<
    Common & {
      value: string;
      onChange: Change;
      placeholder?: string;
      decimal?: boolean;
    }
  >,
) {
  const { decimal, ...rest } = props;
  return <TextField {...rest} inputMode={decimal ? "decimal" : "numeric"} />;
}

export function SelectField({
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  options,
}: Readonly<
  Common & {
    value: string;
    onChange: Change;
    options: ReadonlyArray<string | { value: string; label: string }>;
  }
>) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className ?? ""}
    >
      <select
        className={input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </FormField>
  );
}

export function AreaField({
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  rows = 4,
  placeholder,
  maxLength,
}: Readonly<
  Common & {
    value: string;
    onChange: Change;
    rows?: number;
    placeholder?: string;
    maxLength?: number;
  }
>) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className ?? ""}
    >
      <textarea
        className={textarea}
        rows={rows}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </FormField>
  );
}

/** One item per line (highlights, awards, documents, steps ...). Blank lines are dropped when you save. */
export function LinesField({
  label,
  hint,
  className,
  value,
  onChange,
  rows = 5,
  placeholder,
}: Readonly<
  Omit<Common, "error" | "required"> & {
    value: string[];
    onChange: (v: string[]) => void;
    rows?: number;
    placeholder?: string;
  }
>) {
  return (
    <FormField
      label={label}
      hint={hint ?? "One per line."}
      className={className ?? ""}
    >
      <textarea
        className={textarea}
        rows={rows}
        value={value.join("\n")}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
    </FormField>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
  className = "",
}: Readonly<{
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}>) {
  return (
    <label
      className={`flex min-h-10 cursor-pointer items-start gap-3 rounded-lg border border-(--ad-line) bg-white px-3 py-2.5 transition hover:border-(--ad-line-strong) has-checked:border-(--ad-primary)/40 has-checked:bg-(--ad-primary-soft) ${className}`}
    >
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-(--ad-primary)"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="min-w-0 leading-snug">
        <span className="block text-[0.8125rem] font-medium text-(--ad-ink)">
          {label}
        </span>
        {hint && (
          <span className="block text-xs text-(--ad-muted)">{hint}</span>
        )}
      </span>
    </label>
  );
}

/** Titled block inside a tab. */
export function Section({
  title,
  description,
  children,
}: Readonly<{ title: string; description?: string; children: ReactNode }>) {
  return (
    <div className="space-y-4 border-t border-(--ad-line) pt-5 first:border-t-0 first:pt-0">
      <div>
        <h3 className="text-sm font-semibold text-(--ad-ink)">{title}</h3>
        {description && (
          <p className="mt-0.5 max-w-3xl text-[0.8125rem] text-(--ad-muted)">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

export const Grid = ({
  children,
  cols = 3,
}: Readonly<{ children: ReactNode; cols?: 2 | 3 | 4 }>) => (
  <div
    className={`grid gap-x-4 gap-y-4 sm:grid-cols-2 ${
      cols === 3 ? "xl:grid-cols-3"
      : cols === 4 ? "lg:grid-cols-3 2xl:grid-cols-4"
      : ""
    }`}
  >
    {children}
  </div>
);

/** Tab strip. Scrolls sideways on small screens instead of wrapping. */
export function Tabs({
  tabs,
  active,
  onChange,
}: Readonly<{
  tabs: ReadonlyArray<{ id: string; label: string; count?: number }>;
  active: string;
  onChange: (id: string) => void;
}>) {
  return (
    <div
      className="ad-tabs border-b border-(--ad-line)"
      role="tablist"
      aria-label="School sections"
    >
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange(t.id)}
            className={`ad-tab -mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3.5 text-[0.8125rem] font-semibold transition ${on ? "border-(--ad-primary) text-(--ad-primary)" : "border-transparent text-(--ad-muted) hover:text-(--ad-ink)"}`}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span
                className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.6875rem] ${on ? "bg-(--ad-primary) text-white" : "bg-slate-200 text-slate-700"}`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type Row = Record<string, string | boolean>;
export interface Column {
  key: string;
  label: string;
  kind?: "text" | "number" | "select" | "check" | "area";
  options?: readonly string[];
  span?: 1 | 2 | 3 | 4;
  placeholder?: string;
}
const SPAN = {
  1: "",
  2: "sm:col-span-2",
  3: "sm:col-span-2 xl:col-span-3",
  4: "sm:col-span-2 xl:col-span-4",
} as const;

/** Add / edit / remove table rows (class fees, results, videos, FAQs ...). Each row is a card with labelled cells that reflow by screen width. */
export function RowsEditor({
  rows,
  onChange,
  columns,
  blank,
  addLabel,
  emptyText,
  noun = "Row",
  extra,
}: Readonly<{
  rows: Row[];
  onChange: (rows: Row[]) => void;
  columns: readonly Column[];
  blank: Row;
  addLabel: string;
  emptyText: string;
  noun?: string;
  extra?: ReactNode;
}>) {
  const set = (i: number, key: string, v: string | boolean) =>
    onChange(rows.map((r, n) => (n === i ? { ...r, [key]: v } : r)));
  return (
    <div className="space-y-3">
      {rows.length === 0 && (
        <p className="rounded-lg border border-dashed border-(--ad-line-strong) bg-slate-50 px-4 py-6 text-center text-[0.8125rem] text-(--ad-muted)">
          {emptyText}
        </p>
      )}
      {rows.map((r, i) => (
        <div
          key={i}
          className="rounded-xl border border-(--ad-line) bg-slate-50/60 p-3.5 sm:p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-(--ad-muted)">
              {noun} {i + 1}
            </span>
            <button
              type="button"
              className={`${btnDanger} h-8 px-3 text-xs`}
              onClick={() => onChange(rows.filter((_, n) => n !== i))}
            >
              Remove
            </button>
          </div>
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
            {columns.map((c) => {
              const v = r[c.key];
              const span = SPAN[c.span ?? 1];
              if (c.kind === "check")
                return (
                  <Toggle
                    key={c.key}
                    label={c.label}
                    checked={v === true}
                    onChange={(x) => set(i, c.key, x)}
                    className={`self-end ${span}`}
                  />
                );
              if (c.kind === "select")
                return (
                  <SelectField
                    key={c.key}
                    label={c.label}
                    className={span}
                    value={String(v ?? "")}
                    options={c.options ?? []}
                    onChange={(x) => set(i, c.key, x)}
                  />
                );
              if (c.kind === "area")
                return (
                  <AreaField
                    key={c.key}
                    label={c.label}
                    className={span}
                    rows={3}
                    value={String(v ?? "")}
                    placeholder={c.placeholder ?? ""}
                    onChange={(x) => set(i, c.key, x)}
                  />
                );
              return (
                <TextField
                  key={c.key}
                  label={c.label}
                  className={span}
                  value={String(v ?? "")}
                  placeholder={c.placeholder ?? ""}
                  inputMode={c.kind === "number" ? "decimal" : "text"}
                  onChange={(x) => set(i, c.key, x)}
                />
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btn}
          onClick={() => onChange([...rows, { ...blank }])}
        >
          + {addLabel}
        </button>
        {extra}
      </div>
    </div>
  );
}

/** Bottom-of-screen message after Save: green on success, red on error; closes itself. */
export function Toast({
  message,
  tone,
  onClose,
}: Readonly<{
  message: string | null;
  tone: "ok" | "error";
  onClose: () => void;
}>) {
  useEffect(() => {
    if (!message || tone === "error") return undefined;
    const t = setTimeout(onClose, 4500);
    return () => clearTimeout(t);
  }, [message, tone, onClose]);
  if (!message) return null;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-xl items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg sm:bottom-24 ${tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}
    >
      <span className="min-w-0 flex-1 whitespace-pre-line">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="shrink-0 font-semibold opacity-70 hover:opacity-100"
      >
        ✕
      </button>
    </div>
  );
}
