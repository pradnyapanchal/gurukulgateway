'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { parentApi } from '@/lib/parent-api'

export default function RegisterWizard() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Step 1: Email & OTP Verification
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)

  // Step 2: About You
  const [accountType, setAccountType] = useState<'parent' | 'student'>('parent')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [phone, setPhone] = useState('')
  const [parentEmail, setParentEmail] = useState('')

  // Step 3: Child / Education Details
  const [childName, setChildName] = useState('')
  const [classApplying, setClassApplying] = useState('Class 6')
  const [gender, setGender] = useState('Boys')
  const [dob, setDob] = useState('')
  const [board, setBoard] = useState('CBSE')
  const [typePreference, setTypePreference] = useState('boarding')
  const [budget, setBudget] = useState('4 - 7 Lakhs')

  // Consents
  const [consentTerms, setConsentTerms] = useState(true)
  const [consentContact, setConsentContact] = useState(true)
  const [consentEmailUpdates, setConsentEmailUpdates] = useState(false)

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
    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      await parentApi.sendOtp(email.trim().toLowerCase())
      setOtpSent(true)
      startTimer()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send verification code')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      // Login/provision with OTP
      await parentApi.loginWithOtp(email.trim().toLowerCase(), otpCode.trim())
      setStep(2)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid code or verification failed')
    } finally {
      setLoading(false)
    }
  }

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!firstName.trim()) {
      setErrorMsg('First name is required.')
      return
    }
    setErrorMsg(null)
    setStep(3)
  }

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!consentTerms || !consentContact) {
      setErrorMsg('Please accept the required terms and contact consents.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      // 1. Update Profile
      await parentApi.updateProfile({
        firstName,
        lastName,
        phone,
        city,
        state,
        consentEmailUpdates,
      })

      // 2. Create Child Profile
      await parentApi.createChild({
        name: childName.trim() || `${firstName}'s Child`,
        classApplying,
        gender,
        dob: dob || null,
        board,
        typePreference,
        budget,
      })

      router.push('/account')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to finalize registration')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <Link href="/home" className="flex items-center justify-center gap-2 mb-2 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white font-black text-lg shadow-md group-hover:scale-105 transition">
            G
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900">GurukulGateway</span>
        </Link>
        <h2 className="text-center text-2xl font-black text-slate-900 tracking-tight">
          Create Parent or Student Account
        </h2>
        <p className="mt-1 text-center text-xs text-slate-500">
          3 simple steps to search, compare, and apply to top schools in India.
        </p>

        {/* Wizard Progress Steps */}
        <div className="mt-6 flex items-center justify-between max-w-sm mx-auto">
          {[
            { num: 1, label: 'Verify Email' },
            { num: 2, label: 'About You' },
            { num: 3, label: 'Child Profile' },
          ].map((st) => (
            <div key={st.num} className="flex flex-col items-center">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                  step === st.num
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                    : step > st.num
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                {step > st.num ? '✓' : st.num}
              </span>
              <span className={`text-[11px] font-semibold mt-1 ${step >= st.num ? 'text-slate-900' : 'text-slate-400'}`}>
                {st.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-900/5 rounded-3xl border border-slate-200 sm:px-10">
          {errorMsg && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}

          {/* STEP 1: VERIFY EMAIL */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Step 1: Verify Email Address</h3>
                <p className="text-xs text-slate-500">We send a secure 6-digit OTP code to your inbox (delivered via Brevo).</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="flex-1 rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || resendTimer > 0}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold shrink-0 transition"
                  >
                    {resendTimer > 0 ? `${resendTimer}s` : otpSent ? 'Resend' : 'Send Code'}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Enter 6-Digit Verification Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full text-center tracking-widest font-mono text-lg rounded-xl border border-slate-300 p-2.5 focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition"
                  >
                    {loading ? 'Verifying...' : 'Verify Code & Continue →'}
                  </button>
                </div>
              )}

              <div className="pt-3 text-center border-t border-slate-100">
                <p className="text-xs text-slate-600">
                  Already registered?{' '}
                  <Link href="/login" className="font-bold text-blue-600 hover:underline">
                    Sign in
                  </Link>
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: ABOUT YOU */}
          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Step 2: About You</h3>
                <p className="text-xs text-slate-500">Provide basic contact info for school admissions officers.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">I am registering as *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAccountType('parent')}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      accountType === 'parent' ? 'bg-blue-50 border-blue-600 text-blue-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Parent or Guardian
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('student')}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      accountType === 'student' ? 'bg-blue-50 border-blue-600 text-blue-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Student (Class 11-12)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Dehradun"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="e.g. Uttarakhand"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number (Optional, stored for schools to call)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210 (never verified by SMS)"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {accountType === 'student' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Parent Email (If under 18)</label>
                  <input
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition"
                >
                  Continue to Child Details →
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: CHILD PROFILE & CONSENT */}
          {step === 3 && (
            <form onSubmit={handleFinalSubmit} className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Step 3: Child Education Profile & Consents</h3>
                <p className="text-xs text-slate-500">Configures school eligibility rules and pre-fills your common application forms.</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Child Full Name *</label>
                  <input
                    type="text"
                    required
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class Applying For *</label>
                  <select
                    value={classApplying}
                    onChange={(e) => setClassApplying(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    {['Playgroup', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Boys">Boys (Male)</option>
                    <option value="Girls">Girls (Female)</option>
                    <option value="Co-ed">Co-educational</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Annual Budget</label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="< 2 Lakhs">&lt; ₹2 Lakhs</option>
                    <option value="2 - 4 Lakhs">₹2 - 4 Lakhs</option>
                    <option value="4 - 7 Lakhs">₹4 - 7 Lakhs</option>
                    <option value="7 - 12 Lakhs">₹7 - 12 Lakhs</option>
                    <option value="12+ Lakhs">₹12+ Lakhs</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Board Preference</label>
                  <select
                    value={board}
                    onChange={(e) => setBoard(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="IB">IB</option>
                    <option value="Cambridge (IGCSE)">Cambridge</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Type Preference</label>
                  <select
                    value={typePreference}
                    onChange={(e) => setTypePreference(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="boarding">Boarding School</option>
                    <option value="day">Day School</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>

              {/* Mandatory Consents */}
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={consentTerms}
                    onChange={(e) => setConsentTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded text-blue-600"
                  />
                  <span>I agree to the Terms of Service and Privacy Policy. (Required)</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={consentContact}
                    onChange={(e) => setConsentContact(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded text-blue-600"
                  />
                  <span>Schools I choose to apply to or enquire with may contact me. (Required)</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentEmailUpdates}
                    onChange={(e) => setConsentEmailUpdates(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded text-blue-600"
                  />
                  <span>Send me admission deadline and fee alerts by email. (Optional)</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition"
                >
                  {loading ? 'Creating Account...' : 'Complete Registration & Open Panel →'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
