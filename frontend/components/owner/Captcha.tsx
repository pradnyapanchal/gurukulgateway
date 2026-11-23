'use client'
import { useEffect, useRef, useState } from 'react'
import { api } from '@/lib/admin-api'
import { fieldLabel } from './styles'

interface CaptchaPayload { data: { id: string; image: string; expiresInSeconds: number } }

/** A new random image from the server every time: on load, when you press "New image", after a failed submit, and shortly before it expires. */
export default function Captcha({
  nonce,
  onId,
  error,
}: Readonly<{
  nonce: number
  onId: (id: string) => void
  text?: string | undefined
  onText?: (v: string) => void
  error?: string | undefined
}>) {
  const [image, setImage] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  // Automatically refresh captcha on error
  const prevError = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (error && error !== prevError.current) {
      setReload((n) => n + 1)
      if (typeof document !== 'undefined') {
        const inp = document.querySelector<HTMLInputElement>('input[name="captcha"]')
        if (inp) {
          inp.value = ''
          inp.focus()
        }
      }
    }
    prevError.current = error
  }, [error])

  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    setImage(null)
    setFailed(false)
    const loadCaptcha = async () => {
      try {
        return await api<CaptchaPayload>('/owner-signup/captcha')
      } catch {
        // Direct fallback to live Render backend if local/proxy API is offline
        const res = await fetch('https://gurukul-backend-tgj8.onrender.com/api/owner-signup/captcha', {
          headers: { 'X-Requested-With': 'gurukul' },
        })
        if (!res.ok) throw new Error('Captcha fetch failed')
        return (await res.json()) as CaptchaPayload
      }
    }

    loadCaptcha()
      .then((r) => {
        if (!live) return
        let img = r.data.image
        // Ensure SVG fills the container edge-to-edge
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
        timer = setTimeout(() => {
          setReload((n) => n + 1)
        }, Math.max(30, r.data.expiresInSeconds - 20) * 1000)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
      if (timer) clearTimeout(timer)
    }
  }, [nonce, reload, onId])

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-0.5">
        <label className={fieldLabel} htmlFor="captcha-text">
          Security code <span className="text-rose-600" aria-hidden="true">*</span>
        </label>
        <button
          type="button"
          onClick={() => {
            setReload((n) => n + 1)
          }}
          className="text-[0.68rem] font-semibold text-[#2563eb] hover:text-[#1d4ed8] hover:underline inline-flex items-center gap-0.5 cursor-pointer transition"
          title="Request new image"
        >
          <span aria-hidden="true">↻</span>
          <span>Refresh</span>
        </button>
      </div>

      {/* 100% Full-Width Edge-to-Edge Captcha Frame with ZERO Space/Gutters & Natural Proportions */}
      <div className="relative h-8.5 sm:h-9 w-full overflow-hidden rounded-lg sm:rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] ring-1 ring-slate-900/[0.02] block p-0 m-0">
        {image && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={image}
            alt="Captcha verification characters"
            draggable={false}
            style={{ width: '100%', height: '100%', minWidth: '100%', maxWidth: '100%', objectFit: 'fill', display: 'block' }}
            className="w-full h-full !max-w-none block select-none m-0 p-0"
          />
        )}
        {!image && !failed && (
          <span className="grid h-full w-full place-items-center text-[0.68rem] text-slate-400" role="status">
            Loading code…
          </span>
        )}
        {failed && (
          <span className="grid h-full w-full place-items-center px-1 text-center text-[0.68rem] text-rose-700" role="alert">
            Load error
          </span>
        )}
      </div>
      {error && <p className="mt-0.5 text-[0.66rem] text-rose-700 font-medium" role="alert">{error}</p>}
    </div>
  )
}
