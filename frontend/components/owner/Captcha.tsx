'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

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
    <div className="w-full">
      <div className="flex items-center justify-between mb-0.5 sm:mb-1">
        <label className="text-[0.68rem] sm:text-[0.72rem] md:text-[0.76rem] font-medium text-slate-700" htmlFor="captcha-text">
          Security code <span className="text-rose-600" aria-hidden="true">*</span>
        </label>
        <button
          type="button"
          onClick={() => {
            onText('')
            setReload((n) => n + 1)
          }}
          className="text-[0.68rem] sm:text-[0.72rem] font-semibold text-[#2563eb] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          title="Request new image"
        >
          <span aria-hidden="true">↻</span>
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Full-width Lookable Captcha Image Box - Edge-to-edge, zero white margins, lookable size */}
        <div className="relative h-9 sm:h-9.5 md:h-10 flex-1 min-w-[125px] sm:min-w-[140px] overflow-hidden rounded-lg sm:rounded-xl border border-slate-300 bg-white shadow-2xs flex items-center justify-center">
          {image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image}
              alt="Captcha verification characters"
              draggable={false}
              className="h-full w-full select-none object-fill block"
            />
          )}
          {!image && !failed && <span className="text-[0.68rem] sm:text-xs text-slate-400" role="status">Loading…</span>}
          {failed && <span className="px-1 text-center text-[0.68rem] sm:text-xs text-rose-700" role="alert">Load error</span>}
        </div>

        {/* Captcha Input */}
        <input
          id="captcha-text"
          value={text}
          onChange={(e) => onText(e.target.value)}
          className="h-9 sm:h-9.5 md:h-10 w-24 sm:w-28 md:w-32 shrink-0 rounded-lg sm:rounded-xl border border-slate-300 bg-white px-2 sm:px-2.5 text-center font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-[#0e1f4d] placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 outline-none transition hover:border-slate-400 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
          placeholder="Code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          aria-invalid={Boolean(error)}
        />
      </div>
      {error && <p className="mt-0.5 text-[0.66rem] sm:text-[0.7rem] text-rose-700 font-medium" role="alert">{error}</p>}
    </div>
  )
}
