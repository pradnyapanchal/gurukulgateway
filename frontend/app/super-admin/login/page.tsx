'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import { authInput, authInputWithIcon, MailIcon, LockIcon } from '@/components/auth/AuthForm'
import ForgotPasswordModal from '@/components/auth/ForgotPasswordModal'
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
  const [showForgot, setShowForgot] = useState(false)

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
          let img = r.data.image
          // Ensure SVG fills container edge-to-edge with no character clipping
          if (img && img.startsWith('data:image/svg+xml;base64,')) {
            try {
              let raw = atob(img.replace('data:image/svg+xml;base64,', ''))
              if (!raw.includes('preserveAspectRatio')) {
                raw = raw.replace('<svg ', '<svg preserveAspectRatio="none" ')
              }
              img = 'data:image/svg+xml;base64,' + btoa(raw)
            } catch {
              // fallback
            }
          }
          setCap({ id: r.data.id, image: img })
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
      <form onSubmit={submit} className="space-y-2.5 sm:space-y-3" autoComplete="off">
        <div>
          <h2 className="font-serif text-[1.4rem] sm:text-[1.55rem] font-bold tracking-tight text-[#0e1f4d]">
            Super admin sign in
          </h2>
          <p className="mt-0.5 text-[0.72rem] sm:text-xs text-slate-500">
            {step ? `Enter the 6-digit code e-mailed to ${step.hint}` : 'GurukulGateway central management console.'}
          </p>
        </div>

        {notice && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-2 sm:p-2.5 text-xs font-medium text-amber-800" role="status">
            {notice}
          </p>
        )}

        {step ? (
          <div className="space-y-2.5">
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
          <div className="space-y-2 sm:space-y-2.5">
            <div>
              <label className="block text-[0.76rem] font-medium text-slate-700 mb-0.5">Admin Email</label>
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
              <div className="flex items-center justify-between mb-0.5">
                <label className="block text-[0.76rem] font-medium text-slate-700">Master Password</label>
                <button
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-[0.72rem] font-semibold text-[#2563eb] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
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
              <div className="pt-0.5">
                {/* Header with Label and Refresh action inline - no gap */}
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[0.76rem] font-medium text-slate-700">
                    Security verification <span className="text-rose-600" aria-hidden="true">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => loadCaptcha(true)}
                    disabled={capLoading}
                    aria-label="Generate new security code"
                    title="Reload security code"
                    className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-[#2563eb] hover:text-[#1d4ed8] hover:underline cursor-pointer disabled:opacity-50 transition"
                  >
                    <span className={capLoading ? 'animate-spin inline-block' : ''}>↻</span>
                    <span>Refresh code</span>
                  </button>
                </div>

                {/* 100% Full-Width Edge-to-Edge CAPTCHA Image Container (NO character cutting off) */}
                <div className="relative h-11 sm:h-12 w-full overflow-hidden rounded-lg sm:rounded-xl border border-slate-300/90 bg-white shadow-2xs block p-0 m-0">
                  {cap ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={cap.image}
                      alt="Security verification code"
                      draggable={false}
                      style={{ width: '100%', height: '100%', minWidth: '100%', maxWidth: '100%', objectFit: 'fill', display: 'block' }}
                      className="h-full w-full object-fill block m-0 p-0 border-0"
                    />
                  ) : capLoading ? (
                    <div className="flex h-full w-full items-center justify-center gap-2 text-center bg-slate-50">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
                      <span className="text-[0.7rem] font-medium text-slate-500">Generating code...</span>
                    </div>
                  ) : (
                    <div className="flex h-full w-full items-center justify-between px-3 text-center bg-rose-50/50">
                      <span className="text-[0.7rem] text-rose-600 font-medium">{capError ?? 'Server waking up...'}</span>
                      <button
                        type="button"
                        onClick={() => loadCaptcha(true)}
                        className="text-[0.7rem] font-bold text-[#2563eb] hover:underline cursor-pointer"
                      >
                        ↻ Reload
                      </button>
                    </div>
                  )}
                </div>

                {/* Captcha Input field right underneath - no excessive margin */}
                <input
                  name="captcha"
                  required
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-lpignore="true"
                  maxLength={8}
                  placeholder="TYPE LETTERS SHOWN ABOVE"
                  className={`${authInput} mt-1.5 uppercase tracking-widest font-mono text-center text-xs sm:text-sm font-bold`}
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-rose-50 p-2 text-xs font-semibold text-rose-700 border border-rose-200" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex h-9.5 sm:h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] text-xs sm:text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-[#1d4ed8] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          disabled={busy || (captchaOn && !cap && capLoading)}
          aria-busy={busy}
        >
          {busy && <Spinner />}
          <span>{busy ? (step ? 'Verifying...' : 'Signing in...') : step ? 'Verify & sign in →' : 'Sign in →'}</span>
        </button>
      </form>

      <ForgotPasswordModal
        isOpen={showForgot}
        onClose={() => setShowForgot(false)}
        portal="super-admin"
      />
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
