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

  const send = () =>
    run(async () => {
      await api('/auth/email/send', 'POST', { email })
      setStep('sent')
      setWait(30)
      setMsg(`We sent a 6-digit code to ${email}.`)
    })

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
    <div className="space-y-2">
      <label className={authLabel}>
        <span>Email</span>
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
            className={`${authInputWithIcon} pr-24`}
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

      {/* Step statuses */}
      {step === 'done' && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 border border-emerald-200/80">
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>{email} is verified</span>
        </div>
      )}

      {step === 'sent' && (
        <div className="rounded-xl border border-blue-200/70 bg-blue-50/70 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Enter the 6-digit code sent to your inbox:</span>
            {wait > 0 && <span className="font-semibold text-blue-700">Resend in {wait}s</span>}
          </div>
          <div className="flex items-center gap-2">
            <input
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              aria-label="6-digit verification code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${authInput} text-center font-mono tracking-widest text-base w-36`}
            />
            <button
              type="button"
              disabled={busy || code.length !== 6}
              onClick={verify}
              className="h-10 rounded-xl bg-[#2563eb] px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Verify
            </button>
          </div>
        </div>
      )}

      {msg && step !== 'done' && <p className="text-xs text-slate-600">{msg}</p>}
      {err && <p className="text-xs text-rose-600 font-medium">{err}</p>}
      {errors?.['emailProof']?.[0] && (
        <p className="text-xs text-rose-600 font-medium">{errors['emailProof'][0]}</p>
      )}
    </div>
  )
}
