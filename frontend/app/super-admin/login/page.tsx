'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { btnPrimary, input } from '@/components/admin/ui'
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

    // Add cache buster to guarantee fresh challenge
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

        // Auto retry up to 4 times with backoff (essential when Render backend is waking from sleep)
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

  // On mount: immediately start loading captcha in parallel with config check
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
    <div className="grid min-h-screen place-items-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-8 shadow-sm"
        autoComplete="off"
      >
        <div className="mb-2">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-linear-to-br from-[#2f6bff] to-[#1f4fd8] text-lg font-bold text-white shadow-[0_8px_20px_rgba(37,99,235,0.3)]">
            G
          </span>
          <h1 className="mt-4 text-2xl font-bold text-(--ad-ink)">Super admin sign in</h1>
          <p className="text-sm text-(--ad-muted)">
            {step ? `Enter the 6-digit code we e-mailed to ${step.hint}` : 'GurukulGateway management console'}
          </p>
        </div>

        {notice && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800" role="status">
            {notice}
          </p>
        )}

        {step ? (
          <>
            <input
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              autoComplete="one-time-code"
              placeholder="123456"
              className={`${input} text-center text-lg tracking-[0.4em]`}
            />
            <button
              type="button"
              onClick={resend}
              className="text-xs font-semibold text-(--ad-primary) hover:underline cursor-pointer"
            >
              Send a new code
            </button>
          </>
        ) : (
          <>
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              placeholder="Email"
              className={input}
            />
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Password"
              className={input}
            />

            {captchaOn && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {/* Captcha Box */}
                  <div className="relative flex h-[76px] w-[220px] items-center justify-center overflow-hidden rounded-xl border border-(--ad-line) bg-slate-50">
                    {cap ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={cap.image}
                        alt="Security image code"
                        width={220}
                        height={76}
                        className="h-full w-full object-cover"
                      />
                    ) : capLoading ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-(--ad-primary) border-t-transparent" />
                        <span className="text-[0.68rem] font-medium text-(--ad-muted)">Loading security code…</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
                        <span className="text-[0.68rem] text-rose-600 font-medium">{capError ?? "Server waking up…"}</span>
                        <button
                          type="button"
                          onClick={() => loadCaptcha(true)}
                          className="text-[0.72rem] font-bold text-(--ad-primary) hover:underline cursor-pointer"
                        >
                          ↻ Tap to reload
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Manual Reload Button */}
                  <button
                    type="button"
                    onClick={() => loadCaptcha(true)}
                    disabled={capLoading}
                    aria-label="Generate new security code"
                    title="Reload security code"
                    className="grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-(--ad-bg) text-lg font-bold text-(--ad-muted) transition hover:border-(--ad-primary) hover:text-(--ad-primary) active:scale-95 disabled:opacity-50 cursor-pointer"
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
                  placeholder="TYPE THE LETTERS YOU SEE"
                  className={`${input} uppercase tracking-widest font-mono text-center text-sm`}
                />
              </div>
            )}
          </>
        )}

        {error && (
          <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 border border-rose-200" role="alert">
            {error}
          </p>
        )}

        <button
          className={`${btnPrimary} inline-flex w-full items-center justify-center gap-2.5 py-3 text-sm font-semibold cursor-pointer`}
          disabled={busy || (captchaOn && !cap && capLoading)}
          aria-busy={busy}
        >
          {busy && <Spinner />}
          {busy ? (step ? 'Verifying…' : 'Signing in…') : step ? 'Verify and sign in' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

export default function SuperAdminLogin() {
  return (
    <Suspense>
      <Form />
    </Suspense>
  )
}
