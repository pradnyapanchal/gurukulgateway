'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { parentApi } from '@/lib/parent-api'

const generateCaptcha = () => {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  let res = ''
  for (let i = 0; i < 5; i++) {
    res += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return res
}

export default function RegisterWizard() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Step 1: Email & OTP Verification + CAPTCHA
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [captchaCode, setCaptchaCode] = useState('VBEMX')
  const [captchaInput, setCaptchaInput] = useState('')

  // Step 2: About You + Password
  const [accountType, setAccountType] = useState<'parent' | 'student'>('parent')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [phone, setPhone] = useState('')
  const [parentEmail, setParentEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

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

  useEffect(() => {
    setCaptchaCode(generateCaptcha())
  }, [])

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
    if (!captchaInput.trim() || captchaInput.trim().toUpperCase() !== captchaCode.toUpperCase()) {
      setErrorMsg('Please enter the correct 5-character security verification (CAPTCHA) code.')
      return
    }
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
    if (password.trim() && password.trim().length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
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
      // 1. Update Profile (including optional password, role, and parentEmail)
      await parentApi.updateProfile({
        firstName,
        lastName,
        phone,
        city,
        state,
        role: accountType,
        parentEmail: parentEmail.trim() || undefined,
        password: password.trim() || undefined,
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
                <h3 className="text-sm font-bold text-slate-900">Step 1: Security Check & Email Verification</h3>
                <p className="text-xs text-slate-500">First enter the security code below, then click Send Email OTP to verify via Brevo.</p>
              </div>

              {/* SECURITY VERIFICATION (CAPTCHA) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wide">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    Security Verification (CAPTCHA) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCaptchaCode(generateCaptcha())
                      setCaptchaInput('')
                    }}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh Code
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div className="h-12 rounded-xl bg-[#0f2444] flex items-center justify-center tracking-[0.45em] font-mono text-lg font-black text-sky-300 shadow-inner select-none relative overflow-hidden border border-sky-900">
                    <span className="relative z-10 drop-shadow">{captchaCode.split('').join(' ')}</span>
                    <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:6px_6px]" />
                    <div className="absolute w-full h-[1.5px] bg-sky-400/30 top-1/2 -rotate-3" />
                  </div>
                  <input
                    type="text"
                    maxLength={5}
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                    placeholder="ENTER 5-CHARACTER CODE"
                    className="h-12 w-full text-center uppercase tracking-widest font-mono text-xs font-bold rounded-xl border border-slate-300 p-2.5 focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                </div>
              </div>

              {/* OFFICIAL EMAIL ADDRESS */}
              <div className="rounded-2xl border border-blue-100 bg-blue-50/30 p-4 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wide">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Official Email Address (Verification Required) *
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="flex-1 rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || resendTimer > 0}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {resendTimer > 0 ? `Resend (${resendTimer}s)` : otpSent ? 'Resend OTP' : 'Send Email OTP'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">First enter the security code (CAPTCHA) above, then click Send Email OTP to receive a 6-digit verification code.</p>
              </div>

              {otpSent && (
                <div className="space-y-3 pt-2 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200">
                  <label className="block text-xs font-bold text-emerald-900 mb-1">
                    Enter 6-Digit Email Verification Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full text-center tracking-widest font-mono text-xl font-bold rounded-xl border border-emerald-300 p-2.5 focus:ring-2 focus:ring-emerald-600 bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-500/20 transition"
                  >
                    {loading ? 'Verifying Code...' : 'Verify OTP & Continue to Step 2 →'}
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

              {/* CREATE PASSWORD (OPTIONAL / MIN 6 CHARACTERS) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1 text-xs font-bold text-slate-700">
                    <svg className="w-3.5 h-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Create Password (Optional - Min 6 Characters)
                  </label>
                  <span className="text-[10px] text-slate-400">Can also log in via Email OTP anytime</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters (optional)"
                    className="w-full rounded-xl border border-slate-300 p-2.5 pr-10 text-xs focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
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
