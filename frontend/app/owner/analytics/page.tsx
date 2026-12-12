'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'

interface MetricTrend {
  day: string
  date: string
  views: number
  enquiries: number
}

interface AnalyticsData {
  metrics: {
    profileViews: number
    searchImpressions: number
    parentEnquiries: number
    applications: number
    conversionRate: string
  }
  trends: MetricTrend[]
  stageBreakdown: Record<string, number>
}

export default function OwnerAnalyticsPage() {
  const router = useRouter()
  const { owner, primarySchool, schools } = useOwner()
  const [data, setData] = useState<(AnalyticsData & { generatedAt?: string }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    if (!owner) return
    const schoolId = primarySchool?.id || (schools && schools.length > 0 ? schools[0]?.id : null)
    const url = schoolId ? `/owner/analytics?schoolId=${schoolId}` : '/owner/analytics'

    const fetchLive = (initial: boolean) => {
      if (initial) setLoading(true)
      api<{ data: AnalyticsData & { generatedAt?: string } }>(url)
        .then((res: any) => {
          const payload = res?.data || res || null
          if (payload && payload.metrics) {
            setData(payload)
          }
        })
        .catch(() => { if (initial) setData(null) })
        .finally(() => { if (initial) setLoading(false) })
    }

    fetchLive(true)
    const timer = setInterval(() => fetchLive(false), 30_000)
    return () => clearInterval(timer)
  }, [owner, primarySchool?.id, schools, refreshTick])

  if (!owner) return null

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-xs text-slate-500 font-medium">Loading live school analytics...</p>
        </div>
      </div>
    )
  }

  const metrics = data?.metrics || {
    profileViews: 0,
    searchImpressions: 0,
    parentEnquiries: 0,
    applications: 0,
    conversionRate: '0.0%',
  }

  const trends: MetricTrend[] = data?.trends && data.trends.length > 0
    ? data.trends
    : [
        { day: 'Mon', date: '', views: 0, enquiries: 0 },
        { day: 'Tue', date: '', views: 0, enquiries: 0 },
        { day: 'Wed', date: '', views: 0, enquiries: 0 },
        { day: 'Thu', date: '', views: 0, enquiries: 0 },
        { day: 'Fri', date: '', views: 0, enquiries: 0 },
        { day: 'Sat', date: '', views: 0, enquiries: 0 },
        { day: 'Sun', date: '', views: 0, enquiries: 0 },
      ]

  const maxViews = Math.max(1, ...trends.map((t) => t.views))
  const stageBreakdown = data?.stageBreakdown || {}

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-2 sm:px-4">
      {/* Responsive Back Button */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              router.back()
            } else {
              router.push('/owner/dashboard')
            }
          }}
          className="text-xs sm:text-sm font-semibold text-brand hover:underline inline-flex items-center gap-1.5 transition cursor-pointer"
        >
          ← Back
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy">Performance &amp; Visitor Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time insights into parent search impressions, profile visits, and admission lead conversions.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-900">
            ● Live Analytics{data?.generatedAt ? ` · ${new Date(data.generatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}
          </div>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Real Top Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Parent Enquiries</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-navy">{metrics.parentEnquiries}</span>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
              Active Leads
            </span>
          </div>
          <span className="mt-1 block text-[11px] text-slate-400">Total verified parent enquiries</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Admissions Submitted</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-navy">{metrics.applications}</span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Admissions
            </span>
          </div>
          <span className="mt-1 block text-[11px] text-slate-400">Formal parent applications</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Directory Profile Views</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-navy">{metrics.profileViews.toLocaleString()}</span>
            <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
              Views
            </span>
          </div>
          <span className="mt-1 block text-[11px] text-slate-400">Parent school visits</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Lead Conversion Rate</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-navy">{metrics.conversionRate}</span>
            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Funnel
            </span>
          </div>
          <span className="mt-1 block text-[11px] text-slate-400">Leads to admission status</span>
        </div>
      </div>

      {/* 7-Day Performance Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-navy text-sm sm:text-base">Weekly Traffic &amp; Inquiry Breakdown</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Real daily distribution of prospective parent interest</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <span className="size-3 rounded-xs bg-blue-500" /> Profile Views
            </span>
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <span className="size-3 rounded-xs bg-amber-500" /> New Leads
            </span>
          </div>
        </div>

        <div className="flex h-56 items-end gap-2 sm:gap-4 pt-6 border-b border-slate-100">
          {trends.map((t) => {
            const heightPct = Math.max(12, Math.round((t.views / maxViews) * 100))
            return (
              <div key={t.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="text-[10px] text-slate-400 group-hover:text-navy transition font-mono">
                  {t.views}
                </div>
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full max-w-[42px] rounded-t-lg bg-blue-100 group-hover:bg-blue-200 transition-all relative flex items-end justify-center"
                >
                  {t.enquiries > 0 && (
                    <div
                      style={{ height: `${Math.min(100, Math.max(20, t.enquiries * 25))}%` }}
                      className="w-full max-w-[24px] rounded-t-sm bg-amber-500 text-[10px] text-white font-bold flex items-center justify-center"
                      title={`${t.enquiries} enquiries on ${t.day}`}
                    >
                      {t.enquiries}
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <span className="text-[11px] sm:text-xs text-slate-600 font-semibold block">{t.day}</span>
                  {t.date && <span className="text-[9px] text-slate-400 block">{t.date}</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Funnel Stage Breakdown */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <h3 className="font-bold text-navy text-sm">Admissions Funnel Stages</h3>
          <div className="space-y-2">
            {[
              { key: 'new', label: 'New Enquiries', color: 'bg-blue-500' },
              { key: 'contacted', label: 'Contacted', color: 'bg-amber-500' },
              { key: 'visit_planned', label: 'Visit Planned', color: 'bg-indigo-500' },
              { key: 'applied', label: 'Applied', color: 'bg-emerald-500' },
              { key: 'admitted', label: 'Confirmed Admission', color: 'bg-teal-600' },
              { key: 'lost', label: 'Closed / Lost', color: 'bg-slate-400' },
            ].map((s) => {
              const count = stageBreakdown[s.key] || 0
              const pct = metrics.parentEnquiries > 0 ? Math.round((count / metrics.parentEnquiries) * 100) : 0
              return (
                <div key={s.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 font-medium">{s.label}</span>
                    <span className="font-bold text-navy">{count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className={`${s.color} h-full rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <h3 className="font-bold text-navy text-sm">Real-time Performance Summary</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            GurukulGateway tracks all parent interactions directly against your claimed institution records.
          </p>
          <div className="space-y-2 pt-1 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Total Enquiries Received</span>
              <strong className="text-navy">{metrics.parentEnquiries} Leads</strong>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Total Profile Engagements</span>
              <strong className="text-navy">{metrics.profileViews.toLocaleString()} Visits</strong>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-600">Enquiry-to-Admission Rate</span>
              <strong className="text-emerald-700 font-bold">{metrics.conversionRate}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
