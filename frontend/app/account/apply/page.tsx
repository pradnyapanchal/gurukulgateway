'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useParent } from '@/components/account/ParentShell'
import { parentApi } from '@/lib/parent-api'
import { api } from '@/lib/admin-api'

interface SchoolOption {
  id: number
  name: string
  city?: string
  state?: string
}

export default function CommonApplyPage() {
  const router = useRouter()
  const { user, activeChild } = useParent()
  const [search, setSearch] = useState('')
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [selectedSchool, setSelectedSchool] = useState<SchoolOption | null>(null)
  const [studentName, setStudentName] = useState('')
  const [classApplying, setClassApplying] = useState('Class 6')
  const [guardianName, setGuardianName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (activeChild) {
      setStudentName((p) => p || activeChild.name || '')
      setClassApplying((p) => p || activeChild.classApplying || 'Class 6')
    }
    if (user) {
      setGuardianName((p) => p || [user.firstName, user.lastName].filter(Boolean).join(' '))
      setPhone((p) => p || user.phone || '')
    }
  }, [activeChild, user])

  useEffect(() => {
    const t = setTimeout(() => {
      const q = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''
      api<{ data?: any[]; results?: any[] }>(`/schools?light=1&limit=15${q}`)
        .then((res) => {
          const rows = Array.isArray(res?.data) ? res.data : res?.results || []
          setSchools(rows.map((x: any) => ({ id: Number(x.id), name: x.name, city: x.city, state: x.state })))
        })
        .catch(() => setSchools([]))
    }, 220)
    return () => clearTimeout(t)
  }, [search])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSchool) {
      setErr('Please search and select a school first.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await parentApi.submitBatch({
        schoolIds: [selectedSchool.id],
        childId: activeChild?.id,
        studentName: studentName.trim(),
        classApplying,
        guardianName: guardianName.trim(),
        email: user?.email,
        phone: phone.trim() || undefined,
        session: '2027-2028',
        message: message.trim() || undefined,
      })
      router.push('/account/applications')
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Unable to submit application.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Direct School Application</h1>
          <p className="text-xs text-slate-500 mt-1">
            Apply directly to any school, or use your <Link href="/account/basket" className="text-blue-600 underline">Application Basket</Link> to apply to up to 5 schools at once.
          </p>
        </div>
        <Link href="/account/applications" className="text-xs font-bold text-blue-600 hover:underline">
          View My Applications →
        </Link>
      </div>

      {err && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{err}</div>}

      <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Select Target School *</label>
          {selectedSchool ? (
            <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-blue-950 font-semibold">
              <span>{selectedSchool.name} {selectedSchool.city ? `(${selectedSchool.city})` : ''}</span>
              <button type="button" onClick={() => setSelectedSchool(null)} className="text-blue-700 underline cursor-pointer">
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type school name or city..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
              {schools.length > 0 && (
                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {schools.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSchool(s)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-900">{s.name}</span>
                      <span className="text-[11px] text-slate-400 shrink-0">{s.city || ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Student Name *</label>
            <input required value={studentName} onChange={(e) => setStudentName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Class Applying For *</label>
            <select value={classApplying} onChange={(e) => setClassApplying(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white">
              {['Nursery', 'KG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Parent / Guardian Name *</label>
            <input required value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Contact Mobile *</label>
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Notes / Hostel Preference (Optional)</label>
          <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
        </div>

        <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-2.5 font-bold text-white cursor-pointer disabled:opacity-50">
          {busy ? 'Submitting...' : 'Submit School Application →'}
        </button>
      </form>
    </div>
  )
}
