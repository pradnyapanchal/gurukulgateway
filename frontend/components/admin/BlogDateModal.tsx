'use client'

import { useMemo, useState } from 'react'
import {
  formatIstDateTime,
  istPartsToUtcIso,
  utcIsoToIstParts,
  type BlogPost,
} from '@/lib/blog-types'

export interface SingleDateSavePayload {
  goLiveAt: string | null
  displayDate: string | null
  clearDisplayDate: boolean
  publishedFutureMode: 'keep_live_shown_only' | 'reschedule_offline'
  publishImmediately: boolean
  reason: string
}

export interface BulkDateSavePayload {
  mode: 'set_exact' | 'move_by' | 'spread_out'
  exactAt?: string | null | undefined
  amount?: number | undefined
  unit?: 'days' | 'hours' | undefined
  startAt?: string | null | undefined
  perDay?: number | undefined
  everyNDays?: number | undefined
}

/**
 * Reusable Single-Post Date & Time Editor (IST display, UTC storage).
 * Handles Draft -> Scheduled / Publish Now, Scheduled reschedule,
 * and Published-to-Future safety choice (Keep live vs Take offline & reschedule).
 */
export function SinglePostDateModal({
  post,
  onClose,
  onSave,
}: Readonly<{
  post: BlogPost
  onClose: () => void
  onSave: (payload: SingleDateSavePayload) => Promise<void>
}>) {
  const initGo = utcIsoToIstParts(post.goLiveAt || new Date().toISOString())
  const initDisp = utcIsoToIstParts(post.displayDate || post.goLiveAt)

  const [goDate, setGoDate] = useState(initGo.date)
  const [goTime, setGoTime] = useState(initGo.time)
  const [useCustomDisplay, setUseCustomDisplay] = useState(Boolean(post.displayDate))
  const [dispDate, setDispDate] = useState(initDisp.date)
  const [dispTime, setDispTime] = useState(initDisp.time)
  const [publishedFutureMode, setPublishedFutureMode] = useState<
    'keep_live_shown_only' | 'reschedule_offline'
  >('keep_live_shown_only')
  const [publishImmediately, setPublishImmediately] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const newGoUtc = istPartsToUtcIso(goDate, goTime)
  const newGoMs = newGoUtc ? new Date(newGoUtc).getTime() : 0
  const isFuture = newGoMs > Date.now() + 60_000
  const isPastOrNow = newGoMs > 0 && newGoMs <= Date.now() + 60_000
  const effectiveStatus = post.effectiveStatus || post.status

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await onSave({
        goLiveAt: newGoUtc,
        displayDate: useCustomDisplay ? istPartsToUtcIso(dispDate, dispTime) : null,
        clearDisplayDate: !useCustomDisplay,
        publishedFutureMode,
        publishImmediately,
        reason,
      })
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 text-(--ad-ink) shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-start justify-between gap-3 border-b border-(--ad-line) pb-3">
          <div>
            <h3 className="text-base font-extrabold text-(--ad-ink)">Change date and time</h3>
            <p className="mt-0.5 text-(--ad-muted)">
              {post.title} ·{' '}
              <span className="font-bold uppercase text-(--ad-primary)">{effectiveStatus}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-(--ad-line) px-2 py-1 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Go-live time */}
        <div className="space-y-1.5">
          <label className="block font-bold text-(--ad-ink)">
            Go-live time (when it appears on the site · IST)
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              required
              value={goDate}
              onChange={(e) => setGoDate(e.target.value)}
              className="rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
            />
            <input
              type="time"
              required
              value={goTime}
              onChange={(e) => setGoTime(e.target.value)}
              className="rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
            />
          </div>
        </div>

        {/* Date shown on the post */}
        <div className="space-y-1.5">
          <label className="block font-bold text-(--ad-ink)">Date shown on the post</label>
          <select
            value={useCustomDisplay ? 'custom' : 'same'}
            onChange={(e) => setUseCustomDisplay(e.target.value === 'custom')}
            className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
          >
            <option value="same">Same as go-live time (Recommended)</option>
            <option value="custom">Custom date and time</option>
          </select>

          {useCustomDisplay && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <input
                type="date"
                value={dispDate}
                onChange={(e) => setDispDate(e.target.value)}
                className="rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
              />
              <input
                type="time"
                value={dispTime}
                onChange={(e) => setDispTime(e.target.value)}
                className="rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
              />
            </div>
          )}
        </div>

        {/* Published -> Future safety box */}
        {effectiveStatus === 'published' && isFuture && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 space-y-2">
            <p className="font-bold">
              If you move the go-live time to the future, this post goes offline until then. Choose what to do:
            </p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="pub-future-mode"
                checked={publishedFutureMode === 'keep_live_shown_only'}
                onChange={() => setPublishedFutureMode('keep_live_shown_only')}
              />
              <span>Keep it live, change only the shown date</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="pub-future-mode"
                checked={publishedFutureMode === 'reschedule_offline'}
                onChange={() => setPublishedFutureMode('reschedule_offline')}
              />
              <span>Take it offline and reschedule until {formatIstDateTime(newGoUtc)}</span>
            </label>
          </div>
        )}

        {/* Draft -> Past/Now notice */}
        {effectiveStatus === 'draft' && isPastOrNow && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3 text-blue-900 space-y-1.5">
            <p className="font-bold">This time is in the past or right now.</p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
              />
              <span>Publish immediately when saved</span>
            </label>
          </div>
        )}

        <div>
          <label className="block font-bold text-(--ad-muted) mb-1">Optional reason (logged in audit history)</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Moved to match admission calendar"
            className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
          />
        </div>

        <div className="flex items-center justify-between border-t border-(--ad-line) pt-3">
          <span className="text-[11px] text-(--ad-muted)">
            Times in IST · Stored in UTC · Logged in history
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-(--ad-line) px-4 py-2 font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-(--ad-primary) px-5 py-2 font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Saving…' : 'Save dates'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

/**
 * Bulk Date & Scheduling Modal (for scheduling 50 drafts or shifting dates in 1 click).
 * Shows Old Date -> New Date preview table before applying, with Undo support.
 */
export function BulkDateModal({
  posts,
  onClose,
  onApply,
}: Readonly<{
  posts: BlogPost[]
  onClose: () => void
  onApply: (payload: BulkDateSavePayload) => Promise<void>
}>) {
  const defaultStart = utcIsoToIstParts(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
  const [mode, setMode] = useState<'set_exact' | 'move_by' | 'spread_out'>('spread_out')
  const [exactDate, setExactDate] = useState(defaultStart.date)
  const [exactTime, setExactTime] = useState('10:00')
  const [amount, setAmount] = useState(7)
  const [unit, setUnit] = useState<'days' | 'hours'>('days')
  const [startDate, setStartDate] = useState(defaultStart.date)
  const [startTime, setStartTime] = useState('10:00')
  const [perDay, setPerDay] = useState(1)
  const [everyNDays, setEveryNDays] = useState(1)
  const [busy, setBusy] = useState(false)

  // Live preview table (Old Date -> New Date)
  const previewRows = useMemo(() => {
    const now = Date.now()
    return posts.map((p, idx) => {
      let nextIso: string | null = null
      if (mode === 'set_exact') {
        nextIso = istPartsToUtcIso(exactDate, exactTime)
      } else if (mode === 'move_by') {
        const baseMs = p.goLiveAt ? new Date(p.goLiveAt).getTime() : now
        const deltaMs = unit === 'days' ? amount * 86_400_000 : amount * 3_600_000
        nextIso = new Date(baseMs + deltaMs).toISOString()
      } else {
        const startIso = istPartsToUtcIso(startDate, startTime)
        if (startIso) {
          const dayOff = Math.floor(idx / Math.max(1, perDay)) * Math.max(1, everyNDays)
          const hrOff = (idx % Math.max(1, perDay)) * 4
          nextIso = new Date(new Date(startIso).getTime() + dayOff * 86_400_000 + hrOff * 3_600_000).toISOString()
        }
      }
      return {
        id: p.id,
        title: p.title,
        oldLabel: formatIstDateTime(p.goLiveAt),
        newLabel: formatIstDateTime(nextIso),
      }
    })
  }, [posts, mode, exactDate, exactTime, amount, unit, startDate, startTime, perDay, everyNDays])

  const handleApply = async () => {
    setBusy(true)
    try {
      await onApply({
        mode,
        exactAt: mode === 'set_exact' ? istPartsToUtcIso(exactDate, exactTime) : undefined,
        amount: mode === 'move_by' ? amount : undefined,
        unit: mode === 'move_by' ? unit : undefined,
        startAt: mode === 'spread_out' ? istPartsToUtcIso(startDate, startTime) : undefined,
        perDay: mode === 'spread_out' ? perDay : undefined,
        everyNDays: mode === 'spread_out' ? everyNDays : undefined,
      })
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 text-(--ad-ink) shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-(--ad-line) pb-3">
          <h3 className="text-base font-extrabold">
            Change dates for {posts.length} selected post{posts.length === 1 ? '' : 's'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-(--ad-line) px-2 py-1 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Mode pills */}
        <div className="flex flex-wrap gap-2">
          {[
            ['set_exact', 'Set exact'],
            ['move_by', 'Move by…'],
            ['spread_out', 'Spread out (Bulk schedule)'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k as typeof mode)}
              className={`rounded-xl px-4 py-2 font-bold transition cursor-pointer ${
                mode === k
                  ? 'bg-(--ad-primary) text-white'
                  : 'border border-(--ad-line) bg-slate-50 text-(--ad-ink)'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Mode controls */}
        {mode === 'set_exact' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Exact Date (IST)</label>
              <input
                type="date"
                value={exactDate}
                onChange={(e) => setExactDate(e.target.value)}
                className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Exact Time (IST)</label>
              <input
                type="time"
                value={exactTime}
                onChange={(e) => setExactTime(e.target.value)}
                className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
              />
            </div>
          </div>
        )}

        {mode === 'move_by' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Shift by (+/-)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'days' | 'hours')}
                className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-semibold"
              >
                <option value="days">days</option>
                <option value="hours">hours</option>
              </select>
            </div>
          </div>
        )}

        {mode === 'spread_out' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold mb-1">Start Date (IST)</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-(--ad-line) px-2.5 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Time (IST)</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-(--ad-line) px-2.5 py-2 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Posts per slot day</label>
              <select
                value={perDay}
                onChange={(e) => setPerDay(Number(e.target.value))}
                className="w-full rounded-xl border border-(--ad-line) px-2.5 py-2 font-semibold"
              >
                <option value={1}>1 per day</option>
                <option value={2}>2 per day</option>
                <option value={3}>3 per day</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Gap (days)</label>
              <select
                value={everyNDays}
                onChange={(e) => setEveryNDays(Number(e.target.value))}
                className="w-full rounded-xl border border-(--ad-line) px-2.5 py-2 font-semibold"
              >
                <option value={1}>Every day</option>
                <option value={2}>Every 2 days</option>
                <option value={3}>Every 3 days</option>
                <option value={7}>Weekly (7 days)</option>
              </select>
            </div>
          </div>
        )}

        {/* Preview table (Old -> New) */}
        <div className="overflow-x-auto rounded-2xl border border-(--ad-line) max-h-60 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-(--ad-line) text-[11px] uppercase text-(--ad-muted)">
              <tr>
                <th className="px-3 py-2">Post</th>
                <th className="px-3 py-2">Now (IST)</th>
                <th className="px-3 py-2">New (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--ad-line)">
              {previewRows.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-semibold max-w-[240px] truncate">{r.title}</td>
                  <td className="px-3 py-2 text-(--ad-muted) whitespace-nowrap">{r.oldLabel}</td>
                  <td className="px-3 py-2 font-bold text-emerald-700 whitespace-nowrap">{r.newLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-(--ad-line) pt-3">
          <span className="text-[11px] text-(--ad-muted)">
            You can undo the last bulk change in one click.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-(--ad-line) px-4 py-2 font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleApply}
              className="rounded-xl bg-(--ad-primary) px-5 py-2 font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Applying…' : `Apply to ${posts.length} post${posts.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
