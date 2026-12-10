'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

interface Props {
  entityType?: string
  title?: string
  compact?: boolean
  onReverted?: () => void
}

export function ChangeHistoryRevertPanel({
  entityType = '',
  title = 'Global Change History & Revert',
  compact = false,
  onReverted,
}: Props) {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState(entityType)
  const [search, setSearch] = useState('')
  const [revertingId, setRevertingId] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (filterType) qs.set('entity_type', filterType)
      if (search.trim()) qs.set('search', search.trim())
      const query = qs.toString() ? `?${qs.toString()}` : ''
      const res = await api<{ data: { items: any[] } }>(`/super-admin/change-history${query}`)
      setItems(res?.data?.items || [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [filterType])

  const handleRevert = async (item: any) => {
    if (!confirm(`Revert "${item.entity_label}" (${item.entity_type}) back to its previous state?`)) return
    setRevertingId(item.id)
    setMsg('')
    setErr('')
    try {
      await api(`/super-admin/change-history/${item.id}/revert`, 'POST', {})
      setMsg(`Reverted "${item.entity_label}" successfully.`)
      await load()
      onReverted?.()
    } catch (e: any) {
      setErr(e?.message || 'Could not revert this change.')
    } finally {
      setRevertingId(null)
    }
  }

  const exportRows = items.map((i) => ({
    ID: i.id,
    Type: i.entity_type,
    EntityID: i.entity_id,
    Label: i.entity_label,
    Action: i.action,
    Actor: i.actor_email,
    Reverted: i.reverted ? 'Yes' : 'No',
    Timestamp: i.created_at,
  }))

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <span>🕒</span> {title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Track changes with full timestamps and 1-click Revert / Undo to restore previous values.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataActionsBar rows={exportRows} filename={`change-history-${filterType || 'all'}`} title={title} onRefresh={load} />
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span className={loading ? 'animate-spin inline-block' : ''}>↻</span> Refresh
          </button>
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
          >
            <option value="">All Modules</option>
            <option value="redirect">URL Redirects</option>
            <option value="site_brand">Website Studio (Brand & Theme)</option>
            <option value="category_contact">Category Contacts</option>
            <option value="watermark">Image Watermark</option>
            <option value="payment_gateway">Payment Gateways</option>
            <option value="legal_pages">Legal Pages</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void load()}
            placeholder="Search by label, module or actor email..."
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="button"
            onClick={() => void load()}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Search
          </button>
        </div>
      )}

      {msg && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <span>✓</span> {msg}
        </div>
      )}
      {err && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <span>⚠</span> {err}
        </div>
      )}

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-3 py-2.5">Module</th>
              <th className="px-3 py-2.5">Item</th>
              <th className="px-3 py-2.5">Action</th>
              <th className="px-3 py-2.5">Actor</th>
              <th className="px-3 py-2.5">Timestamp</th>
              <th className="px-3 py-2.5 text-right">Revert</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-400">Loading history...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-400">No change snapshots recorded yet.</td>
              </tr>
            ) : (
              items.slice(0, compact ? 15 : 80).map((it) => (
                <tr key={it.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[10px] uppercase">
                      {it.entity_type}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-800 max-w-[220px] truncate">{it.entity_label}</td>
                  <td className="px-3 py-2.5 capitalize text-slate-600">{it.action}</td>
                  <td className="px-3 py-2.5 text-slate-500">{it.actor_email}</td>
                  <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                    {it.created_at ? new Date(it.created_at).toLocaleString('en-IN') : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {it.reverted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-500 font-semibold text-[11px]">
                        Reverted
                      </span>
                    ) : it.action === 'revert' ? (
                      <span className="text-slate-400 text-[11px]">—</span>
                    ) : (
                      <button
                        type="button"
                        disabled={revertingId === it.id}
                        onClick={() => void handleRevert(it)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 font-semibold text-[11px] disabled:opacity-50"
                      >
                        <span>↩</span> {revertingId === it.id ? 'Reverting...' : 'Revert'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
