'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import OwnerNav from '@/components/owner/OwnerNav'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { api, type AppUser } from '@/lib/admin-api'

interface MetricTrend {
  day: string
  views: number
  enquiries: number
}

export default function OwnerAnalyticsPage() {
  const router = useRouter()
  const [owner, setOwner] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ data: AppUser | null }>('/auth/me')
      .then((r) => {
        if (r.data && r.data.role === 'school_owner') {
          setOwner(r.data)
        } else {
          router.replace('/owner/login')
        }
      })
      .catch(() => router.replace('/owner/login'))
      .finally(() => setLoading(false))
  }, [router])

  // Sample analytics data
  const metrics = [
    { label: 'Profile Views (30 Days)', value: '1,428', change: '+18.4%', trend: 'up' },
    { label: 'Search Impressions', value: '8,950', change: '+12.1%', trend: 'up' },
    { label: 'Parent Enquiries', value: '47', change: '+24.0%', trend: 'up' },
    { label: 'School Comparisons', value: '312', change: '+9.5%', trend: 'up' },
  ]

  const trends: MetricTrend[] = [
    { day: 'Mon', views: 180, enquiries: 6 },
    { day: 'Tue', views: 240, enquiries: 8 },
    { day: 'Wed', views: 210, enquiries: 5 },
    { day: 'Thu', views: 290, enquiries: 11 },
    { day: 'Fri', views: 260, enquiries: 7 },
    { day: 'Sat', views: 320, enquiries: 14 },
    { day: 'Sun', views: 190, enquiries: 4 },
  ]

  if (loading || !owner) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading analytics...</div>
  }

  const maxViews = Math.max(...trends.map((t) => t.views))

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <OwnerNav email={owner.email} ownerStatus={owner.ownerStatus} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">Performance & Visitor Analytics</h1>
          <p className="text-xs text-slate-500">
            Real-time insights into parent search impressions, profile visits, and admission lead conversions.
          </p>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-medium text-slate-500">{m.label}</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-navy">{m.value}</span>
                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {m.change}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* 7-Day Performance Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-navy text-sm">Weekly Traffic & Inquiry Breakdown</h2>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="size-3 rounded-xs bg-brand" /> Profile Views
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="size-3 rounded-xs bg-amber-500" /> Inquiries
              </span>
            </div>
          </div>

          <div className="flex h-56 items-end gap-4 pt-6 border-b border-slate-100">
            {trends.map((t) => {
              const heightPct = Math.round((t.views / maxViews) * 100)
              return (
                <div key={t.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] text-slate-400 group-hover:text-navy transition font-medium">
                    {t.views}
                  </div>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full max-w-[36px] rounded-t-lg bg-blue-100 group-hover:bg-brand transition-all relative flex items-end justify-center"
                  >
                    <div
                      style={{ height: `${Math.min(100, t.enquiries * 7)}%` }}
                      className="w-full max-w-[20px] rounded-t-sm bg-amber-500/80 group-hover:bg-amber-500"
                    />
                  </div>
                  <span className="text-xs text-slate-500 font-semibold">{t.day}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Insights & Next Steps */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
            <h3 className="font-bold text-navy text-sm">💡 Recommendations to Boost Leads</h3>
            <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
              <li>Add at least 15 high-resolution campus photos to your gallery for higher engagement.</li>
              <li>Publish detailed class-wise annual and monthly fees to increase parent trust.</li>
              <li>Respond to inquiries within 4 hours to maximize admission conversions.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
            <h3 className="font-bold text-navy text-sm">🏆 Search Ranking Status</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your profile is currently indexed in top results for schools in your city. Upgrading to a <strong>Premium</strong> or <strong>Enterprise</strong> plan provides a Featured Placement boost and prioritized lead alerts.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
