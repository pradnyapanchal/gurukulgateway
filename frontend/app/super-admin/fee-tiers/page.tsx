'use client'

import { useEffect, useState } from 'react'

interface Tier {
  name: string
  slug: string
  min_lakh: string
  max_lakh: string | null
  order: number
  is_active: boolean
}

const RAW_API = (
  process.env.NEXT_PUBLIC_API_URL || 'https://gurukul-backend-tgj8.onrender.com/api'
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const API = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const blank = (order: number): Tier => ({
  name: '',
  slug: '',
  min_lakh: '0',
  max_lakh: '',
  order,
  is_active: true,
})

export default function SuperAdminFeeTiersPage() {
  const [tiers, setTiers] = useState<Tier[]>([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const res = await fetch(`${API}/super-admin/fee-tiers?_t=${Date.now()}`, {
      credentials: 'include',
      cache: 'no-store',
    })
    if (!res.ok) throw new Error('Failed to load')
    const json = await res.json()
    const rows = json?.data?.tiers ?? json?.tiers ?? []
    setTiers(
      rows.map((r: any, idx: number) => ({
        name: String(r.name || ''),
        slug: String(r.slug || ''),
        min_lakh: String(r.min_lakh ?? '0'),
        max_lakh: r.max_lakh === null || r.max_lakh === undefined ? '' : String(r.max_lakh),
        order: Number(r.order || idx + 1),
        is_active: r.is_active !== false,
      }))
    )
  }

  useEffect(() => {
    load().catch(() => setMsg('Could not load fee tiers.'))
  }, [])

  const update = (i: number, patch: Partial<Tier>) =>
    setTiers((prev) => prev.map((x, idx) => (idx === i ? { ...x, ...patch } : x)))

  const save = async () => {
    setBusy(true)
    setMsg('')
    try {
      const payload = tiers.map((t, i) => ({
        name: t.name.trim(),
        slug: (t.slug || slugify(t.name)).trim(),
        min_lakh: t.min_lakh || '0',
        max_lakh: t.max_lakh === '' || t.max_lakh === null ? null : t.max_lakh,
        order: i + 1,
        is_active: t.is_active,
      }))
      const res = await fetch(`${API}/super-admin/fee-tiers`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' },
        body: JSON.stringify({ tiers: payload }),
      })
      if (!res.ok) throw new Error('Save failed')
      await load()
      setMsg('Saved! Public Top Schools & listing fee filters now use these ranges.')
    } catch {
      setMsg('Save failed. Make sure every tier has a name and you are signed in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Fee Tiers (Low / Average / Elite)</h1>
          <p className="text-xs text-slate-500 mt-1">
            Amounts are in Lakh per year. Leave &ldquo;Max&rdquo; empty for no upper limit (for example Elite). These ranges drive the Annual Fee filter on public ranking pages.
          </p>
        </div>

        <div className="space-y-2.5">
          {tiers.map((t, i) => (
            <div
              key={`${t.slug || 'new'}-${i}`}
              className="grid grid-cols-2 sm:grid-cols-[1.4fr_1fr_1fr_auto_auto] gap-3 items-end rounded-xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <label className="text-xs font-semibold text-slate-700">
                Tier Name
                <input
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  value={t.name}
                  onChange={(e) =>
                    update(i, {
                      name: e.target.value,
                      slug: t.slug || slugify(e.target.value),
                    })
                  }
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Min (Lakh)
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  value={t.min_lakh}
                  onChange={(e) => update(i, { min_lakh: e.target.value })}
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Max (Lakh)
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="No limit"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  value={t.max_lakh ?? ''}
                  onChange={(e) => update(i, { max_lakh: e.target.value })}
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 pb-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={t.is_active}
                  onChange={(e) => update(i, { is_active: e.target.checked })}
                  className="size-4 rounded border-slate-300 text-blue-600"
                />
                Show
              </label>
              <button
                type="button"
                onClick={() => setTiers((prev) => prev.filter((_, idx) => idx !== i))}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Delete
              </button>
            </div>
          ))}
          {tiers.length === 0 && (
            <p className="text-xs text-slate-500">No tiers yet. Click &ldquo;+ Add Tier&rdquo; below.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setTiers((prev) => [...prev, blank(prev.length + 1)])}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            + Add Tier
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={save}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Saving…' : 'Save Changes Live'}
          </button>
          {msg && <span className="text-xs font-semibold text-emerald-700 ml-2">{msg}</span>}
        </div>
      </div>
    </div>
  )
}
