'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type BasketItem } from '@/lib/parent-api'

export default function CommonApplyPage() {
  const router = useRouter()
  const { user, activeChild, refreshData } = useParent()
  const [basketItems, setBasketItems] = useState<BasketItem[]>([])
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Form states pre-filled from active child and parent profile
  const [studentName, setStudentName] = useState('')
  const [classApplying, setClassApplying] = useState('Class 6')
  const [dob, setDob] = useState('2015-05-15')
  const [gender, setGender] = useState('Boys')
  const [guardianName, setGuardianName] = useState('')
  const [relation, setRelation] = useState('Parent')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [session, setSession] = useState('2026-2027')
  const [message, setMessage] = useState('')

  // Consents
  const [consentTerms, setConsentTerms] = useState(true)
  const [consentContact, setConsentContact] = useState(true)

  useEffect(() => {
    // Pre-fill
    if (activeChild) {
      setStudentName(activeChild.name || '')
      setClassApplying(activeChild.classApplying || 'Class 6')
      if (activeChild.dob) setDob(activeChild.dob)
      if (activeChild.gender) setGender(activeChild.gender)
    }
    if (user) {
      setGuardianName(`${user.firstName} ${user.lastName}`.trim())
      setPhone(user.phone || '')
      setEmail(user.email || '')
      setAddress((user.city && user.state ? `${user.city}, ${user.state}` : '') || '')
    }

    // Load basket
    parentApi.getBasket(activeChild?.id)
      .then((res) => {
        const eligible = (res.data.items || []).filter((it) => it.isEligible)
        setBasketItems(eligible)
        setSelectedSchoolIds(eligible.map((it) => it.schoolId))
      })
      .finally(() => setLoading(false))
  }, [activeChild, user])

  const toggleSchool = (sid: number) => {
    setSelectedSchoolIds((prev) =>
      prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedSchoolIds.length === 0) {
      alert('Please select at least 1 school to receive this application.')
      return
    }
    if (!consentTerms || !consentContact) {
      alert('Please agree to the mandatory terms and contact consent.')
      return
    }

    setSubmitting(true)
    try {
      const res = await parentApi.submitBatch({
        schoolIds: selectedSchoolIds,
        childId: activeChild?.id,
        studentName,
        classApplying,
        dob,
        gender,
        guardianName,
        relation,
        phone,
        email,
        address,
        session,
        message,
      })

      await refreshData()
      alert(`Applications successfully submitted! Batch Reference: ${res.data.batchId}`)
      router.push('/account/applications')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (basketItems.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center max-w-lg mx-auto">
        <span className="text-4xl">🎒</span>
        <h3 className="mt-3 text-base font-bold text-slate-900">No Eligible Schools in Basket</h3>
        <p className="mt-1 text-xs text-slate-500">
          Please add eligible schools to your application basket before submitting a common application.
        </p>
        <Link
          href="/explore-schools"
          className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
        >
          Explore Schools →
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1">
          <Link href="/account/basket" className="hover:underline">← Back to Basket</Link>
          <span>•</span>
          <span>Batch Common Application</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900">Common Admission Application</h1>
        <p className="text-xs text-slate-500 mt-1">
          Apply once, send to many. Each school receives an independent application lead. No school sees where else you have applied.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Receiving Schools Selection */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-bold text-slate-900">
              1. Schools Receiving this Application ({selectedSchoolIds.length} of {basketItems.length} selected)
            </h2>
            <span className="text-[11px] text-slate-500">Untick any school you wish to exclude</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {basketItems.map((s) => {
              const checked = selectedSchoolIds.includes(s.schoolId)
              return (
                <label
                  key={s.schoolId}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    checked ? 'bg-blue-50/60 border-blue-300' : 'bg-slate-50 border-slate-200 opacity-60'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSchool(s.schoolId)}
                    className="mt-1 h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">{s.schoolName}</p>
                    <p className="text-[11px] text-slate-500">{s.city}, {s.state} · {s.board}</p>
                  </div>
                </label>
              )
            })}
          </div>
        </div>

        {/* Section 2: Student Details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            2. Student Details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student Full Name *</label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Class Applying For *</label>
              <input
                type="text"
                required
                value={classApplying}
                onChange={(e) => setClassApplying(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
              >
                <option value="Boys">Boy</option>
                <option value="Girls">Girl</option>
                <option value="Co-ed">Co-ed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Parent / Guardian Information */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            3. Parent / Guardian Contact Details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Name *</label>
              <input
                type="text"
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Relationship to Student</label>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Phone (For School Admissions Office) *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Verified Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">City, State / Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Dehradun, Uttarakhand"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Academic Preferences & Message */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            4. Academic Session & Notes
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session *</label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
              >
                <option value="2026-2027">2026 - 2027</option>
                <option value="2027-2028">2027 - 2028</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Brief Note for Admissions Office (Optional)</label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share any special interests, sports achievements, or queries."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Consents & Submission */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            5. Declarations & Consent
          </h2>

          <div className="space-y-2 text-xs text-slate-700">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentTerms}
                onChange={(e) => setConsentTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <span>I confirm that the details provided above are true and accurate to the best of my knowledge. (Required)</span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentContact}
                onChange={(e) => setConsentContact(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <span>I consent to the {selectedSchoolIds.length} selected school(s) contacting me directly regarding admissions and schedules. (Required)</span>
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
            <Link
              href="/account/basket"
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || selectedSchoolIds.length === 0}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition flex items-center gap-2"
            >
              {submitting ? 'Submitting Batch Applications...' : `Submit to ${selectedSchoolIds.length} School(s) →`}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
