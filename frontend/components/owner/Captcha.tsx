'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { fieldInput, fieldLabel } from './styles'

interface CaptchaPayload { data: { id: string; image: string; expiresInSeconds: number } }

/** A new random image from the server every time: on load, when you press "New image", after a failed submit, and shortly before it expires. */
export default function Captcha({ nonce, onId, text, onText, error }: Readonly<{ nonce: number; onId: (id: string) => void; text: string; onText: (v: string) => void; error?: string | undefined }>) {
  const [image, setImage] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    setImage(null); setFailed(false)
    api<CaptchaPayload>('/owner-signup/captcha')
      .then((r) => {
        if (!live) return
        setImage(r.data.image); onId(r.data.id)
        timer = setTimeout(() => { onText(''); setReload((n) => n + 1) }, Math.max(30, r.data.expiresInSeconds - 20) * 1000)
      })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false; if (timer) clearTimeout(timer) }
  }, [nonce, reload, onId, onText])

  return (
    <div>
      <label className={fieldLabel} htmlFor="captcha-text">Security check <span className="text-rose-600" aria-hidden="true">*</span></label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-9 sm:h-9.5 w-32 sm:w-36 items-center justify-center overflow-hidden rounded-lg sm:rounded-xl border border-slate-300 bg-slate-100">
          {image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={image} alt="Captcha. Type the letters and numbers you see." width={160} height={42} draggable={false} className="h-full w-full select-none object-cover" />}
          {!image && !failed && <span className="text-[0.7rem] text-slate-500" role="status">Loading…</span>}
          {failed && <span className="px-1 text-center text-[0.7rem] text-rose-700" role="alert">Load error</span>}
        </div>
        <button type="button" onClick={() => { onText(''); setReload((n) => n + 1) }} className="inline-flex h-8.5 sm:h-9 items-center gap-1 rounded-lg sm:rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#2563eb] hover:text-[#2563eb]"><span aria-hidden="true">↻</span> New</button>
        <input id="captcha-text" value={text} onChange={(e) => onText(e.target.value)} className={`${fieldInput} max-w-36 sm:max-w-40 uppercase tracking-[0.25em] text-xs`} placeholder="Characters" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12} aria-invalid={Boolean(error)} />
      </div>
      {error && <p className="mt-1 text-[0.7rem] text-rose-700" role="alert">{error}</p>}
    </div>
  )
}
