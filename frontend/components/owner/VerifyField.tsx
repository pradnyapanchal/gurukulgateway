'use client'
import { useEffect, useRef, useState } from 'react'
import { api, ApiFail } from '@/lib/admin-api'
import { fieldInput, fieldLabel, smallBtn } from './styles'

type Status = 'idle' | 'sending' | 'sent' | 'verifying' | 'verified'
interface SendReply { message: string; data: { resendAfterSeconds: number; delivery: 'sent' | 'console' } }
interface VerifyReply { data: { proof: string } }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const messageOf = (e: unknown) => (e instanceof ApiFail ? (e.details?.['email']?.[0] ?? e.message) : 'Network error. Please try again.')

/** Email field that proves ownership: checks the address, sends a 6-digit code, verifies it, and hands the signed proof to the form.
 *  Editing the address after verifying cancels the proof. */
export default function VerifyField({ label, value, onValue, onProof, resetKey, error }: Readonly<{ label: string; value: string; onValue: (v: string) => void; onProof: (proof: string) => void; resetKey: number; error?: string | undefined }>) {
  const clean = value.trim().toLowerCase()
  const valid = EMAIL.test(clean)
  const [status, setStatus] = useState<Status>('idle')
  const [code, setCode] = useState('')
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [wait, setWait] = useState(0)
  const current = useRef<Status>('idle') // lets the slow live check see the latest status
  useEffect(() => { current.current = status }, [status])

  const reset = () => { setStatus('idle'); setCode(''); setNote(null); setWait(0); onProof('') }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reset() }, [resetKey])
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t) }, [wait])

  /** Live check when the person leaves the box: format, not already registered, domain can receive mail. */
  async function check() {
    if (status !== 'idle' || value.trim() === '') return
    if (!valid) return setNote({ ok: false, text: 'Enter a valid email address, like name@school.com' })
    try {
      await api('/owner-signup/check-email', 'POST', { email: clean })
      if (current.current === 'idle') setNote({ ok: true, text: 'This email can be used. Press "Send code" to verify it.' })
    } catch (e) { if (current.current === 'idle') setNote({ ok: false, text: messageOf(e) }) }
  }

  async function send() {
    if (!valid) return setNote({ ok: false, text: 'Enter a valid email address first' })
    setStatus('sending'); setNote(null)
    try {
      const r = await api<SendReply>('/owner-signup/email/send', 'POST', { email: clean })
      setStatus('sent'); setCode(''); setWait(r.data.resendAfterSeconds)
      setNote({ ok: true, text: r.data.delivery === 'console' ? `${r.message}. Development mode: the code is printed in the backend terminal.` : `${r.message}. Check your inbox (and spam folder).` })
    } catch (e) { setStatus('idle'); setNote({ ok: false, text: messageOf(e) }) }
  }

  async function verify() {
    if (!/^\d{6}$/.test(code)) return setNote({ ok: false, text: 'Enter the 6-digit code' })
    setStatus('verifying'); setNote(null)
    try {
      const r = await api<VerifyReply>('/owner-signup/email/verify', 'POST', { email: clean, code })
      onProof(r.data.proof); setStatus('verified'); setNote({ ok: true, text: 'Email verified' })
    } catch (e) { setStatus('sent'); setNote({ ok: false, text: messageOf(e) }) }
  }

  const locked = status === 'verified' || status === 'verifying'
  return (
    <div>
      <label className={fieldLabel} htmlFor="vf-email">{label} <span className="text-rose-600" aria-hidden="true">*</span></label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input id="vf-email" value={value} onChange={(e) => { onValue(e.target.value); if (status !== 'idle') reset(); else setNote(null) }} onBlur={() => { void check() }}
            type="email" inputMode="email" autoComplete="email" maxLength={254} readOnly={locked} placeholder="you@school.com"
            className={`${fieldInput} ${status === 'verified' ? 'border-emerald-400 bg-emerald-50/50 pr-10' : ''}`} aria-invalid={Boolean(error) || (note ? !note.ok : false)} />
          {status === 'verified' && <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-emerald-600" aria-hidden="true">✓</span>}
        </div>
        {status === 'verified'
          ? <button type="button" className={smallBtn} onClick={() => reset()}>Change</button>
          : <button type="button" className={smallBtn} disabled={status === 'sending' || (status === 'sent' && wait > 0)} onClick={() => { void send() }}>{status === 'sending' ? 'Sending…' : status === 'sent' ? (wait > 0 ? `Resend in ${wait}s` : 'Resend code') : 'Send code'}</button>}
      </div>

      {(status === 'sent' || status === 'verifying') && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 sm:flex-row sm:items-center">
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" aria-label={`${label} verification code`} className={`${fieldInput} sm:max-w-44 text-center tracking-[0.4em]`} />
          <button type="button" className={smallBtn} disabled={status === 'verifying' || code.length !== 6} onClick={() => { void verify() }}>{status === 'verifying' ? 'Checking…' : 'Verify email'}</button>
        </div>
      )}
      {note && <p className={`mt-1.5 text-xs ${note.ok ? 'text-emerald-700' : 'text-rose-700'}`} role={note.ok ? 'status' : 'alert'}>{note.text}</p>}
      {error && !note && <p className="mt-1.5 text-xs text-rose-700" role="alert">{error}</p>}
    </div>
  )
}
