'use client'

import { useEffect, useRef, useState } from 'react'
import { api } from '@/lib/admin-api'

interface CaptchaPayload {
  data: {
    id: string
    image: string
    expiresInSeconds: number
  }
}

export default function AuthCaptcha({
  nonce = 0,
  onId,
  error,
}: Readonly<{
  nonce?: number
  onId: (id: string) => void
  error?: string | undefined
}>) {
  const [image, setImage] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState<string | null>(null)
  const [reload, setReload] = useState(0)

  // Automatically regenerate a fresh security code and clear input whenever an error occurs
  const prevErrorRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (error && error !== prevErrorRef.current) {
      setReload((n) => n + 1)
      if (typeof document !== 'undefined') {
        const inp = document.querySelector<HTMLInputElement>('input[name="captcha"]')
        if (inp) {
          inp.value = ''
          inp.focus()
        }
      }
    }
    prevErrorRef.current = error
  }, [error])

  useEffect(() => {
    const handleAuthError = () => {
      setReload((n) => n + 1)
      if (typeof document !== 'undefined') {
        const inp = document.querySelector<HTMLInputElement>('input[name="captcha"]')
        if (inp) {
          inp.value = ''
          inp.focus()
        }
      }
    }
    window.addEventListener('gurukul_auth_error', handleAuthError)
    return () => {
      window.removeEventListener('gurukul_auth_error', handleAuthError)
    }
  }, [])

  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    setLoading(true)
    setFailed(null)

    const fetchCaptcha = async (): Promise<CaptchaPayload> => {
      try {
        return await api<CaptchaPayload>(`/auth/captcha?_t=${Date.now()}`)
      } catch {
        try {
          return await api<CaptchaPayload>(`/owner-signup/captcha?_t=${Date.now()}`)
        } catch {
          // Direct fallback to live Render backend if local server is waking up
          const res = await fetch('https://gurukul-backend-0scx.onrender.com/api/owner-signup/captcha', {
            headers: { 'X-Requested-With': 'gurukul' },
          })
          if (!res.ok) throw new Error('Captcha fetch failed')
          return (await res.json()) as CaptchaPayload
        }
      }
    }

    fetchCaptcha()
      .then((r) => {
        if (!live) return
        let img = r.data.image
        // Ensure SVG stretches edge-to-edge with no letter clipping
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
        setImage(img)
        onId(r.data.id)
        setLoading(false)

        timer = setTimeout(() => {
          setReload((n) => n + 1)
        }, Math.max(30, (r.data.expiresInSeconds || 300) - 20) * 1000)
      })
      .catch((err: unknown) => {
        if (!live) return
        const msg = err instanceof Error ? err.message : 'Server waking up...'
        setFailed(msg)
        setLoading(false)
      })

    return () => {
      live = false
      if (timer) clearTimeout(timer)
    }
  }, [nonce, reload, onId])

  return (
    <div className="w-full">
      {/* Inline Label & Refresh Action */}
      <div className="flex items-center justify-between mb-0.5">
        <label className="block text-[0.74rem] sm:text-[0.76rem] font-medium text-slate-700">
          Security code <span className="text-rose-600" aria-hidden="true">*</span>
        </label>
        <button
          type="button"
          onClick={() => setReload((n) => n + 1)}
          disabled={loading}
          aria-label="Generate new security code"
          title="Reload security code"
          className="inline-flex items-center gap-1 text-[0.68rem] sm:text-[0.7rem] font-semibold text-[#2563eb] hover:text-[#1d4ed8] hover:underline cursor-pointer disabled:opacity-50 transition"
        >
          <span className={loading ? 'animate-spin inline-block' : ''}>↻</span>
          <span>Refresh</span>
        </button>
      </div>

      {/* 100% Full-Width Edge-to-Edge CAPTCHA Image Container (NO character cutting off) */}
      <div className="relative h-9 sm:h-9.5 w-full overflow-hidden rounded-lg sm:rounded-xl border border-slate-300/90 bg-white shadow-2xs block p-0 m-0">
        {image && !loading ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={image}
            alt="Security verification characters"
            draggable={false}
            style={{ width: '100%', height: '100%', minWidth: '100%', maxWidth: '100%', objectFit: 'fill', display: 'block' }}
            className="h-full w-full object-fill block m-0 p-0 border-0"
          />
        ) : loading ? (
          <div className="flex h-full w-full items-center justify-center gap-2 text-center bg-slate-50">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
            <span className="text-[0.68rem] font-medium text-slate-500">Generating code...</span>
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-between px-2.5 text-center bg-rose-50/50">
            <span className="text-[0.68rem] text-rose-600 font-medium truncate">{failed ?? 'Failed to load'}</span>
            <button
              type="button"
              onClick={() => setReload((n) => n + 1)}
              className="text-[0.68rem] font-bold text-[#2563eb] hover:underline cursor-pointer shrink-0 ml-1"
            >
              ↻ Reload
            </button>
          </div>
        )}
      </div>

      {error && (
        <span className="mt-0.5 block text-[0.68rem] text-rose-600 font-medium" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
