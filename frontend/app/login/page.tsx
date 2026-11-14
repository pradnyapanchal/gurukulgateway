'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api, type AppUser } from '@/lib/admin-api'
import { parentApi } from '@/lib/parent-api'

type TabType = 'parent_student' | 'school_owner'
type ParentLoginMode = 'otp' | 'password'

export default function LoginPage() {
  const router = useRouter()
  const [tab, setTab] = useState<TabType>('parent_student')
  const [parentMode, setParentMode] = useState<ParentLoginMode>('otp')

  // Common Form States
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Start 30s countdown on OTP send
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
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleParentOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !otpCode) {
      setErrorMsg('Please enter email and 6-digit verification code.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      await parentApi.loginWithOtp(email.trim().toLowerCase(), otpCode.trim())
      router.push('/account')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid code or login failed')
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      setErrorMsg('Please enter email and password.')
      return
    }
    setLoading(true)
    setErrorMsg(null)
    try {
      const portal = tab === 'school_owner' ? 'owner' : undefined
      await api('/auth/login', 'POST', { email: email.trim().toLowerCase(), password, portal })
      const meRes = await api<{ data: AppUser }>('/auth/me')
      const role = meRes.data?.role
      if (role === 'school_owner') {
        router.push('/owner/dashboard')
      } else if (role === 'admin') {
        router.push('/super-admin')
      } else {
        router.push('/account')
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link href="/home" className="flex items-center justify-center gap-2 mb-2 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white font-black text-lg shadow-md group-hover:scale-105 transition">
            G
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900">GurukulGateway</span>
        </Link>
        <h2 className="text-center text-2xl font-black text-slate-900 tracking-tight">
          Welcome back
        </h2>
        <p className="mt-1 text-center text-xs text-slate-500">
          Sign in to your official GurukulGateway account
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-900/5 rounded-3xl border border-slate-200 sm:px-10">
          {/* Dual Tabs: Parent/Student vs School Owner */}
          <div className="flex rounded-2xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('parent_student')
                setErrorMsg(null)
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                tab === 'parent_student'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Parent or Student
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('school_owner')
                setErrorMsg(null)
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                tab === 'school_owner'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              School Owner or Team
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}

          {tab === 'parent_student' ? (
            <div className="space-y-4">
              {/* OTP vs Password Toggle */}
              <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-3">
                <span className="text-slate-400 font-medium">Authentication:</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => { setParentMode('otp'); setErrorMsg(null) }}
                    className={`font-bold transition ${parentMode === 'otp' ? 'text-blue-600 underline' : 'text-slate-500'}`}
                  >
                    Email OTP (No Password)
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => { setParentMode('password'); setErrorMsg(null) }}
                    className={`font-bold transition ${parentMode === 'password' ? 'text-blue-600 underline' : 'text-slate-500'}`}
                  >
                    Password
                  </button>
                </div>
              </div>

              {parentMode === 'otp' ? (
                <form onSubmit={handleParentOtpSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="parent@example.com"
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={loading || resendTimer > 0}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold transition shrink-0"
                      >
                        {resendTimer > 0 ? `${resendTimer}s` : otpSent ? 'Resend' : 'Send OTP'}
                      </button>
                    </div>
                  </div>

                  {otpSent && (
                    <div className="animate-in fade-in duration-200">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        6-Digit Verification Code *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-full text-center tracking-widest font-mono text-base rounded-xl border border-slate-300 py-2.5 focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        Code expires in 10 minutes. Delivered via Brevo email.
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !otpSent}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition"
                  >
                    {loading ? 'Verifying...' : 'Sign In with Email OTP →'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition"
                  >
                    {loading ? 'Signing in...' : 'Sign in with Password →'}
                  </button>
                </form>
              )}

              <div className="pt-3 text-center border-t border-slate-100">
                <p className="text-xs text-slate-600">
                  New to GurukulGateway?{' '}
                  <Link href="/register" className="font-bold text-blue-600 hover:underline">
                    Create parent/student account
                  </Link>
                </p>
              </div>
            </div>
          ) : (
            /* School Owner Sign In */
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official School Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@school.edu.in"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold shadow-md transition"
              >
                {loading ? 'Authenticating...' : 'Sign in to Owner Dashboard →'}
              </button>

              <div className="pt-3 text-center border-t border-slate-100 text-xs text-slate-600 space-y-1">
                <p>
                  Own or run a school?{' '}
                  <Link href="/school/register" className="font-bold text-blue-600 hover:underline">
                    Register your school
                  </Link>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
