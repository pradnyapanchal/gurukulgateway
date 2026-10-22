'use client'
import { Skeleton } from '@/components/ui/Loading'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

export function Card({ title, children, action }: Readonly<{ title?: string; children: ReactNode; action?: ReactNode }>) {
  return (
    <section className="ad-fade bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) p-5">
      {(title || action) && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-[0.95rem] font-semibold text-(--ad-ink)">{title}</h2>{action}</div>}
      {children}
    </section>
  )
}

const TONES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700', approved: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700', info_requested: 'bg-amber-50 text-amber-700',
  draft: 'bg-slate-100 text-slate-600', new: 'bg-blue-50 text-blue-700', contacted: 'bg-emerald-50 text-emerald-700', closed: 'bg-slate-100 text-slate-500',
  suspended: 'bg-rose-50 text-rose-700', rejected: 'bg-rose-50 text-rose-700', deleted: 'bg-slate-100 text-slate-500', archived: 'bg-slate-100 text-slate-500',
}
export const Badge = ({ value }: Readonly<{ value: string }>) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[value] ?? 'bg-slate-100 text-slate-700'}`}><i className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{value.replaceAll('_', ' ')}</span>
)

/** Loading / error / empty states in one place. */
export function State({ loading, error, empty, children }: Readonly<{ loading: boolean; error: string | null; empty?: boolean; children: ReactNode }>) {
  if (loading) return <div className="space-y-3 py-2" role="status" aria-label="Loading"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
  if (error) return <p className="rounded-lg bg-rose-50 p-4 text-rose-700" role="alert">{error}</p>
  if (empty) return <p className="py-8 text-center text-slate-500">Nothing to show yet.</p>
  return <>{children}</>
}

export function Table({ head, children }: Readonly<{ head: string[]; children: ReactNode }>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-(--ad-line) bg-slate-50/70 text-xs uppercase tracking-wide text-(--ad-muted)">{head.map((h) => <th key={h} className="px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-(--ad-line) [&_tr]:transition-colors [&_tr:hover]:bg-[#f3f7ff]">{children}</tbody>
      </table>
    </div>
  )
}

export const btn = 'rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-xs font-semibold text-(--ad-ink) transition hover:border-(--ad-primary) hover:text-(--ad-primary) disabled:opacity-50'
export const btnPrimary = 'rounded-xl bg-(--ad-primary) px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-(--ad-primary-dark) disabled:opacity-50'
export const input = 'w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 text-sm outline-none transition focus:border-(--ad-primary) focus:ring-4 focus:ring-(--ad-primary)/10'

/** Confirmation dialog for sensitive actions. `askReason` adds a required text box. */
export function ConfirmDialog({ open, title, message, askReason, onCancel, onConfirm }: Readonly<{ open: boolean; title: string; message: string; askReason?: boolean; onCancel: () => void; onConfirm: (reason: string) => void }>) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState('')
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return (
    <dialog ref={ref} onClose={onCancel} className="m-auto w-[min(26rem,92vw)] rounded-3xl p-6 shadow-2xl backdrop:bg-[#0f1b3d]/40 backdrop:backdrop-blur-sm">
      <h3 className="text-lg font-semibold text-(--ad-ink)">{title}</h3>
      <p className="mt-1 text-sm text-slate-600">{message}</p>
      {askReason && <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" className={`${input} mt-3`} rows={3} />}
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={onCancel}>Cancel</button>
        <button className={btnPrimary} disabled={askReason && reason.trim().length < 3} onClick={() => { onConfirm(reason.trim()); setReason('') }}>Confirm</button>
      </div>
    </dialog>
  )
}

/**
 * Loads data on mount and whenever `reload()` is called.
 * With `pollMs` it also re-fetches in the background (only while the tab is visible), so new
 * sign-ups and registrations appear without refreshing the page.
 */
export function useLoad<T>(load: () => Promise<T>, deps: readonly unknown[], pollMs = 0) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const loadRef = useRef(load)
  loadRef.current = load

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback((silent = false) => {
    if (!silent) setLoading(true)
    loadRef.current()
      .then((d) => { setData(d); setError(null); setUpdatedAt(new Date()) })
      .catch((e: unknown) => { if (!silent) setError(e instanceof Error ? e.message : 'Something went wrong') })
      .finally(() => { if (!silent) setLoading(false) })
  }, deps)

  useEffect(() => { run() }, [run])
  useEffect(() => {
    if (!pollMs) return undefined
    const tick = () => { if (document.visibilityState === 'visible') run(true) }
    const id = setInterval(tick, pollMs)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [pollMs, run])
  return { data, error, loading, updatedAt, reload: () => run() }
}

/** Small "Live" chip that shows when the data was last refreshed. */
export function LiveBadge({ at }: Readonly<{ at: Date | null }>) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-(--ad-line) bg-white px-3 py-1 text-xs font-medium text-(--ad-muted)">
      <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
      Live{at ? ` · updated ${at.toLocaleTimeString('en-IN')}` : ''}
    </span>
  )
}
