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
  const [viewingItem, setViewingItem] = useState<any | null>(null)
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
              <th className="px-3 py-2.5 text-right">View &amp; Revert</th>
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
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingItem(it)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 font-semibold text-[11px] cursor-pointer"
                      >
                        View
                      </button>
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
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 font-semibold text-[11px] disabled:opacity-50 cursor-pointer"
                        >
                          <span>↩</span> {revertingId === it.id ? 'Reverting...' : 'Revert'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {viewingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setViewingItem(null)}>
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px] uppercase">{viewingItem.entity_type}</span>
                  <span className="text-xs font-semibold text-slate-500 capitalize">{viewingItem.action}</span>
                </div>
                <h4 className="text-base font-bold text-slate-900 mt-1">{viewingItem.entity_label}</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Changed by <strong>{viewingItem.actor_email || 'Super Admin'}</strong> at{' '}
                  <strong>{viewingItem.created_at ? new Date(viewingItem.created_at).toLocaleString('en-IN') : '—'}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setViewingItem(null)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">
                Close
              </button>
            </div>
            <div className="space-y-3 text-xs">
              {(() => {
                const beforeObj = viewingItem.before_data ?? viewingItem.before_snapshot ?? viewingItem.before ?? viewingItem.previous_data ?? null
                const afterObj = viewingItem.after_data ?? viewingItem.after_snapshot ?? viewingItem.after ?? viewingItem.new_data ?? null
                const allKeys = Array.from(new Set([
                  ...(beforeObj && typeof beforeObj === 'object' ? Object.keys(beforeObj) : []),
                  ...(afterObj && typeof afterObj === 'object' ? Object.keys(afterObj) : []),
                ]))
                const changedKeys = allKeys.filter((k) => JSON.stringify(beforeObj?.[k]) !== JSON.stringify(afterObj?.[k]))
                return (
                  <>
                    {changedKeys.length > 0 && (
                      <div className="rounded-xl border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 text-[11px]">
                          Changed Fields ({changedKeys.length})
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                          {changedKeys.map((k) => (
                            <div key={k} className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-3 py-2">
                              <div className="font-semibold text-slate-800 break-all">{k}</div>
                              <div className="text-rose-700 bg-rose-50/60 rounded px-2 py-1 break-words font-mono text-[11px]">
                                {beforeObj?.[k] === undefined ? '—' : typeof beforeObj[k] === 'object' ? JSON.stringify(beforeObj[k]) : String(beforeObj[k])}
                              </div>
                              <div className="text-emerald-700 bg-emerald-50/60 rounded px-2 py-1 break-words font-mono text-[11px]">
                                {afterObj?.[k] === undefined ? '—' : typeof afterObj[k] === 'object' ? JSON.stringify(afterObj[k]) : String(afterObj[k])}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 space-y-1.5">
                        <div className="font-bold text-rose-800 uppercase text-[10px]">Before Change (Full Snapshot)</div>
                        <pre className="whitespace-pre-wrap break-words text-[11px] text-slate-700 font-mono max-h-52 overflow-y-auto">
                          {beforeObj ? JSON.stringify(beforeObj, null, 2) : 'No previous snapshot (new item created)'}
                        </pre>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 space-y-1.5">
                        <div className="font-bold text-emerald-800 uppercase text-[10px]">After Change (Full Snapshot)</div>
                        <pre className="whitespace-pre-wrap break-words text-[11px] text-slate-700 font-mono max-h-52 overflow-y-auto">
                          {afterObj ? JSON.stringify(afterObj, null, 2) : 'Deleted / no after snapshot'}
                        </pre>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              {!viewingItem.reverted && viewingItem.action !== 'revert' && (
                <button
                  type="button"
                  disabled={revertingId === viewingItem.id}
                  onClick={async () => {
                    await handleRevert(viewingItem)
                    setViewingItem(null)
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  ↩ {revertingId === viewingItem.id ? 'Reverting...' : 'Revert This Change'}
                </button>
              )}
              <button type="button" onClick={() => setViewingItem(null)} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
