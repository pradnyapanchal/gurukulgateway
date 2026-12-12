'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type CounsellingData } from '@/lib/parent-api'

export default function CounsellingPage() {
  const router = useRouter()
  const { user, activeChild, refreshData } = useParent()
  const [data, setData] = useState<CounsellingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState(false)
  const [confirmMsg, setConfirmMsg] = useState<string | null>(null)
  const [showNewForm, setShowNewForm] = useState(false)

  // Form
  const [studentName, setStudentName] = useState(activeChild?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [classApplying, setClassApplying] = useState(activeChild?.classApplying || 'Class 6')
  const [preferredLocation, setPreferredLocation] = useState('Dehradun, Mussoorie, Shimla')
  const [budget, setBudget] = useState('4 - 7 Lakhs / year')

  const loadCounselling = () => {
    setLoading(true)
    parentApi.getCounselling()
      .then((res) => setData(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadCounselling()
  }, [])

  useEffect(() => {
    if (activeChild?.name && !studentName) setStudentName(activeChild.name)
    if (user?.phone && !phone) setPhone(user.phone)
    if (activeChild?.classApplying && !classApplying) setClassApplying(activeChild.classApplying)
  }, [activeChild, user])

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setRequesting(true)
    setConfirmMsg(null)
    try {
      const res = await parentApi.requestCounselling({
        studentName,
        phone,
        classApplying,
        preferredLocation,
        budget,
      })
      const successText = res?.data?.message || 'Counselling request submitted successfully! An expert admissions advisor has been assigned to assist you.'
      setConfirmMsg(successText)
      setShowNewForm(false)
      loadCounselling()
    } catch (e) {
      alert('Failed to request counselling')
    } finally {
      setRequesting(false)
    }
  }

  const handleApplyAllRecommended = async () => {
    try {
      const res = await parentApi.applyAllRecommended()
      await refreshData()
      alert(res.data.message)
      router.push('/account/applications')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add recommended schools')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-linear-to-r from-blue-700 to-indigo-800 p-6 sm:p-8 text-white shadow-lg">
        <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider">
          Free Admissions Guidance
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black text-white">
          GurukulGateway Education Counselling
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">
          Get unbiased, expert advice tailored to your budget, board preference, and child's interests. Free at launch.
        </p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : data?.hasRequest && data.request && !showNewForm ? (
        <div className="space-y-6">
          {/* Active Session Status Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Your Counselling Status</h2>
                <p className="text-xs text-slate-500">Student: {data.request.studentName} ({data.request.classApplying})</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                  {data.request.status}
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewForm(true)}
                  className="px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  + New Counselling Request
                </button>
              </div>
            </div>

            {confirmMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                ✓ {confirmMsg}
              </div>
            )}
            {(data.requests && data.requests.length > 1) && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  All Your Counselling Requests ({data.requests.length})
                </p>
                <div className="space-y-1.5">
                  {data.requests.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg border border-slate-200 px-3 py-2 text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{r.studentName}</span>
                        <span className="text-slate-500"> · {r.classApplying} · {r.preferredLocation || 'Any Location'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{r.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-700">
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-slate-400 font-semibold mb-1">Assigned Advisor:</p>
                <p className="font-bold text-slate-900 text-sm">{data.request.counsellorName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Specialist in Residential & Boarding Schools</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-slate-400 font-semibold mb-1">Session Schedule:</p>
                <p className="font-bold text-slate-900 text-sm">
                  {data.request.sessionTime ? new Date(data.request.sessionTime).toLocaleString('en-IN') : 'Call in Progress / Within 24h'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Free 1-on-1 Phone / Video Call</p>
              </div>
            </div>
          </div>

          {/* Counsellor Recommended Shortlist */}
          {data.request.recommendedSchools && data.request.recommendedSchools.length > 0 && (
            <div className="rounded-2xl border border-blue-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Recommended Shortlist by Counsellor</h3>
                  <p className="text-xs text-slate-500">Schools curated based on your preferences</p>
                </div>
                <button
                  onClick={handleApplyAllRecommended}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition"
                >
                  ⚡ Apply to All Recommended
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {data.request.recommendedSchools.map((s) => (
                  <div key={s.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                    <p className="font-bold text-xs text-slate-900">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.city}, {s.state} · {s.board} · {s.schoolType}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Request Form */
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Request Free 1-on-1 Guidance</h2>
          {confirmMsg && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 shadow-2xs">
              ✓ {confirmMsg}
            </div>
          )}
          <form onSubmit={handleRequest} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student Name *</label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Class Applying For *</label>
                <input
                  type="text"
                  required
                  value={classApplying}
                  onChange={(e) => setClassApplying(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Annual Budget Preference</label>
                <input
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. 3 to 6 Lakhs"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Location / States</label>
                <input
                  type="text"
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={requesting}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-50"
              >
                {requesting ? 'Connecting...' : 'Request Free Counselling Call →'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
