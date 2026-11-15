// 'use client'
// import { Skeleton } from '@/components/ui/Loading'
// import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

// export function Card({ title, children, action }: Readonly<{ title?: string; children: ReactNode; action?: ReactNode }>) {
//   return (
//     <section className="ad-fade bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) p-5">
//       {(title || action) && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-[0.95rem] font-semibold text-(--ad-ink)">{title}</h2>{action}</div>}
//       {children}
//     </section>
//   )
// }

// const TONES: Record<string, string> = {
//   active: 'bg-emerald-50 text-emerald-700', approved: 'bg-emerald-50 text-emerald-700',
//   pending: 'bg-amber-50 text-amber-700', info_requested: 'bg-amber-50 text-amber-700',
//   draft: 'bg-slate-100 text-slate-600', new: 'bg-blue-50 text-blue-700', contacted: 'bg-emerald-50 text-emerald-700', closed: 'bg-slate-100 text-slate-500',
//   suspended: 'bg-rose-50 text-rose-700', rejected: 'bg-rose-50 text-rose-700', deleted: 'bg-slate-100 text-slate-500', archived: 'bg-slate-100 text-slate-500',
// }
// export const Badge = ({ value }: Readonly<{ value: string }>) => (
//   <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[value] ?? 'bg-slate-100 text-slate-700'}`}><i className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{value.replaceAll('_', ' ')}</span>
// )

// /** Loading / error / empty states in one place. */
// export function State({ loading, error, empty, children }: Readonly<{ loading: boolean; error: string | null; empty?: boolean; children: ReactNode }>) {
//   if (loading) return <div className="space-y-3 py-2" role="status" aria-label="Loading"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
//   if (error) return <p className="rounded-lg bg-rose-50 p-4 text-rose-700" role="alert">{error}</p>
//   if (empty) return <p className="py-8 text-center text-(--ad-muted)">Nothing to show yet.</p>
//   return <>{children}</>
// }

// export function Table({ head, children }: Readonly<{ head: string[]; children: ReactNode }>) {
//   return (
//     <div className="overflow-x-auto">
//       <table className="w-full text-left text-sm">
//         <thead><tr className="border-b border-(--ad-line) bg-slate-50/70 text-xs uppercase tracking-wide text-(--ad-muted)">{head.map((h) => <th key={h} className="px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
//         <tbody className="divide-y divide-(--ad-line) [&_tr]:transition-colors [&_tr:hover]:bg-[#f3f7ff]">{children}</tbody>
//       </table>
//     </div>
//   )
// }

// export const btn = 'rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) disabled:opacity-50'
// export const btnPrimary = 'rounded-xl bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-(--ad-primary-dark) disabled:opacity-50'
// export const input = 'w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 text-sm outline-none transition focus:border-(--ad-primary) focus:ring-4 focus:ring-(--ad-primary)/10'

// /** Confirmation dialog for sensitive actions. `askReason` adds a required text box. */
// export function ConfirmDialog({ open, title, message, askReason, onCancel, onConfirm }: Readonly<{ open: boolean; title: string; message: string; askReason?: boolean; onCancel: () => void; onConfirm: (reason: string) => void }>) {
//   const ref = useRef<HTMLDialogElement>(null)
//   const [reason, setReason] = useState('')
//   useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
//   return (
//     <dialog ref={ref} onClose={onCancel} className="m-auto w-[min(26rem,92vw)] rounded-3xl p-6 shadow-2xl backdrop:bg-[#0f1b3d]/40 backdrop:backdrop-blur-sm">
//       <h3 className="text-lg font-semibold text-(--ad-ink)">{title}</h3>
//       <p className="mt-1 text-sm text-slate-600">{message}</p>
//       {askReason && <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" className={`${input} mt-3`} rows={3} />}
//       <div className="mt-4 flex justify-end gap-2">
//         <button className={btn} onClick={onCancel}>Cancel</button>
//         <button className={btnPrimary} disabled={askReason && reason.trim().length < 3} onClick={() => { onConfirm(reason.trim()); setReason('') }}>Confirm</button>
//       </div>
//     </dialog>
//   )
// }

// /**
//  * Loads data on mount and whenever `reload()` is called.
//  * With `pollMs` it also re-fetches in the background (only while the tab is visible), so new
//  * sign-ups and registrations appear without refreshing the page.
//  */
// export function useLoad<T>(load: () => Promise<T>, deps: readonly unknown[], pollMs = 0) {
//   const [data, setData] = useState<T | null>(null)
//   const [error, setError] = useState<string | null>(null)
//   const [loading, setLoading] = useState(true)
//   const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
//   const loadRef = useRef(load)
//   loadRef.current = load

//   // eslint-disable-next-line react-hooks/exhaustive-deps
//   const run = useCallback((silent = false) => {
//     if (!silent) setLoading(true)
//     loadRef.current()
//       .then((d) => { setData(d); setError(null); setUpdatedAt(new Date()) })
//       .catch((e: unknown) => { if (!silent) setError(e instanceof Error ? e.message : 'Something went wrong') })
//       .finally(() => { if (!silent) setLoading(false) })
//   }, deps)

//   useEffect(() => { run() }, [run])
//   useEffect(() => {
//     if (!pollMs) return undefined
//     const tick = () => { if (document.visibilityState === 'visible') run(true) }
//     const id = setInterval(tick, pollMs)
//     document.addEventListener('visibilitychange', tick)
//     return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
//   }, [pollMs, run])
//   return { data, error, loading, updatedAt, reload: () => run() }
// }

// /** Small "Live" chip that shows when the data was last refreshed. */
// export function LiveBadge({ at: _at }: Readonly<{ at?: Date | null }>) {
//   return (
//     <span className="inline-flex items-center gap-2 rounded-full border border-(--ad-line) bg-white px-3 py-1 text-xs font-medium text-(--ad-muted)">
//       <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
//       Live{at ? ` · updated ${at.toLocaleTimeString('en-IN')}` : ''}
//     </span>
//   )
// }




















































// 'use client'
// import { Skeleton } from '@/components/ui/Loading'
// import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

// export function Card({ title, children, action }: Readonly<{ title?: string; children: ReactNode; action?: ReactNode }>) {
//   return (
//     <section className="ad-fade bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) p-5">
//       {(title || action) && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-[0.95rem] font-semibold text-(--ad-ink)">{title}</h2>{action}</div>}
//       {children}
//     </section>
//   )
// }

// const TONES: Record<string, string> = {
//   active: 'bg-emerald-50 text-emerald-700', approved: 'bg-emerald-50 text-emerald-700',
//   pending: 'bg-amber-50 text-amber-700', info_requested: 'bg-amber-50 text-amber-700',
//   draft: 'bg-slate-100 text-slate-600', new: 'bg-blue-50 text-blue-700', contacted: 'bg-emerald-50 text-emerald-700', closed: 'bg-slate-100 text-slate-500',
//   suspended: 'bg-rose-50 text-rose-700', rejected: 'bg-rose-50 text-rose-700', deleted: 'bg-slate-100 text-slate-500', archived: 'bg-slate-100 text-slate-500',
// }
// export const Badge = ({ value }: Readonly<{ value: string }>) => (
//   <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[value] ?? 'bg-slate-100 text-slate-700'}`}><i className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{value.replaceAll('_', ' ')}</span>
// )

// /** Loading / error / empty states in one place. */
// export function State({ loading, error, empty, children }: Readonly<{ loading: boolean; error: string | null; empty?: boolean; children: ReactNode }>) {
//   if (loading) return <div className="space-y-3 py-2" role="status" aria-label="Loading"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
//   if (error) return <p className="rounded-lg bg-rose-50 p-4 text-rose-700" role="alert">{error}</p>
//   if (empty) return <p className="py-8 text-center text-(--ad-muted)">Nothing to show yet.</p>
//   return <>{children}</>
// }

// export function Table({ head, children }: Readonly<{ head: string[]; children: ReactNode }>) {
//   return (
//     <div className="overflow-x-auto">
//       <table className="w-full text-left text-sm">
//         <thead><tr className="border-b border-(--ad-line) bg-slate-50/70 text-xs uppercase tracking-wide text-(--ad-muted)">{head.map((h) => <th key={h} className="px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
//         <tbody className="divide-y divide-(--ad-line) [&_tr]:transition-colors [&_tr:hover]:bg-[#f3f7ff]">{children}</tbody>
//       </table>
//     </div>
//   )
// }

// export const btn = 'rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) disabled:opacity-50'
// export const btnPrimary = 'rounded-xl bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-(--ad-primary-dark) disabled:opacity-50'
// export const input = 'w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 text-sm outline-none transition focus:border-(--ad-primary) focus:ring-4 focus:ring-(--ad-primary)/10'

// /** Confirmation dialog for sensitive actions. `askReason` adds a required text box. */
// export function ConfirmDialog({ open, title, message, askReason, onCancel, onConfirm }: Readonly<{ open: boolean; title: string; message: string; askReason?: boolean; onCancel: () => void; onConfirm: (reason: string) => void }>) {
//   const ref = useRef<HTMLDialogElement>(null)
//   const [reason, setReason] = useState('')
//   useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
//   return (
//     <dialog ref={ref} onClose={onCancel} className="m-auto w-[min(26rem,92vw)] rounded-3xl p-6 shadow-2xl backdrop:bg-[#0f1b3d]/40 backdrop:backdrop-blur-sm">
//       <h3 className="text-lg font-semibold text-(--ad-ink)">{title}</h3>
//       <p className="mt-1 text-sm text-slate-600">{message}</p>
//       {askReason && <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" className={`${input} mt-3`} rows={3} />}
//       <div className="mt-4 flex justify-end gap-2">
//         <button className={btn} onClick={onCancel}>Cancel</button>
//         <button className={btnPrimary} disabled={askReason && reason.trim().length < 3} onClick={() => { onConfirm(reason.trim()); setReason('') }}>Confirm</button>
//       </div>
//     </dialog>
//   )
// }

// /**
//  * Loads data on mount and whenever `reload()` is called.
//  * With `pollMs` it also re-fetches in the background (only while the tab is visible), so new
//  * sign-ups and registrations appear without refreshing the page.
//  */
// export function useLoad<T>(load: () => Promise<T>, deps: readonly unknown[], pollMs = 0) {
//   const [data, setData] = useState<T | null>(null)
//   const [error, setError] = useState<string | null>(null)
//   const [loading, setLoading] = useState(true)
//   const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
//   const loadRef = useRef(load)
//   loadRef.current = load

//   // eslint-disable-next-line react-hooks/exhaustive-deps
//   const run = useCallback((silent = false) => {
//     if (!silent) setLoading(true)
//     loadRef.current()
//       .then((d) => { setData(d); setError(null); setUpdatedAt(new Date()) })
//       .catch((e: unknown) => { if (!silent) setError(e instanceof Error ? e.message : 'Something went wrong') })
//       .finally(() => { if (!silent) setLoading(false) })
//   }, deps)

//   useEffect(() => { run() }, [run])
//   useEffect(() => {
//     if (!pollMs) return undefined
//     const tick = () => { if (document.visibilityState === 'visible') run(true) }
//     const id = setInterval(tick, pollMs)
//     document.addEventListener('visibilitychange', tick)
//     return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
//   }, [pollMs, run])
//   return { data, error, loading, updatedAt, reload: () => run() }
// }

// /** Small "Live" chip that shows when the data was last refreshed. */
// export function LiveBadge({ at: _at }: Readonly<{ at?: Date | null }>) {
//   return (
//     <span className="inline-flex items-center gap-2 rounded-full border border-(--ad-line) bg-white px-3 py-1 text-xs font-medium text-(--ad-muted)">
//       <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
//       Live{at ? ` · updated ${at.toLocaleTimeString('en-IN')}` : ''}
//     </span>
//   )
// }

"use client";
import { Skeleton } from "@/components/ui/Loading";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export function Card({
  title,
  children,
  action,
}: Readonly<{ title?: string; children: ReactNode; action?: ReactNode }>) {
  return (
    <section className="ad-fade min-w-0 rounded-(--ad-radius) border border-(--ad-line) bg-(--ad-card) p-4 shadow-(--ad-shadow) sm:p-5">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-(--ad-line) pb-3">
          <h2 className="text-[0.9375rem] font-semibold text-(--ad-ink)">
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  approved: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  info_requested: "bg-amber-50 text-amber-700",
  draft: "bg-slate-100 text-slate-600",
  new: "bg-blue-50 text-blue-700",
  contacted: "bg-emerald-50 text-emerald-700",
  closed: "bg-slate-100 text-slate-500",
  suspended: "bg-rose-50 text-rose-700",
  rejected: "bg-rose-50 text-rose-700",
  deleted: "bg-slate-100 text-slate-500",
  archived: "bg-slate-100 text-slate-500",
};
export const Badge = ({ value }: Readonly<{ value: string }>) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[value] ?? "bg-slate-100 text-slate-700"}`}
  >
    <i className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
    {value.replaceAll("_", " ")}
  </span>
);

/** Loading / error / empty states in one place. */
export function State({
  loading,
  error,
  empty,
  children,
}: Readonly<{
  loading: boolean;
  error: string | null;
  empty?: boolean;
  children: ReactNode;
}>) {
  if (loading)
    return (
      <div className="space-y-3 py-2" role="status" aria-label="Loading">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    );
  if (error)
    return (
      <p className="rounded-lg bg-rose-50 p-4 text-rose-700" role="alert">
        {error}
      </p>
    );
  if (empty)
    return (
      <p className="py-8 text-center text-(--ad-muted)">Nothing to show yet.</p>
    );
  return <>{children}</>;
}

export function Table({
  head,
  children,
}: Readonly<{ head: string[]; children: ReactNode }>) {
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0 sm:rounded-lg sm:border sm:border-(--ad-line)">
      <table className="w-full min-w-[40rem] text-left text-[0.8125rem] [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_th]:px-4">
        <thead>
          <tr className="border-b border-(--ad-line) bg-(--ad-bg) text-[0.6875rem] uppercase tracking-wider text-(--ad-muted)">
            {head.map((h, i) => (
              <th key={`${h || "col"}-${i}`} className="whitespace-nowrap py-2.5 font-semibold text-(--ad-muted)">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-(--ad-line) text-(--ad-ink) [&_tr]:transition-colors [&_tr:hover]:bg-(--ad-primary-soft)/40 [&_tr:hover]:text-(--ad-ink) [&_tr:active]:bg-(--ad-primary-soft)/60">
          {children}
        </tbody>
      </table>
    </div>
  );
}

const BTN =
  "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-[0.8125rem] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";
export const btn = `${BTN} border border-(--ad-line) bg-(--ad-card) text-(--ad-ink) hover:border-(--ad-primary) hover:text-(--ad-primary) hover:bg-(--ad-primary-soft)/40 active:bg-(--ad-primary-soft)/60`;
export const btnPrimary = `${BTN} bg-(--ad-primary) text-white shadow-sm hover:brightness-110 active:brightness-95 hover:text-white`;
export const btnDanger = `${BTN} border border-rose-300 dark:border-rose-900/50 bg-(--ad-card) text-rose-600 dark:text-rose-400 hover:border-rose-500 hover:bg-rose-500/10 hover:text-rose-500 active:bg-rose-500/20`;
export const input =
  "block h-10 w-full rounded-lg border border-(--ad-line) bg-(--ad-card) px-3 text-sm text-(--ad-ink) outline-none transition placeholder:text-(--ad-muted) hover:border-(--ad-primary)/60 focus:border-(--ad-primary) focus:ring-4 focus:ring-(--ad-primary)/15 disabled:bg-(--ad-bg) disabled:text-(--ad-muted)";
export const textarea = `${input} h-auto min-h-24 resize-y py-2.5 leading-relaxed`;

/** Page title row: title + short description on the left, actions on the right; stacks on phones. */
export function PageHeader({
  title,
  subtitle,
  actions,
}: Readonly<{ title: string; subtitle?: string; actions?: ReactNode }>) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1>{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm text-(--ad-muted)">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

/** Previous / Next with the total, aligned the same on every list. */
export function Pagination({
  page,
  pages,
  total,
  noun,
  onPage,
}: Readonly<{
  page: number;
  pages: number;
  total: number;
  noun: string;
  onPage: (p: number) => void;
}>) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] text-(--ad-muted)">
      <span>
        {total.toLocaleString("en-IN")} {noun} · page {page} of {pages}
      </span>
      <span className="flex gap-2">
        <button
          className={btn}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          className={btn}
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </span>
    </div>
  );
}

/** Confirmation dialog for sensitive actions. `askReason` adds a required text box. */
export function ConfirmDialog({
  open,
  title,
  message,
  askReason,
  onCancel,
  onConfirm,
}: Readonly<{
  open: boolean;
  title: string;
  message: string;
  askReason?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}>) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      className="m-auto w-[min(28rem,92vw)] rounded-2xl border border-(--ad-line) p-6 shadow-2xl backdrop:bg-slate-900/45 backdrop:backdrop-blur-[2px]"
    >
      <h3 className="text-base font-semibold text-(--ad-ink)">{title}</h3>
      <p className="mt-1.5 text-sm text-(--ad-muted)">{message}</p>
      {askReason && (
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (required)"
          className={`${textarea} mt-3`}
          rows={3}
        />
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className={btn} onClick={onCancel}>
          Cancel
        </button>
        <button
          className={btnPrimary}
          disabled={askReason && reason.trim().length < 3}
          onClick={() => {
            onConfirm(reason.trim());
            setReason("");
          }}
        >
          Confirm
        </button>
      </div>
    </dialog>
  );
}

/**
 * Loads data on mount and whenever `reload()` is called.
 * With `pollMs` it also re-fetches in the background (only while the tab is visible), so new
 * sign-ups and registrations appear without refreshing the page.
 */
export function useLoad<T>(
  load: () => Promise<T>,
  deps: readonly unknown[],
  pollMs = 0,
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    loadRef
      .current()
      .then((d) => {
        setData(d);
        setError(null);
        setUpdatedAt(new Date());
      })
      .catch((e: unknown) => {
        if (!silent)
          setError(e instanceof Error ? e.message : "Something went wrong");
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, deps);

  useEffect(() => {
    run();
  }, [run]);
  useEffect(() => {
    if (!pollMs) return undefined;
    const tick = () => {
      if (document.visibilityState === "visible") run(true);
    };
    const id = setInterval(tick, pollMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [pollMs, run]);
  return { data, error, loading, updatedAt, reload: () => run() };
}

/** Normal clean real-world clock that ticks every second and displays standard 12-hour time and date. */
export function NormalClock({ className }: Readonly<{ className?: string }>) {
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    setMounted(true);
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }),
      );
      setDate(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 py-1.5 text-xs text-(--ad-ink) shadow-xs ${className ?? ""}`}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span className="font-mono tabular-nums font-semibold">
        {mounted ? time : "--:--:--"}
      </span>
      <span className="text-(--ad-muted)">·</span>
      <span className="text-xs text-(--ad-muted)">
        {mounted ? date : "..."}
      </span>
    </div>
  );
}

/** Small "Live" chip that shows live status and optional timestamp. */
export function LiveBadge({ at }: Readonly<{ at?: Date | null }>) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-(--ad-line) bg-(--ad-card) px-3 py-1 text-xs font-medium text-(--ad-muted)">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      Live{at ? ` · updated ${at.toLocaleTimeString('en-IN')}` : ''}
    </span>
  );
}
