'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState, type SyntheticEvent } from 'react'
import { btnPrimary, input } from '@/components/admin/ui'
import { Spinner } from '@/components/ui/Loading'
import { api } from '@/lib/admin-api'

type Captcha = { id: string; image: string }

function Form() {
  const router = useRouter()
  const params = useSearchParams()
  const [captchaOn, setCaptchaOn] = useState(true)
  const [cap, setCap] = useState<Captcha | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<{ challenge: string; hint: string } | null>(null)
  const notice = params.get('idle') ? 'You were signed out because of inactivity.' : params.get('expired') ? 'Your session ended. Please sign in again.' : null

  const loadCaptcha = useCallback(() => {
    api<{ data: Captcha }>('/super-admin/captcha').then((r) => setCap(r.data)).catch(() => setError('Could not load the image code. Refresh the page.'))
  }, [])

  useEffect(() => {
    api<{ data: { captchaRequired: boolean } }>('/super-admin/config')
      .then((r) => { setCaptchaOn(r.data.captchaRequired); if (r.data.captchaRequired) loadCaptcha() })
      .catch(() => loadCaptcha())
  }, [loadCaptcha])

  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    try {
      if (step) {
        await api('/super-admin/login/verify', 'POST', { challenge: step.challenge, code: f.get('code') })
        router.replace('/super-admin')
        return
      }
      const r = await api<{ data: { needsCode?: boolean; challenge?: string; emailHint?: string } }>('/super-admin/login', 'POST', {
        email: f.get('email'), password: f.get('password'), captchaId: cap?.id, captchaAnswer: f.get('captcha'),
      })
      if (r.data.needsCode && r.data.challenge) setStep({ challenge: r.data.challenge, hint: r.data.emailHint ?? '' })
      else router.replace('/super-admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed')
      if (!step && captchaOn) loadCaptcha()
    } finally { setBusy(false) }
  }

  async function resend() {
    if (!step) return
    setError(null)
    try { await api('/super-admin/login/resend', 'POST', { challenge: step.challenge }); setError('A new code was sent.') } catch (err) { setError(err instanceof Error ? err.message : 'Could not resend') }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) w-full max-w-sm space-y-4 p-8" autoComplete="off">
        <div className="mb-2">
          <span className="bg-linear-to-br from-[#2f6bff] to-[#1f4fd8] shadow-[0_8px_20px_rgba(37,99,235,0.3)] grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold text-white">G</span>
          <h1 className="mt-4 text-2xl font-bold text-(--ad-ink)">Super admin sign in</h1>
          <p className="text-sm text-(--ad-muted)">{step ? `Enter the 6-digit code we e-mailed to ${step.hint}` : 'GurukulGateway management console'}</p>
        </div>
        {notice && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="status">{notice}</p>}
        {step ? (
          <>
            <input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoFocus autoComplete="one-time-code" placeholder="123456" className={`${input} text-center text-lg tracking-[0.4em]`} />
            <button type="button" onClick={resend} className="text-sm font-semibold text-(--ad-primary)">Send a new code</button>
          </>
        ) : (
          <>
            <input name="email" type="email" required autoComplete="username" placeholder="Email" className={input} />
            <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className={input} />
            {captchaOn && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {cap ? <img src={cap.image} alt="Image code" width={220} height={76} className="h-[76px] w-[220px] rounded-lg border border-(--ad-line)" /> : <div className="h-[76px] w-[220px] animate-pulse rounded-lg bg-slate-100" />}
                  <button type="button" onClick={loadCaptcha} aria-label="New image code" className="grid h-10 w-10 place-items-center rounded-lg border border-(--ad-line) text-lg text-(--ad-muted)">↻</button>
                </div>
                <input name="captcha" required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={8} placeholder="Type the letters you see" className={`${input} uppercase tracking-widest`} />
              </div>
            )}
          </>
        )}
        {error && <p className="text-sm text-rose-700" role="alert">{error}</p>}
        <button className={`${btnPrimary} inline-flex w-full items-center justify-center gap-2.5 py-3 text-sm`} disabled={busy} aria-busy={busy}>{busy && <Spinner />}{busy ? (step ? 'Verifying…' : 'Signing in…') : step ? 'Verify and sign in' : 'Sign in'}</button>
      </form>
    </div>
  )
}

export default function SuperAdminLogin() {
  return <Suspense><Form /></Suspense>
}
