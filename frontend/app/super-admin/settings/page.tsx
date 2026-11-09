'use client'
import { useEffect, useState } from 'react'
import { btnPrimary, Card, input, PageHeader, State, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

type Row = { key: string; note: string; value: string; choices: string[] | null }
type Res = { data: { settings: Row[]; storage: string } }
const LABELS: Record<string, string> = { max_schools_per_owner: 'Schools per owner', max_photos_per_school: 'Photos per school', maintenance_banner: 'Site-wide banner', feature_reviews: 'Parent reviews', image_optimize: 'Optimise new photos' }

export default function Settings() {
  const { data, error, loading, reload } = useLoad(() => api<Res>('/super-admin/settings'), [])
  const [vals, setVals] = useState<Record<string, string>>({}); const [m, setM] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => { if (data) setVals(Object.fromEntries(data.data.settings.map((r) => [r.key, r.value]))) }, [data])
  async function save() {
    setM(null)
    try { await api('/super-admin/settings', 'PUT', { values: vals }); setM({ ok: true, text: 'Settings saved.' }); reload() } catch (e) { setM({ ok: false, text: e instanceof Error ? e.message : 'Failed' }) }
  }
  return (
    <div className="space-y-4">
      <PageHeader title="Site settings" subtitle="Limits, feature switches and the maintenance banner." />
      <State loading={loading && !data} error={error}>
        <Card title="Settings" action={<button className={btnPrimary} onClick={save}>Save changes</button>}>
          <div className="grid max-w-2xl gap-4">
            {data?.data.settings.map((r) => (
              <label key={r.key} className="block text-sm"><span className="font-semibold">{LABELS[r.key] ?? r.key}</span> <span className="text-(--ad-muted)">— {r.note}</span>
                {r.choices ? (
                  <select className={`${input} mt-1`} value={vals[r.key] ?? ''} onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })}>{r.choices.map((c) => <option key={c}>{c}</option>)}</select>
                ) : (
                  <input className={`${input} mt-1`} value={vals[r.key] ?? ''} maxLength={300} onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })} />
                )}
              </label>
            ))}
          </div>
          {m && <p className={`mt-4 rounded-lg p-3 text-sm ${m.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`} role="status">{m.text}</p>}
          <p className="mt-4 text-sm text-(--ad-muted)">Photo storage in use: <b>{data?.data.storage}</b></p>
        </Card>
      </State>
    </div>
  )
}
