'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { parentApi } from '@/lib/parent-api'
import { api } from '@/lib/admin-api'

interface EnquiryModalProps {
  isOpen: boolean
  onClose: () => void
  schoolId: number
  schoolName: string
  schoolCity?: string | undefined
  initialClass?: string | undefined
}

const CLASSES = [
  'Playgroup',
  'Nursery',
  'LKG',
  'UKG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
]

export default function EnquiryModal({
  isOpen,
  onClose,
  schoolId,
  schoolName,
  schoolCity,
  initialClass = 'Class 1',
}: Readonly<EnquiryModalProps>) {
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)

  // Auth detection
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  // Form Fields
  const [parentName, setParentName] = useState('')
  const [childName, setChildName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [country, setCountry] = useState('India')
  const [city, setCity] = useState(
    typeof window !== 'undefined'
      ? localStorage.getItem('gurukul_user_city') || ''
      : ''
  )
  const [boardingType, setBoardingType] = useState('Residential')
  const [classApplying, setClassApplying] = useState(initialClass)
  const [hasSubscription, setHasSubscription] = useState<boolean | null>(null)
  const [message, setMessage] = useState(
    'I would like to inquire about admissions, eligibility criteria, and fee structure for the upcoming session.'
  )

  // Guest OTP
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)

  useEffect(() => {
    if (initialClass) {
      setClassApplying(initialClass)
    }
  }, [initialClass])

  // Check if school has lead subscription
  useEffect(() => {
    if (!isOpen || !schoolId) return
    try {
      const storedPlan = localStorage.getItem(`school_plan_${schoolId}`)
      if (storedPlan) {
        setHasSubscription(storedPlan !== 'free')
      }
    } catch {}

    api<{ data: { hasSubscription?: boolean } }>(`/schools/${schoolId}/profile`)
      .then((res) => {
        if (res?.data?.hasSubscription !== undefined) {
          setHasSubscription(Boolean(res.data.hasSubscription))
        }
      })
      .catch(() => null)
  }, [isOpen, schoolId])

  // Try pre-filling if logged in
  useEffect(() => {
    if (!isOpen) return
    parentApi
      .getProfile()
      .then((res) => {
        if (res?.data?.user) {
          setIsLoggedIn(true)
          const u = res.data.user
          setParentName(`${u.firstName || ''} ${u.lastName || ''}`.trim())
          setEmail(u.email || '')
          setPhone(u.phone || '')
          if ((u as any).city) setCity((u as any).city)
          else if ((u as any).location) setCity((u as any).location)
        }
      })
      .catch(() => {
        setIsLoggedIn(false)
      })

    // Also try pre-filling child
    parentApi
      .getChildren()
      .then((res) => {
        const activeId = res?.data?.activeChildId
        const children = res?.data?.children || []
        const active = children.find((c) => c.id === activeId) || children[0]
        if (active) {
          setChildName(active.name || '')
          if (active.classApplying) setClassApplying(active.classApplying)
        }
      })
      .catch(() => null)
  }, [isOpen])

  const startTimer = () => {
    setResendTimer(30)
    const interval = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const handleSendOtp = async () => {
    setErrorMsg(null)
    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid official email address.')
      return
    }
    setLoading(true)
    try {
      await parentApi.sendOtp(email.trim().toLowerCase())
      setOtpSent(true)
      startTimer()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send verification code')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!parentName.trim()) {
      setErrorMsg('Parent / Guardian name is required.')
      return
    }

    const cleanPhone = phone.trim().replace(/\D/g, '')
    if (cleanPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.')
      return
    }

    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.')
      return
    }

    setLoading(true)
    const formattedMessage = `[Student: ${childName || 'N/A'}, City: ${city || 'N/A'}, Country: ${country}, Boarding: ${boardingType}] ${message.trim()}`
    try {
      if (isLoggedIn) {
        // Direct authenticated enquiry
        await api(`/schools/${schoolId}/enquiries`, 'POST', {
          parentName: parentName.trim(),
          phone: cleanPhone,
          email: email.trim().toLowerCase(),
          classApplying,
          message: formattedMessage,
        })
      } else {
        // Guest enquiry with OTP verification
        if (!otpSent) {
          setErrorMsg('Please click "Send OTP" to verify your email.')
          setLoading(false)
          return
        }
        if (!otpCode || otpCode.trim().length !== 6) {
          setErrorMsg('Please enter the 6-digit email verification code.')
          setLoading(false)
          return
        }

        await parentApi.guestEnquiry({
          name: parentName.trim(),
          email: email.trim().toLowerCase(),
          code: otpCode.trim(),
          phone: cleanPhone,
          schoolId,
          classApplying,
          message: formattedMessage,
        })
      }

      setIsSuccess(true)
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not deliver enquiry. Please check your details and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Header */}
        <div className="bg-linear-to-r from-[#0b2447] to-[#163866] p-5 text-white flex items-center justify-between">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Direct School Enquiry
            </span>
            <h3 className="text-lg font-bold tracking-tight text-white line-clamp-1">{schoolName}</h3>
            {schoolCity && <p className="text-xs text-slate-300">{schoolCity}</p>}
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSuccess ? (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h4 className="text-xl font-bold text-slate-900">Enquiry Delivered Successfully!</h4>
              <p className="text-sm text-slate-600 max-w-sm mx-auto">
                The admissions office at <strong className="text-slate-900">{schoolName}</strong> has received your
                inquiry. Their responses will appear in your Parent Portal.
              </p>
              <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/account/enquiries"
                  className="rounded-xl bg-[#2563eb] hover:bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition shadow-sm"
                >
                  View My Enquiries & Leads →
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              {/* Institution Lead Subscription Routing Notice */}
              {hasSubscription === true ? (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-3 flex items-start gap-2.5 text-xs text-emerald-900 shadow-2xs">
                  <span className="text-base shrink-0">⚡</span>
                  <div>
                    <span className="font-bold block text-emerald-950">Verified Admissions Desk</span>
                    <span className="text-[11px] leading-tight text-emerald-800">
                      {schoolName} has an active lead subscription. Your enquiry, contact phone, and email will be forwarded directly to the school admissions team.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-3 flex items-start gap-2.5 text-xs text-amber-900 shadow-2xs">
                  <span className="text-base shrink-0">ℹ️</span>
                  <div>
                    <span className="font-bold block text-amber-950">Standard Directory Institution</span>
                    <span className="text-[11px] leading-tight text-amber-800">
                      For standard directory listings, student interest (Student Name, Parent Name, Country, City, Class) is shared with the school. Direct phone &amp; email contact are unlocked once the school activates their lead subscription.
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    <span>Parent / Guardian Name *</span>
                    {isLoggedIn && (
                      <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded lowercase first-letter:uppercase">
                        🔒 Locked
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={isLoggedIn}
                    placeholder="e.g. Rajesh Sharma"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className={`w-full h-10 px-3 rounded-lg border text-xs sm:text-sm text-slate-900 outline-none ${
                      isLoggedIn
                        ? 'bg-slate-100 border-slate-300 cursor-not-allowed select-none font-medium'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white'
                    }`}
                  />
                </div>

                <div>
                  <label className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    <span>Student / Child Name</span>
                    {isLoggedIn && Boolean(childName) && (
                      <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded lowercase first-letter:uppercase">
                        🔒 Locked
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    readOnly={isLoggedIn && Boolean(childName)}
                    placeholder="e.g. Aarav Sharma"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className={`w-full h-10 px-3 rounded-lg border text-xs sm:text-sm text-slate-900 outline-none ${
                      isLoggedIn && Boolean(childName)
                        ? 'bg-slate-100 border-slate-300 cursor-not-allowed select-none font-medium'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white'
                    }`}
                  />
                </div>
              </div>

              {/* Country & City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. India"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Your City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pune, Dehradun, Delhi"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    <span>10-Digit Mobile *</span>
                    {isLoggedIn && Boolean(phone) && (
                      <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-1.5 py-0.2 rounded lowercase first-letter:uppercase">
                        🔒 Locked
                      </span>
                    )}
                  </label>
                  <input
                    type="tel"
                    required
                    readOnly={isLoggedIn && Boolean(phone)}
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className={`w-full h-10 px-3 rounded-lg border text-xs sm:text-sm font-mono text-slate-900 outline-none ${
                      isLoggedIn && Boolean(phone)
                        ? 'bg-slate-100 border-slate-300 cursor-not-allowed select-none font-medium'
                        : 'border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Admission Class *
                  </label>
                  <select
                    value={classApplying}
                    onChange={(e) => setClassApplying(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Boarding Type Preference */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Boarding / Day Preference
                </label>
                <select
                  value={boardingType}
                  onChange={(e) => setBoardingType(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                >
                  <option value="Residential">Full Boarding (Residential)</option>
                  <option value="Day Boarding">Day Boarding</option>
                  <option value="Day School">Day School</option>
                </select>
              </div>

              {/* Email Section */}
              <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3 space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-800">
                  Email Address (Verification) *
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    disabled={isLoggedIn}
                    placeholder="parent@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setOtpSent(false)
                    }}
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600 disabled:bg-slate-100"
                  />
                  {!isLoggedIn && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading || resendTimer > 0 || !email.includes('@')}
                      className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-xs shrink-0 transition"
                    >
                      {resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Send OTP'}
                    </button>
                  )}
                </div>

                {!isLoggedIn && otpSent && (
                  <div className="pt-2 border-t border-blue-200">
                    <label className="block text-[10px] font-bold uppercase text-slate-700 mb-1">
                      Enter 6-digit verification code
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      placeholder="123456"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      className="w-36 h-8 px-2 text-center font-mono font-bold tracking-widest text-sm rounded border border-blue-400 bg-white"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Message / Specific Questions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Sending Enquiry...' : 'Submit Official Enquiry →'}
                </button>
              </div>

              <p className="text-[11px] text-center text-slate-500">
                Your enquiry will be sent directly to {schoolName}&apos;s admissions dashboard.
              </p>
              <p className="text-[10px] text-center text-slate-400 italic">
                The platform facilitates verified direct enquiries and never decides admission or promises a seat. Your details go only to the school you choose.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
