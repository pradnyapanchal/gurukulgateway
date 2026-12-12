'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type ParentOverviewData } from '@/lib/parent-api'
import ImportantDatesExplorer from '@/components/account/ImportantDatesExplorer'

export default function AccountDashboard() {
  const { user, activeChild } = useParent()
  const [data, setData] = useState<ParentOverviewData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    parentApi.getOverview()
      .then((res) => setData(res.data))
      .catch((e) => console.error('Overview error:', e))
      .finally(() => setLoading(false))
  }, [activeChild])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  const counts = data?.counts || { applications: 0, enquiries: 0, offers: 0, saved: 0, basket: 0 }

  // Profile completion calculation (Image 8)
  const hasPhone = Boolean(user?.phone)
  const hasCity = Boolean(user?.city)
  const hasChild = Boolean(activeChild)
  const completionItems = [
    { label: 'Parent basic details', done: true },
    { label: 'Contact phone verified', done: hasPhone },
    { label: 'City of residence', done: hasCity },
    { label: 'Student profile created', done: hasChild },
  ]
  const completedCount = completionItems.filter((i) => i.done).length
  const completionPercentage = Math.round((completedCount / completionItems.length) * 100)

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-blue-700 via-indigo-700 to-slate-900 p-6 sm:p-8 text-white shadow-xl shadow-blue-900/10">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-blue-200 text-xs font-semibold mb-3">
            <span>Student &amp; Parent Portal</span>
            <span>•</span>
            <span className="text-white font-bold">{activeChild ? `Managing: ${activeChild.name}` : 'Welcome'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Hello, {user?.firstName}! 👋
          </h1>
          <p className="mt-2 text-sm text-blue-100/90 leading-relaxed">
            Search top boarding &amp; day schools, compare side-by-side, apply to multiple schools with one common form, and track decisions in real-time.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/explore-schools"
              className="px-4 py-2 rounded-xl bg-white text-blue-700 text-xs font-bold shadow-sm hover:bg-blue-50 transition"
            >
              Explore Schools →
            </Link>
            <Link
              href="/account/applications"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 text-white text-xs font-bold backdrop-blur transition flex items-center gap-1.5"
            >
              <span>Application Tracker</span>
              {counts.applications > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-blue-500 text-[10px] font-black">{counts.applications}</span>
              )}
            </Link>
            <Link
              href="/account/counselling"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 text-white text-xs font-bold backdrop-blur transition"
            >
              Free Counselling
            </Link>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 -mt-12 -mr-12 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
      </div>

      {/* Profile Completion & Service Dashboard Block (Matching Image 8) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Profile Completion Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Profile Completion</span>
              <span className="text-xs font-black text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {completionPercentage}% Complete
              </span>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>

            <ul className="mt-4 space-y-2 text-xs">
              {completionItems.map((item) => (
                <li key={item.label} className="flex items-center justify-between text-slate-600">
                  <span>{item.label}</span>
                  <span className={item.done ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                    {item.done ? '✓ Done' : 'Pending'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/account/profile"
              className="block w-full py-2 text-center rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-blue-600 transition"
            >
              Update Profile Details →
            </Link>
          </div>
        </div>

        {/* Education Preferences Card matching Image 8 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Student Preferences</h3>
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                Active Profile
              </span>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-bold text-navy">{activeChild?.name || 'Not Added'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Parent / Guardian:</span>
                <span className="font-bold text-navy">{user?.firstName} {user?.lastName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Contact Mobile:</span>
                <span className="font-semibold text-navy">{user?.phone || 'Add phone number'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Class Applying For:</span>
                <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                  {activeChild?.classApplying || 'Class 6'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Board Preference:</span>
                <span className="font-semibold text-navy">{activeChild?.board || 'CBSE / ICSE'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">School Type:</span>
                <span className="font-semibold text-navy capitalize">{activeChild?.typePreference || 'Boarding School'}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/account/children"
              className="block w-full py-2 text-center rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
            >
              Switch or Edit Student Profile
            </Link>
          </div>
        </div>

        {/* Career Stream Profiling Banner matching Image 8 */}
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-purple-50/70 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-indigo-600 text-white font-bold text-xs">
                🎯
              </span>
              <div>
                <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">Career Profiling</h3>
                <p className="text-[11px] text-indigo-700 font-medium">Class 8th to 12th Career Guidance</p>
              </div>
            </div>

            <p className="mt-3 text-xs text-indigo-900 leading-relaxed font-medium">
              Confused on what stream or subjects to choose? Take our student psychometric assessment and get personalized guidance on Science, Commerce, Humanities, and boarding specializations.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-indigo-200/60">
            <Link
              href="/account/counselling"
              className="block w-full py-2 text-center rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition shadow-xs"
            >
              Explore Stream Guidance →
            </Link>
          </div>
        </div>
      </div>

      {/* Critical Alerts / Upcoming Events */}
      {data?.upcomingTest && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <span className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">📋</span>
            <div className="text-xs">
              <p className="font-bold text-amber-900">Test / Interview Scheduled</p>
              <p className="text-amber-700 mt-0.5">{data.upcomingTest.schoolName}</p>
              <p className="text-slate-600 mt-1 font-medium">Slot: {new Date(data.upcomingTest.slot).toLocaleDateString()} ({data.upcomingTest.status})</p>
            </div>
          </div>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Enquiries Sent', count: counts.enquiries, href: '/account/enquiries', color: 'text-indigo-600', icon: '💬' },
          { label: 'Counselling Requests', count: counts.counselling ?? 0, href: '/account/counselling', color: 'text-violet-600', icon: '🎓' },
          { label: 'Saved Schools', count: counts.saved, href: '/account/saved', color: 'text-amber-600', icon: '⭐' },
          { label: 'Applications', count: counts.applications, href: '/account/applications', color: 'text-blue-600', icon: '📝' },
          { label: 'Unread Alerts', count: counts.unreadNotifications ?? 0, href: '/account/notifications', color: 'text-rose-600', icon: '🔔' },
        ].map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="flex flex-col justify-between p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-md transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-lg">{card.icon}</span>
              <span className={`text-xl font-black ${card.color}`}>{card.count}</span>
            </div>
            <p className="text-xs font-semibold text-slate-600 mt-2 group-hover:text-blue-600 transition">{card.label}</p>
          </Link>
        ))}
      </div>

      {/* Continue where you left off */}
      {data?.continueAction && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shrink-0">
              ➜
            </span>
            <div>
              <p className="text-xs font-bold text-slate-800">Continue where you left off</p>
              <p className="text-xs text-slate-600 mt-0.5">{data.continueAction.title} · <span className="font-semibold text-blue-700">{data.continueAction.status}</span></p>
            </div>
          </div>
          <Link
            href={data.continueAction.link}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 transition"
          >
            Resume →
          </Link>
        </div>
      )}

      {/* Recent Enquiry Activity & Notifications */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">Recent Enquiry Activity &amp; Updates</h2>
              <p className="text-[11px] text-slate-500">Live status synced from schools &amp; admissions desk</p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/enquire" className="rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white">
                + New Enquiry
              </Link>
              <Link href="/account/enquiries" className="text-[11px] font-bold text-blue-600 hover:underline">
                View All →
              </Link>
            </div>
          </div>
          {(data?.recentEnquiries || []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              No school enquiries submitted yet.{' '}
              <Link href="/enquire" className="font-bold text-blue-600 hover:underline">
                Submit your first enquiry →
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {(data?.recentEnquiries || []).map((enq) => (
                <div key={enq.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/schools/${encodeURIComponent(enq.schoolSlug || String(enq.schoolId))}`} className="text-xs font-bold text-slate-900 hover:text-blue-600 line-clamp-1">
                      {enq.schoolName}
                    </Link>
                    <p className="text-[11px] text-slate-500">
                      {enq.city} · {enq.classApplying || 'Admissions'} · {enq.createdAt ? new Date(enq.createdAt).toLocaleDateString() : ''}
                    </p>
                    {enq.responseNote && (
                      <p className="text-[11px] text-blue-800 mt-1 line-clamp-1 font-medium">
                        Reply: {enq.responseNote}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                    {enq.status === 'new' ? 'Submitted' : enq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">Notifications &amp; Important Updates</h2>
              <p className="text-[11px] text-slate-500">Status updates, school replies, and admission alerts</p>
            </div>
            <Link href="/account/notifications" className="text-[11px] font-bold text-blue-600 hover:underline">
              All Alerts →
            </Link>
          </div>
          {(data?.recentNotifications || []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              You are all caught up! Updates on your enquiries and counselling requests appear here.
            </div>
          ) : (
            <div className="space-y-2">
              {(data?.recentNotifications || []).map((n) => (
                <Link
                  key={n.id}
                  href={n.link || '/account/notifications'}
                  className={`block rounded-xl border p-3 transition hover:border-blue-300 ${
                    n.read ? 'border-slate-100 bg-slate-50/50' : 'border-blue-200 bg-blue-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 line-clamp-1">{n.title}</span>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{n.body}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Segregated Important Dates & Deadlines from ALL Schools */}
      <ImportantDatesExplorer compact maxItems={6} title="Important Dates & Deadlines (All Schools)" />

      {/* Recommended Schools Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recommended Boarding Schools</h2>
            <p className="text-xs text-slate-500">
              {activeChild ? `Matching ${activeChild.name}'s profile (${activeChild.classApplying}, ${activeChild.board || 'Any Board'})` : 'Top ranked boarding & day schools in India'}
            </p>
          </div>
          <Link href="/explore-schools" className="text-xs font-semibold text-blue-600 hover:underline">
            View all schools →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data?.recommendedSchools.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600">
                    {s.board || 'CBSE'}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-bold text-amber-600">
                    ★ {s.rating.toFixed(1)}
                  </span>
                </div>
                <Link href={`/schools/${s.slug}`} className="mt-2 block font-bold text-xs text-slate-900 hover:text-blue-600 line-clamp-1">
                  {s.name}
                </Link>
                <p className="text-[11px] text-slate-500 mt-0.5">{s.city}, {s.state}</p>
                <p className="text-[10px] font-semibold text-blue-600 mt-1">{s.schoolType}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link
                  href={`/schools/${s.slug}`}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  View Overview
                </Link>
                <Link
                  href={`/enquire?school=${encodeURIComponent(s.slug || String(s.id))}`}
                  className="px-3 py-1 rounded-xl text-xs font-bold transition bg-slate-900 hover:bg-blue-600 text-white"
                >
                  Enquire →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
