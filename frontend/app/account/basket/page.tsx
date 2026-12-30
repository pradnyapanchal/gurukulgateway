'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { parentApi, type BasketItem } from '@/lib/parent-api'

export default function BasketPage() {
  const router = useRouter()
  const [items, setItems] = useState<BasketItem[]>([])
  const [maxLimit, setMaxLimit] = useState(5)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [studentName, setStudentName] = useState('')
  const [classApplying, setClassApplying] = useState('Class 6')
  const [guardianName, setGuardianName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [bRes, pRes] = await Promise.all([
        parentApi.getBasket(),
        parentApi.getProfile().catch(() => null),
      ])
      setItems(bRes?.data?.items || [])
      setMaxLimit(bRes?.data?.maxBatchLimit || 5)
      const prof = pRes?.data?.user
      if (prof) {
        setGuardianName((g) => g || `${prof.firstName || ''} ${prof.lastName || ''}`.trim())
        setPhone((p) => p || prof.phone || '')
        setEmail((em) => em || prof.email || '')
        setClassApplying((c) => prof.classApplying || c)
      }
      const ov = await parentApi.getOverview().catch(() => null)
      const activeChild = ov?.data?.activeChild
      if (activeChild) {
        setStudentName((s) => s || activeChild.name || '')
        if (activeChild.classApplying) setClassApplying(activeChild.classApplying)
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleRemove = async (id: string) => {
    setBusyId(id)
    try {
      await parentApi.removeFromBasket(id)
      setItems((prev) => prev.filter((x) => x.id !== id))
      setMsg({ ok: true, text: 'School removed from your Application Basket.' })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to remove item' })
    } finally {
      setBusyId(null)
    }
  }

  const handleClear = async () => {
    if (!items.length || submitting) return
    setSubmitting(true)
    try {
      await parentApi.clearBasket()
      setItems([])
      setMsg({ ok: true, text: 'Application Basket cleared.' })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not clear basket' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!items.length || !studentName.trim() || !guardianName.trim()) {
      setMsg({ ok: false, text: 'Student name, guardian name, and at least 1 school are required.' })
      return
    }
    setSubmitting(true)
    setMsg(null)
    try {
      const res = await parentApi.submitBatch({
        schoolIds: items.map((i) => i.schoolId),
        studentName: studentName.trim(),
        classApplying,
        guardianName: guardianName.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        message: message.trim() || undefined,
      })
      const cnt = res?.data?.count || items.length
      setMsg({ ok: true, text: `Submitted ${cnt} application(s) in Batch ${res?.data?.batchId || ''}!` })
      await parentApi.clearBasket().catch(() => null)
      setItems([])
      setTimeout(() => router.push('/account/applications'), 1200)
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Batch submission failed' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Application Basket</h1>
          <p className="text-xs text-slate-500 mt-1">
            Apply once and send independent applications to up to {maxLimit} shortlisted schools together.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/explore-schools" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
            + Browse Schools
          </Link>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              disabled={submitting}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              Clear Basket
            </button>
          )}
        </div>
      </div>

      {msg && (
        <div className={`rounded-2xl border p-3.5 text-xs font-semibold ${msg.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
          {msg.text}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          Loading your application basket...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">Your Application Basket is empty</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Open any school profile and click &ldquo;Add to Application Basket&rdquo; to apply cleanly using the common admission form.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <Link href="/explore-schools" className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700">
              Explore Schools
            </Link>
            <Link href="/account/applications" className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
              View Submitted Applications
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 truncate">{item.schoolName}</h2>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.isEligible ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {item.isEligible ? 'Eligible' : 'Check Criteria'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.city}, {item.state} · {item.schoolType} · {item.board}
                  </p>
                  {!item.isEligible && item.eligibilityReasons?.length > 0 && (
                    <p className="text-[11px] text-amber-700 mt-1">{item.eligibilityReasons.join(' · ')}</p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleRemove(item.id)}
                  className="shrink-0 self-start sm:self-center rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  {busyId === item.id ? 'Removing...' : 'Remove'}
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleBatchSubmit} className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3.5 h-fit">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Common Admission Form ({items.length} school{items.length > 1 ? 's' : ''})
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Name *</label>
              <input value={studentName} onChange={(e) => setStudentName(e.target.value)} required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Class Applying *</label>
              <input value={classApplying} onChange={(e) => setClassApplying(e.target.value)} required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
              <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Notes</label>
              <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              {submitting ? 'Submitting Batch...' : `Submit to All ${items.length} Schools →`}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
