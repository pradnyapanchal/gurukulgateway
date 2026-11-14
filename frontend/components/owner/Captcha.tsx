'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { fieldLabel } from './styles'

interface CaptchaPayload { data: { id: string; image: string; expiresInSeconds: number } }

/** A new random image from the server every time: on load, when you press "New image", after a failed submit, and shortly before it expires. */
export default function Captcha({
  nonce,
  onId,
  text,
  onText,
  error,
}: Readonly<{
  nonce: number
  onId: (id: string) => void
  text: string
  onText: (v: string) => void
  error?: string | undefined
}>) {
  const [image, setImage] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    setImage(null)
    setFailed(false)
    api<CaptchaPayload>('/owner-signup/captcha')
      .then((r) => {
        if (!live) return
        setImage(r.data.image)
        onId(r.data.id)
        timer = setTimeout(() => {
          onText('')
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
  }, [nonce, reload, onId, onText])

  return (
    <div>
      <label className={fieldLabel} htmlFor="captcha-text">
        Security verification check <span className="text-rose-600" aria-hidden="true">*</span>
      </label>
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <div className="flex h-11 sm:h-11.5 w-44 sm:w-48 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xs">
          {image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image}
              alt="Captcha verification characters"
              width={200}
              height={50}
              draggable={false}
              className="h-full w-full select-none object-contain"
            />
          )}
          {!image && !failed && <span className="text-xs text-slate-400" role="status">Loading code…</span>}
          {failed && <span className="px-2 text-center text-xs text-rose-700" role="alert">Load error</span>}
        </div>
        <button
          type="button"
          onClick={() => {
            onText('')
            setReload((n) => n + 1)
          }}
          className="inline-flex h-9.5 sm:h-10 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#2563eb] hover:text-[#2563eb]"
          title="Request new image"
        >
          <span aria-hidden="true">↻</span>
          <span>New</span>
        </button>
        <input
          id="captcha-text"
          value={text}
          onChange={(e) => onText(e.target.value)}
          className="h-9.5 sm:h-10 w-32 sm:w-36 rounded-xl border border-slate-300 bg-white px-2.5 text-center font-mono text-sm font-bold uppercase tracking-[0.25em] text-[#0e1f4d] placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 outline-none transition hover:border-slate-400 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
          placeholder="Code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          aria-invalid={Boolean(error)}
        />
      </div>
      {error && <p className="mt-1 text-xs text-rose-700 font-medium" role="alert">{error}</p>}
    </div>
  )
}
