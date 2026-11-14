'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import { authInput, authInputWithIcon, MailIcon, LockIcon } from '@/components/auth/AuthForm'
import { Spinner } from '@/components/ui/Loading'
import { api } from '@/lib/admin-api'

type Captcha = { id: string; image: string }

function Form() {
  const router = useRouter()
  const params = useSearchParams()
  const [captchaOn, setCaptchaOn] = useState(true)
  const [cap, setCap] = useState<Captcha | null>(null)
  const [capLoading, setCapLoading] = useState(true)
  const [capError, setCapError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<{ challenge: string; hint: string } | null>(null)

  const retryTimerRef = useRef<NodeJS.Timeout | null>(null)
  const retryCountRef = useRef(0)

  const notice = params.get('idle')
    ? 'You were signed out because of inactivity.'
    : params.get('expired')
    ? 'Your session ended. Please sign in again.'
    : null

  const loadCaptcha = useCallback((manual = false) => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }

    if (manual) {
      retryCountRef.current = 0
    }

    setCapLoading(true)
    setCapError(null)

    const url = `/super-admin/captcha?_t=${Date.now()}`

    api<{ data: Captcha }>(url)
      .then((r) => {
        if (r.data && r.data.image) {
          setCap(r.data)
          setCapError(null)
          retryCountRef.current = 0
        } else {
          throw new Error('Empty captcha received')
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Server waking up'
        console.warn('Captcha fetch failed:', msg)
        setCapError('Could not load code')

        if (retryCountRef.current < 4) {
          retryCountRef.current += 1
          const delay = retryCountRef.current * 2000
          retryTimerRef.current = setTimeout(() => {
            loadCaptcha(false)
          }, delay)
        }
      })
      .finally(() => {
        setCapLoading(false)
      })
  }, [])

  useEffect(() => {
    loadCaptcha(false)

    api<{ data: { captchaRequired: boolean } }>('/super-admin/config')
      .then((r) => {
        setCaptchaOn(r.data?.captchaRequired ?? true)
      })
      .catch(() => null)

    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current)
      }
    }
  }, [loadCaptcha])

  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError(null)

    try {
      if (step) {
        await api('/super-admin/login/verify', 'POST', {
          challenge: step.challenge,
          code: f.get('code'),
        })
        router.replace('/super-admin')
        return
      }

      const r = await api<{ data: { needsCode?: boolean; challenge?: string; emailHint?: string } }>(
        '/super-admin/login',
        'POST',
        {
          email: f.get('email'),
          password: f.get('password'),
          captchaId: cap?.id,
          captchaAnswer: f.get('captcha'),
        }
      )

      if (r.data?.needsCode && r.data?.challenge) {
        setStep({ challenge: r.data.challenge, hint: r.data.emailHint ?? '' })
      } else {
        router.replace('/super-admin')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign in failed')
      if (!step && captchaOn) {
        loadCaptcha(true)
      }
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    if (!step) return
    setError(null)
    try {
      await api('/super-admin/login/resend', 'POST', { challenge: step.challenge })
      setError('A new code was sent.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not resend')
    }
  }

  return (
    <AuthShell
      lead="Enterprise Core."
      accent="Control & Security."
      badgeText="Platform Security Core"
      points={[
        'Dual-factor authentication & challenge verification',
        'Full audit trail logging & IP security guard',
        'Real-time management for schools, admissions & leads',
      ]}
    >
      <form onSubmit={submit} className="space-y-4" autoComplete="off">
        <div>
          <h2 className="font-serif text-[1.75rem] sm:text-[1.85rem] font-bold tracking-tight text-[#0e1f4d]">
            Super admin sign in
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {step ? `Enter the 6-digit code e-mailed to ${step.hint}` : 'GurukulGateway central management console.'}
          </p>
        </div>

        {notice && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800" role="status">
            {notice}
          </p>
        )}

        {step ? (
          <div className="space-y-3">
            <input
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              autoComplete="one-time-code"
              placeholder="123456"
              className={`${authInput} text-center text-xl font-mono tracking-[0.4em]`}
            />
            <div className="text-right">
              <button
                type="button"
                onClick={resend}
                className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
              >
                Send a new code
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-[0.82rem] font-medium text-slate-700 mb-1">Admin Email</label>
              <div className="relative">
                <MailIcon />
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="admin@gurukulgateway.com"
                  className={authInputWithIcon}
                />
              </div>
            </div>

            <div>
              <label className="block text-[0.82rem] font-medium text-slate-700 mb-1">Master Password</label>
              <div className="relative">
                <LockIcon />
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter administrator password"
                  className={authInputWithIcon}
                />
              </div>
            </div>

            {captchaOn && (
              <div className="space-y-2 pt-1">
                <label className="block text-[0.82rem] font-medium text-slate-700">Security verification</label>
                <div className="flex items-center gap-2">
                  <div className="relative flex h-[68px] w-full max-w-[210px] items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-50">
                    {cap ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={cap.image} alt="Security verification code" width={210} height={68} className="h-full w-full object-cover" />
                    ) : capLoading ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
                        <span className="text-[0.68rem] font-medium text-slate-500">Loading code...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
                        <span className="text-[0.68rem] text-rose-600 font-medium">{capError ?? 'Server waking up...'}</span>
                        <button
                          type="button"
                          onClick={() => loadCaptcha(true)}
                          className="text-[0.72rem] font-bold text-[#2563eb] hover:underline cursor-pointer"
                        >
                          ↻ Tap to reload
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => loadCaptcha(true)}
                    disabled={capLoading}
                    aria-label="Generate new security code"
                    title="Reload security code"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-300 bg-white text-base font-bold text-slate-600 shadow-2xs transition hover:border-[#2563eb] hover:text-[#2563eb] active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <span className={capLoading ? 'animate-spin inline-block' : ''}>↻</span>
                  </button>
                </div>

                <input
                  name="captcha"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={8}
                  placeholder="TYPE LETTERS SHOWN ABOVE"
                  className={`${authInput} uppercase tracking-widest font-mono text-center text-sm`}
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 border border-rose-200" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] text-sm sm:text-base font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-[#1d4ed8] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          disabled={busy || (captchaOn && !cap && capLoading)}
          aria-busy={busy}
        >
          {busy && <Spinner />}
          <span>{busy ? (step ? 'Verifying...' : 'Signing in...') : step ? 'Verify & sign in →' : 'Sign in →'}</span>
        </button>
      </form>
    </AuthShell>
  )
}

export default function SuperAdminLogin() {
  return (
    <Suspense>
      <Form />
    </Suspense>
  )
}
