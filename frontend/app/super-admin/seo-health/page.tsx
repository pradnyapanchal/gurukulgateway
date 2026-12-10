'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChangeHistoryRevertPanel } from '@/components/shared/ChangeHistoryRevertPanel'
import { api } from '@/lib/admin-api'
import DataActionsBar from '@/components/ui/DataActionsBar'

const SCHOOL_TYPES = ['Boarding School', 'Day School', 'Play School']

export default function SeoHealthSuitePage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [fromSlug, setFromSlug] = useState('')
  const [toSlug, setToSlug] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = typeFilter ? `?type=${encodeURIComponent(typeFilter)}` : ''
      const r = await api<{ data: any }>(`/super-admin/seo-health${qs}`)
      setData(r.data)
    } finally {
      setLoading(false)
    }
  }, [typeFilter])

  useEffect(() => {
    void load()
  }, [load])

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault()
    await api('/super-admin/seo-health', 'POST', { action: 'add_redirect', fromSlug, toSlug })
    setFromSlug('')
    setToSlug('')
    setMsg('Slug redirect rule added.')
    await load()
  }

  const delRedirect = async (id: string) => {
    await api('/super-admin/seo-health', 'POST', { action: 'delete_redirect', id })
    setMsg('Redirect deleted.')
    await load()
  }

  const pingIndexNow = async () => {
    const r = await api<{ data: { message: string } }>('/super-admin/seo-health', 'POST', { action: 'indexnow' })
    setMsg(r.data?.message || 'IndexNow ping sent.')
  }

  const summary = data?.summary || {}
  const issues = data?.issues || []
  const redirects = data?.redirects || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">SEO Health &amp; CWV Suite</h1>
          <p className="text-xs text-slate-500">Audit Boarding, Day, and Play school metadata, manage 301 slug redirects, monitor Core Web Vitals, and ping IndexNow.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void pingIndexNow()} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
            ⚡ Ping IndexNow
          </button>
          <DataActionsBar rows={issues} filename="gurukul_seo_audit" title="SEO Health Audit" onRefresh={() => void load()} />
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">{msg}</div>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Audited Schools</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalAudited ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">SEO Healthy</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{summary.healthy ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Needs Attention</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{summary.withIssues ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">CWV Status</p>
          <p className="text-xs font-bold text-blue-700 mt-2">{summary.cwvStatus || 'Checking...'}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
        <h2 className="text-sm font-bold text-slate-800">301 Slug Redirects ({redirects.length})</h2>
        <form onSubmit={addRedirect} className="flex flex-wrap gap-2">
          <input required value={fromSlug} onChange={(e) => setFromSlug(e.target.value)} placeholder="Old slug (e.g. old-school-name)" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs flex-1 min-w-[200px]" />
          <input required value={toSlug} onChange={(e) => setToSlug(e.target.value)} placeholder="New slug (e.g. new-school-name)" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs flex-1 min-w-[200px]" />
          <button type="submit" className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer">Add Redirect</button>
        </form>
        {redirects.length > 0 && (
          <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {redirects.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between px-3 py-2 text-xs">
                <span><code>{r.fromSlug}</code> → <code className="text-blue-700">{r.toSlug}</code></span>
                <button type="button" onClick={() => void delRedirect(r.id)} className="text-rose-600 font-semibold hover:underline cursor-pointer">Delete</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
          <option value="">All School Types (Boarding / Day / Play)</option>
          {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">SEO Issues</th>
              <th className="px-4 py-3 text-right">Fix</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Running SEO audit...</td></tr>
            ) : issues.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-emerald-600 font-semibold">No SEO issues found!</td></tr>
            ) : issues.map((it: any) => (
              <tr key={it.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900">{it.name} <span className="text-[11px] font-normal text-slate-500">({it.city})</span></td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">{it.type}</span></td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {it.problems.map((p: string, idx: number) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-medium">{p}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/super-admin/schools/${it.id}`} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">Edit SEO</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ChangeHistoryRevertPanel entityType="redirect" title="Redirect History & Revert" compact onReverted={() => void load()} />
    </div>
  )
}
