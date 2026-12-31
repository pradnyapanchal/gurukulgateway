'use client'

import { useState } from 'react'
import { api } from '@/lib/admin-api'

interface AccountSecurityCardProps {
  email?: string
  onEmailUpdated?: (nextEmail: string) => void
}

/** Reusable Password Change + OTP-verified Email Change card for Parent & Owner profiles. */
export default function AccountSecurityCard({ email = '', onEmailUpdated }: AccountSecurityCardProps) {
  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwBusy, setPwBusy] = useState(false)

  const [newEmail, setNewEmail] = useState('')
  const [emailPw, setEmailPw] = useState('')
  const [emailOtp, setEmailOtp] = useState('')
  const [emailStep, setEmailStep] = useState<'form' | 'otp'>('form')
  const [emailBusy, setEmailBusy] = useState(false)

  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    if (newPw !== confirmPw) {
      setMsg({ ok: false, text: 'New password and confirmation do not match.' })
      return
    }
    setPwBusy(true)
    try {
      await api('/auth/change-password', 'POST', { currentPassword: curPw, newPassword: newPw })
      setCurPw('')
      setNewPw('')
      setConfirmPw('')
      setMsg({ ok: true, text: 'Password updated successfully.' })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Unable to update password.' })
    } finally {
      setPwBusy(false)
    }
  }

  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setEmailBusy(true)
    try {
      await api('/auth/change-email/request', 'POST', {
        newEmail: newEmail.trim(),
        currentPassword: emailPw,
      })
      setEmailStep('otp')
      setMsg({ ok: true, text: `6-digit verification OTP sent to ${newEmail.trim()}.` })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not send OTP to new email.' })
    } finally {
      setEmailBusy(false)
    }
  }

  const handleConfirmEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setEmailBusy(true)
    try {
      const res = await api<{ data?: { email?: string } }>('/auth/change-email/confirm', 'POST', {
        newEmail: newEmail.trim(),
        otp: emailOtp.trim(),
      })
      const updated = (res?.data?.email || newEmail.trim()).toLowerCase()
      onEmailUpdated?.(updated)
      setNewEmail('')
      setEmailPw('')
      setEmailOtp('')
      setEmailStep('form')
      setMsg({ ok: true, text: `Login email updated & verified to ${updated}.` })
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Invalid or expired OTP.' })
    } finally {
      setEmailBusy(false)
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
      <div className="border-b border-slate-100 pb-2">
        <h2 className="text-sm font-bold text-slate-900">Account Security &amp; Credentials</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Update your password or change your login email address with 6-digit email OTP verification.
        </p>
      </div>

      {msg && (
        <div
          className={`rounded-2xl border p-3.5 text-xs font-bold ${
            msg.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {msg.text}
        </div>
      )}

      <form onSubmit={handlePasswordChange} className="space-y-3">
        <h3 className="text-xs font-bold text-slate-800">Change Password</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            value={curPw}
            onChange={(e) => setCurPw(e.target.value)}
            placeholder="Current Password"
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
          />
          <input
            type="password"
            required
            minLength={12}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New Password (min 12 chars)"
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
          />
          <input
            type="password"
            required
            minLength={12}
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="Confirm Password"
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={pwBusy}
          className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
        >
          {pwBusy ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-800">
          Change Login Email {email ? `(Current: ${email})` : ''}
        </h3>
        {emailStep === 'form' ? (
          <form onSubmit={handleRequestEmailOtp} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="New Email Address"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
              <input
                type="password"
                required
                value={emailPw}
                onChange={(e) => setEmailPw(e.target.value)}
                placeholder="Verify Current Password"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={emailBusy}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {emailBusy ? 'Sending OTP...' : 'Send Verification OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmEmailOtp} className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              required
              maxLength={10}
              value={emailOtp}
              onChange={(e) => setEmailOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-40 rounded-xl border border-slate-300 p-2.5 text-xs"
            />
            <button
              type="submit"
              disabled={emailBusy}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {emailBusy ? 'Verifying...' : 'Confirm New Email'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEmailStep('form')
                setEmailOtp('')
              }}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
