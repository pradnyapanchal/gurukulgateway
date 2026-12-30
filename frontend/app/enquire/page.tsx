'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { parentApi } from '@/lib/parent-api'
import { api } from '@/lib/admin-api'

interface SchoolOption {
  id: number
  slug: string
  name: string
  city: string
  state: string
  boards: string[]
  classes: string
  feeLabel?: string
  boardingType?: string
  type?: string
  admissionsOpen?: boolean
}

const CLASSES = [
  'Playgroup',
  'Nursery',
  'LKG',
  'UKG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
]

const BOARDS = ['CBSE', 'ICSE', 'IB', 'Cambridge / IGCSE', 'State Board', 'Open to Recommendations']

function EnquirePageInner() {
  const searchParams = useSearchParams()
  const schoolParam = searchParams.get('school') || searchParams.get('schoolId') || ''
  const classParam = searchParams.get('class') || ''

  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [schoolSearch, setSchoolSearch] = useState('')
  const [selectedSchool, setSelectedSchool] = useState<SchoolOption | null>(null)
  const [loadingSchools, setLoadingSchools] = useState(true)

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [studentName, setStudentName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [classApplying, setClassApplying] = useState(classParam || 'Class 6')
  const [preferredBoard, setPreferredBoard] = useState('CBSE')
  const [boardingType, setBoardingType] = useState('Residential')
  const [preferredLocation, setPreferredLocation] = useState('')
  const [message, setMessage] = useState(
    'I would like complete admission details, fee structure, entrance assessment dates, and seat availability for the upcoming session.'
  )

  // Guest OTP verification
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [resendTimer, setResendTimer] = useState(0)

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submittedInfo, setSubmittedInfo] = useState<{
    enquiryId: string
    schoolName: string
    schoolSlug: string
    message: string
  } | null>(null)

  // Load initial schools quickly with ?light=1 (up to 40) + resolve deep-linked ?school= directly
  useEffect(() => {
    setLoadingSchools(true)
    api<{ data?: { schools?: SchoolOption[] }; schools?: SchoolOption[] }>('/schools?light=1&limit=40')
      .then(async (res) => {
        const list: SchoolOption[] =
          (res as any)?.data?.schools ||
          (res as any)?.schools ||
          (Array.isArray((res as any)?.data) ? (res as any).data : []) ||
          []
        setSchools(list)
        if (schoolParam) {
          const lower = schoolParam.trim().toLowerCase()
          let match = list.find(
            (s) =>
              String(s.id) === lower ||
              (s.slug || '').toLowerCase() === lower ||
              (s.name || '').toLowerCase() === lower
          )
          if (!match) {
            try {
              const qRes = await api<{ data?: { schools?: SchoolOption[] }; schools?: SchoolOption[] }>(
                `/schools?light=1&limit=12&q=${encodeURIComponent(schoolParam.trim())}`
              )
              const qList: SchoolOption[] =
                (qRes as any)?.data?.schools ||
                (qRes as any)?.schools ||
                (Array.isArray((qRes as any)?.data) ? (qRes as any).data : []) ||
                []
              match =
                qList.find(
                  (s) =>
                    String(s.id) === lower ||
                    (s.slug || '').toLowerCase() === lower ||
                    (s.name || '').toLowerCase() === lower
                ) || qList[0]
              if (match) {
                setSchools((prev) => (prev.some((x) => x.id === match!.id) ? prev : [match!, ...prev]))
              }
            } catch {}
          }
          if (match) {
            setSelectedSchool(match)
            if (match.boards?.[0]) setPreferredBoard(match.boards[0])
            if (match.city) setPreferredLocation(`${match.city}${match.state ? `, ${match.state}` : ''}`)
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSchools(false))
  }, [schoolParam])

  // Debounced live DB search so any school across all states is selectable
  useEffect(() => {
    const q = schoolSearch.trim()
    if (q.length < 2) return
    const timer = setTimeout(() => {
      api<{ data?: { schools?: SchoolOption[] }; schools?: SchoolOption[] }>(
        `/schools?light=1&limit=24&q=${encodeURIComponent(q)}`
      )
        .then((res) => {
          const hits: SchoolOption[] =
            (res as any)?.data?.schools ||
            (res as any)?.schools ||
            (Array.isArray((res as any)?.data) ? (res as any).data : []) ||
            []
          if (!hits.length) return
          setSchools((prev) => {
            const seen = new Set(prev.map((x) => x.id))
            const extras = hits.filter((x) => !seen.has(x.id))
            return extras.length ? [...extras, ...prev] : prev
          })
        })
        .catch(() => {})
    }, 250)
    return () => clearTimeout(timer)
  }, [schoolSearch])

  // Pre-fill logged-in student profile
  useEffect(() => {
    parentApi
      .getProfile()
      .then((res) => {
        const u = res?.data?.user
        if (u) {
          setIsLoggedIn(true)
          setStudentName(`${u.firstName || ''} ${u.lastName || ''}`.trim())
          setEmail(u.email || '')
          setPhone(u.phone || '')
          if (u.preferences?.preferredClass && !classParam) setClassApplying(u.preferences.preferredClass)
          else if (u.classApplying && !classParam) setClassApplying(u.classApplying)
          if (u.preferences?.preferredBoard) setPreferredBoard(u.preferences.preferredBoard)
          if (u.preferences?.preferredLocation && !preferredLocation) setPreferredLocation(u.preferences.preferredLocation)
        }
      })
      .catch(() => setIsLoggedIn(false))
  }, [classParam])

  const filteredSchools = useMemo(() => {
    const q = schoolSearch.trim().toLowerCase()
    if (!q) return schools.slice(0, 24)
    return schools
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.city || '').toLowerCase().includes(q) ||
          (s.state || '').toLowerCase().includes(q) ||
          (s.boards || []).some((b) => b.toLowerCase().includes(q))
      )
      .slice(0, 24)
  }, [schools, schoolSearch])

  const handleSendOtp = async () => {
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid email address first.')
      return
    }
    setErrorMsg(null)
    try {
      await parentApi.sendOtp(email.trim())
      setOtpSent(true)
      setResendTimer(30)
      const timer = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to send verification code. Please check your email address.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    if (!selectedSchool) {
      setErrorMsg('Please select a school to send your enquiry to.')
      return
    }
    if (!studentName.trim()) {
      setErrorMsg('Please enter the student / parent name.')
      return
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.')
      return
    }

    setSubmitting(true)
    try {
      if (isLoggedIn) {
        const res = await parentApi.submitEnquiry({
          schoolId: selectedSchool.id,
          studentName: studentName.trim(),
          parentName: studentName.trim(),
          phone: phone.trim(),
          classApplying,
          board: preferredBoard,
          boardingType,
          preferredLocation: preferredLocation.trim() || `${selectedSchool.city}, ${selectedSchool.state}`,
          message: message.trim(),
        })
        setSubmittedInfo({
          enquiryId: res.data.enquiryId,
          schoolName: res.data.schoolName || selectedSchool.name,
          schoolSlug: res.data.schoolSlug || selectedSchool.slug || String(selectedSchool.id),
          message: res.data.message || `Your enquiry for ${selectedSchool.name} has been submitted!`,
        })
      } else {
        if (!otpSent || otpCode.trim().length < 4) {
          setErrorMsg('Please click "Send OTP" and verify your email address before submitting your enquiry.')
          setSubmitting(false)
          return
        }
        const res = await parentApi.guestEnquiry({
          name: studentName.trim(),
          email: email.trim(),
          code: otpCode.trim(),
          phone: phone.trim(),
          schoolId: selectedSchool.id,
          classApplying,
          message: `${message.trim()} [Board: ${preferredBoard} | Preference: ${boardingType}]`,
        })
        setIsLoggedIn(true)
        setSubmittedInfo({
          enquiryId: res.data.enquiryId,
          schoolName: selectedSchool.name,
          schoolSlug: selectedSchool.slug || String(selectedSchool.id),
          message: `Enquiry submitted for ${selectedSchool.name}! Your student account has been verified so you can track school responses.`,
        })
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not submit enquiry right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-6">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link href="/explore-schools" className="hover:text-blue-600">
              Explore Schools
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-bold">School Admission Enquiry</span>
          </div>
          <Link
            href={isLoggedIn ? '/account/enquiries' : '/login?next=/account/enquiries'}
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            Track My Enquiries →
          </Link>
        </div>

        {/* Header Card */}
        <div className="rounded-3xl bg-linear-to-r from-[#0e1f4d] via-[#1b3680] to-[#2563eb] p-6 sm:p-8 text-white shadow-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
            Official Admission Enquiry Desk
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-black">
            {selectedSchool ? `Enquire at ${selectedSchool.name}` : 'Submit a School Admission Enquiry'}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-blue-100 max-w-2xl">
            {selectedSchool
              ? `${selectedSchool.city}, ${selectedSchool.state} · ${(selectedSchool.boards || []).join(', ') || 'CBSE'} · Classes ${selectedSchool.classes || 'Nursery - 12'}`
              : 'Select a school below and send your admission enquiry directly to the school admissions office. Track status updates and official replies in your Student Panel.'}
          </p>
        </div>

        {submittedInfo ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">
              ✓
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">Enquiry Submitted Successfully!</h2>
              <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">{submittedInfo.message}</p>
              <p className="mt-1 text-xs text-slate-400 font-mono">
                Reference ID: {submittedInfo.enquiryId}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/account/enquiries"
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition"
              >
                Track in My Enquiries →
              </Link>
              <Link
                href={`/schools/${encodeURIComponent(submittedInfo.schoolSlug)}`}
                className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-800 transition"
              >
                View {submittedInfo.schoolName} Profile
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedInfo(null)
                  setSelectedSchool(null)
                }}
                className="rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-5 py-2.5 text-xs font-bold text-blue-700 transition cursor-pointer"
              >
                Enquire at Another School
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            {errorMsg && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                {errorMsg}
              </div>
            )}

            {/* School Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                  1. Selected School *
                </label>
                {selectedSchool && (
                  <button
                    type="button"
                    onClick={() => setSelectedSchool(null)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Change School
                  </button>
                )}
              </div>

              {selectedSchool ? (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-black text-[#0e1f4d]">{selectedSchool.name}</h3>
                      {selectedSchool.admissionsOpen && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          Admissions Open
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {selectedSchool.city}, {selectedSchool.state} · {(selectedSchool.boards || []).join(', ') || 'CBSE'} · Classes {selectedSchool.classes || 'Nursery - 12'}
                    </p>
                  </div>
                  <Link
                    href={`/schools/${encodeURIComponent(selectedSchool.slug || String(selectedSchool.id))}`}
                    className="text-xs font-bold text-blue-700 hover:underline shrink-0"
                  >
                    View Full Profile →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={schoolSearch}
                    onChange={(e) => setSchoolSearch(e.target.value)}
                    placeholder="Search school by name, city, state, or board..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                  />
                  {loadingSchools ? (
                    <p className="text-xs text-slate-400">Loading schools from database...</p>
                  ) : (
                    <div className="max-h-56 overflow-y-auto grid sm:grid-cols-2 gap-2 pr-1">
                      {filteredSchools.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSelectedSchool(s)
                            if (s.boards?.[0]) setPreferredBoard(s.boards[0])
                            setPreferredLocation(`${s.city}${s.state ? `, ${s.state}` : ''}`)
                          }}
                          className="text-left rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 p-3 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">{s.name}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {s.city}, {s.state} · {(s.boards || []).join(', ') || 'CBSE'}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Student & Contact Details */}
            <div className="space-y-3 border-t border-slate-100 pt-5">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-700">
                2. Student &amp; Admission Details
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student / Parent Full Name *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class Seeking Admission *</label>
                  <select
                    value={classApplying}
                    onChange={(e) => setClassApplying(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 outline-none"
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Board</label>
                  <select
                    value={preferredBoard}
                    onChange={(e) => setPreferredBoard(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 outline-none"
                  >
                    {BOARDS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Boarding / Day Preference</label>
                  <select
                    value={boardingType}
                    onChange={(e) => setBoardingType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 outline-none"
                  >
                    <option value="Residential">Full Boarding (Residential)</option>
                    <option value="Day Boarding">Day Boarding</option>
                    <option value="Day School">Day School</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Location</label>
                  <input
                    type="text"
                    value={preferredLocation}
                    onChange={(e) => setPreferredLocation(e.target.value)}
                    placeholder="City / State"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              {/* Email verification block */}
              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-2.5">
                <label className="block text-xs font-bold text-slate-800">
                  Email Address {isLoggedIn ? '(Verified Account)' : '(6-digit OTP Verification Required) *'}
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="email"
                    required
                    disabled={isLoggedIn}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setOtpSent(false)
                    }}
                    placeholder="student@example.com"
                    className="flex-1 min-w-52 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 disabled:bg-slate-100"
                  />
                  {!isLoggedIn && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={resendTimer > 0 || !email.includes('@')}
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      {resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Send OTP'}
                    </button>
                  )}
                </div>
                {!isLoggedIn && otpSent && (
                  <div className="pt-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Enter 6-digit verification code sent to {email}
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-40 rounded-xl border border-blue-400 bg-white px-3 py-2 text-center font-mono text-sm font-bold tracking-widest"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Counselling Requirements / Specific Questions
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-[11px] text-slate-500">
                Stored securely in your Student Panel &amp; routed directly to the selected school&apos;s admissions desk.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-7 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition cursor-pointer"
              >
                {submitting ? 'Submitting Enquiry...' : 'Submit Official School Enquiry →'}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}

export default function EnquirePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      }
    >
      <EnquirePageInner />
    </Suspense>
  )
}
