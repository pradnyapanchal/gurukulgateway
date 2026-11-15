'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/admin-api'
import type { LeadReportsData } from './types'

interface LeadReportsProps {
  apiPrefix: '/api/super-admin' | '/api/owner'
  isAdmin?: boolean
}

export default function LeadReports({ apiPrefix, isAdmin = false }: Readonly<LeadReportsProps>) {
  const [data, setData] = useState<LeadReportsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [days, setDays] = useState(30)

  useEffect(() => {
    setLoading(true)
    api<{ data: LeadReportsData }>(`${apiPrefix}/leads/reports?days=${days}`)
      .then((res) => setData(res.data))
      .catch(() => null)
      .finally(() => setLoading(false))
  }, [apiPrefix, days])

  if (loading || !data) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading performance reports...</div>
  }

  const funnelStages = [
    { key: 'new', label: 'Enquiry / Lead Sent' },
    { key: 'contacted', label: 'Contacted' },
    { key: 'visit_planned', label: 'Visit Planned' },
    { key: 'applied', label: 'Application Received' },
    { key: 'admitted', label: 'Admitted / Offer Made' },
    { key: 'lost', label: 'Closed / Lost' },
  ]

  const maxFunnel = Math.max(...Object.values(data.funnel || {}), 1)

  return (
    <div className="space-y-6">
      {/* Header filter */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Lead Conversion & Response Metrics</h3>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Timeframe:</span>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs outline-none"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
            <option value={365}>All Time</option>
          </select>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Total Leads</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{data.totalLeads}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">% Replied Within 24h</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{data.repliedWithin24hPercent}%</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-2xs">
          <p className="text-xs font-medium text-amber-800">Unreplied for &gt; 48 Hours</p>
          <p className="mt-1 text-2xl font-bold text-amber-900">{data.unreplied48hCount}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 shadow-2xs">
          <p className="text-xs font-medium text-rose-800">Overdue Follow-ups</p>
          <p className="mt-1 text-2xl font-bold text-rose-900">{data.overdueFollowupsCount}</p>
        </div>
      </div>

      {/* Funnel Graph */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Conversion Funnel Progression
        </h4>
        <div className="space-y-3">
          {funnelStages.map((st) => {
            const count = data.funnel[st.key] || 0
            const pct = Math.round((count / maxFunnel) * 100)
            return (
              <div key={st.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{st.label}</span>
                  <span className="font-bold text-slate-900">{count}</span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-blue-500 to-indigo-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Sources & Cities Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* By Source */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Leads by Channel / Source</h4>
          <div className="space-y-2">
            {Object.entries(data?.bySource || {}).map(([src, cnt]) => (
              <div key={src} className="flex items-center justify-between text-xs py-1 border-b border-slate-100">
                <span className="capitalize text-slate-700 font-medium">{src}</span>
                <span className="font-bold text-slate-900">{cnt}</span>
              </div>
            ))}
          </div>
        </div>

        {/* By City */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Top Inquiring Cities</h4>
          <div className="space-y-2">
            {Object.entries(data?.byCity || {}).slice(0, 8).map(([city, cnt]) => (
              <div key={city} className="flex items-center justify-between text-xs py-1 border-b border-slate-100">
                <span className="text-slate-700 font-medium">{city || 'Unknown'}</span>
                <span className="font-bold text-slate-900">{cnt}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Super Admin Slow Schools Warning Table */}
      {isAdmin && data.slowSchools && data.slowSchools.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/60 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-amber-900">
            <span>⚠️</span>
            <h4 className="text-xs font-bold uppercase tracking-wider">
              Schools Sitting on New Leads (&gt; 48 Hours Unreplied)
            </h4>
          </div>
          <p className="text-xs text-slate-600">
            The following schools have families waiting for a first response for longer than 48 hours:
          </p>
          <div className="overflow-x-auto rounded-xl border border-amber-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-amber-100/60 font-bold text-amber-950">
                <tr>
                  <th className="p-2.5">School Name</th>
                  <th className="p-2.5">City</th>
                  <th className="p-2.5 text-center">Unreplied Leads</th>
                  <th className="p-2.5 text-right">Oldest Unanswered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.slowSchools.map((s) => (
                  <tr key={s.schoolId}>
                    <td className="p-2.5 font-bold text-slate-900">{s.schoolName}</td>
                    <td className="p-2.5 text-slate-600">{s.city}</td>
                    <td className="p-2.5 text-center font-bold text-rose-600">{s.unrepliedCount}</td>
                    <td className="p-2.5 text-right text-slate-600">{s.oldestUnrepliedHours} hrs ago</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
