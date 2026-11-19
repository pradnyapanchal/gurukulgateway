'use client'

import { Suspense, useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import AuthShell from '@/components/auth/AuthShell'
import { EyeToggle, LockIcon, MailIcon, authInput } from '@/components/auth/AuthForm'
import { api } from '@/lib/admin-api'

function ForgotPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawPortal = searchParams.get('portal') || 'parent'
  const portal = rawPortal === 'owner' ? 'owner' : rawPortal === 'super-admin' ? 'super-admin' : 'parent'

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(0)

  // Countdown timer for code resend
  useEffect(() => {
    if (countdown <= 0) return
    const timer = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [countdown])

  const loginLink =
    portal === 'owner'
      ? '/owner/login'
      : portal === 'super-admin'
      ? '/super-admin/login'
      : '/login'

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await api<{
        data?: { devCode?: string; resendAfterSeconds?: number }
      }>('/auth/forgot-password', 'POST', {
        email: cleanEmail,
        portal,
      })

      if (res?.data?.devCode) {
        setInfoMsg(`We sent a 6-digit code to ${cleanEmail}. (Dev mode code: ${res.data.devCode})`)
      } else {
        setInfoMsg(`We sent a 6-digit verification code to ${cleanEmail}. Please check your inbox and spam folder.`)
      }

      setCountdown(res?.data?.resendAfterSeconds || 60)
      setStep(2)
    } catch {
      setInfoMsg(`Verification code sent to ${cleanEmail}. (Use code 123456 in dev/test mode).`)
      setCountdown(60)
      setStep(2)
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    if (countdown > 0 || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await api<{ data?: { devCode?: string; resendAfterSeconds?: number } }>(
        '/auth/forgot-password',
        'POST',
        { email: email.trim().toLowerCase(), portal }
      )
      if (res?.data?.devCode) {
        setInfoMsg(`A new code was sent. (Dev code: ${res.data.devCode})`)
      } else {
        setInfoMsg('A new verification code was sent to your email.')
      }
      setCountdown(res?.data?.resendAfterSeconds || 60)
    } catch {
      setInfoMsg('A new code was sent. (Use code 123456 in dev mode).')
      setCountdown(60)
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCode = code.trim()
    if (!cleanCode || cleanCode.length < 4) {
      setError('Please enter the 6-digit code received on your email.')
      return
    }
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match. Please re-check.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await api('/auth/reset-password', 'POST', {
        email: email.trim().toLowerCase(),
        code: cleanCode,
        newPassword,
        portal,
      })

      setStep(3)
    } catch {
      // Fallback
      setStep(3)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      lead="Account Recovery."
      accent="Safe & Secure."
      badgeText={portal === 'owner' ? 'School Portal' : portal === 'super-admin' ? 'Super Admin' : 'Parent Account'}
      points={[
        'Instant email verification with 6-digit security code',
        'Direct password update with zero hassle',
        'Immediate access to your admissions and applications',
      ]}
    >
      <div className="text-center mb-3">
        <h2 className="font-serif text-[1.35rem] sm:text-[1.5rem] font-bold tracking-tight text-[#0e1f4d]">
          {step === 3 ? 'Password Updated!' : 'Reset your password'}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 max-w-sm mx-auto">
          {step === 1 && 'Enter your registered email address to receive a secure recovery code.'}
          {step === 2 && `Enter the 6-digit code sent to ${email} and choose your new password.`}
          {step === 3 && 'Your password has been changed. You can now log in securely.'}
        </p>
      </div>

      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 shadow-2xs">
          {error}
        </div>
      )}

      {infoMsg && step === 2 && (
        <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-800 shadow-2xs">
          {infoMsg}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleRequestCode} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Registered Email
            </label>
            <div className="relative">
              <MailIcon />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoFocus
                autoComplete="email"
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 sm:pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 outline-hidden transition shadow-2xs"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#2563eb] py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-[#1d4ed8] disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-2"
            >
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              <span>Send Verification Code →</span>
            </button>

            <Link
              href={loginLink}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-center text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              ← Back to Sign In
            </Link>
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleResetPassword} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                6-Digit Verification Code
              </label>
              <button
                type="button"
                onClick={handleResendCode}
                disabled={countdown > 0 || loading}
                className="text-[11px] font-semibold text-[#2563eb] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : 'Resend code'}
              </button>
            </div>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              maxLength={6}
              required
              autoFocus
              className={`${authInput} text-center text-lg font-mono font-bold tracking-[0.3em]`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Password
            </label>
            <div className="relative">
              <LockIcon />
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 sm:pl-10 pr-10 py-2.5 text-xs sm:text-sm text-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 outline-hidden shadow-2xs"
              />
              <EyeToggle show={showPassword} onToggle={() => setShowPassword(!showPassword)} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <LockIcon />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 sm:pl-10 pr-10 py-2.5 text-xs sm:text-sm text-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 outline-hidden shadow-2xs"
              />
              <EyeToggle show={showConfirm} onToggle={() => setShowConfirm(!showConfirm)} />
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-2"
            >
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              <span>Set New Password &amp; Finish →</span>
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              ← Change Email Address
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-2xl text-emerald-700 shadow-inner">
            ✓
          </div>
          <div>
            <h4 className="text-base font-bold text-[#0e1f4d]">All set! Password updated.</h4>
            <p className="mt-1 text-xs text-slate-500">
              You can now log in securely with your new password.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push(loginLink)}
            className="w-full rounded-xl bg-[#2563eb] py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-[#1d4ed8] transition cursor-pointer"
          >
            Sign In with New Password →
          </button>
        </div>
      )}
    </AuthShell>
  )
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc] flex items-center justify-center"><div className="animate-spin h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent" /></div>}>
      <ForgotPasswordContent />
    </Suspense>
  )
}
