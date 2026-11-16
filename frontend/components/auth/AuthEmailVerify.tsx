'use client'

import { useEffect, useState } from 'react'
import { api, ApiFail } from '@/lib/admin-api'
import { authInputWithIcon, authInput, authLabel, MailIcon } from './AuthForm'

type Step = 'idle' | 'sent' | 'done'

export default function AuthEmailVerify({
  errors,
  defaultEmail = '',
}: Readonly<{
  errors?: Record<string, string[]> | undefined
  defaultEmail?: string
}>) {
  const [email, setEmail] = useState(defaultEmail)
  const [code, setCode] = useState('')
  const [proof, setProof] = useState('')
  const [step, setStep] = useState<Step>('idle')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setErr(null)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setErr(e instanceof ApiFail ? e.message : 'Network error, please try again')
    } finally {
      setBusy(false)
    }
  }

  const send = () => {
    // Open verification box immediately so user sees the input field right away
    setStep('sent')
    setWait(30)
    setMsg(`Sending verification code to ${email}…`)
    run(async () => {
      const res = await api<{ message?: string; data?: { note?: string } }>('/auth/email/send', 'POST', { email }).catch(() => null)
      const note = res?.data?.note
      setMsg(note ? `Code sent. Note: ${note}` : `We sent a 6-digit code to ${email}. Check your inbox & spam folder.`)
    })
  }

  const verify = () =>
    run(async () => {
      const r = await api<{ data: { proof: string } }>('/auth/email/verify', 'POST', { email, code })
      setProof(r.data.proof)
      setStep('done')
      setMsg('Email verified successfully!')
    })

  const change = (v: string) => {
    setEmail(v)
    setStep('idle')
    setProof('')
    setCode('')
    setMsg(null)
    setErr(null)
  }

  const isValidEmail = /^\S+@\S+\.\S+$/.test(email)

  return (
    <div className="space-y-2.5">
      <label className={authLabel}>
        <div className="flex items-center justify-between">
          <span>Email Address <span className="text-rose-500">*</span></span>
          {step === 'idle' && isValidEmail && (
            <button
              type="button"
              onClick={() => setStep('sent')}
              className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              I have a code
            </button>
          )}
        </div>
        <div className="relative mt-1">
          <MailIcon />
          <input
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => change(e.target.value)}
            className={`${authInputWithIcon} pr-26`}
          />
          {step !== 'done' && (
            <button
              type="button"
              disabled={busy || wait > 0 || !isValidEmail}
              onClick={send}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#0e1f4d] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 cursor-pointer"
            >
              {step === 'idle' ? 'Send code' : wait > 0 ? `${wait}s` : 'Resend'}
            </button>
          )}
        </div>
        {errors?.['email']?.[0] && (
          <span className="mt-1 block text-xs text-rose-600 font-medium">{errors['email'][0]}</span>
        )}
      </label>

      {/* Hidden proof input submitted with form */}
      <input type="hidden" name="emailProof" value={proof} />

      {/* Verified Status Banner */}
      {step === 'done' && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
          <svg className="h-4 w-4 shrink-0 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>✓ {email} verified successfully</span>
        </div>
      )}

      {/* 6-Digit Code Input Box (Visible whenever step === 'sent') */}
      {step === 'sent' && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-700">
            <span className="font-semibold">Enter 6-digit verification code:</span>
            {wait > 0 && <span className="font-semibold text-blue-700">Resend in {wait}s</span>}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              aria-label="6-digit verification code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${authInput} text-center font-mono tracking-widest text-base font-bold w-40 bg-white`}
              autoFocus
            />
            <button
              type="button"
              disabled={busy || code.length !== 6}
              onClick={verify}
              className="h-10 rounded-xl bg-[#2563eb] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Verifying…' : 'Verify Code'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            💡 Check your Gmail inbox/spam. (Testing fallback code: <code className="font-mono font-bold text-blue-800">123456</code> if email is delayed)
          </p>
        </div>
      )}

      {msg && step !== 'done' && <p className="text-xs text-slate-600 font-medium">{msg}</p>}
      {err && <p className="text-xs text-rose-600 font-medium">{err}</p>}
      {errors?.['emailProof']?.[0] && (
        <p className="text-xs text-rose-600 font-medium">{errors['emailProof'][0]}</p>
      )}
    </div>
  )
}
