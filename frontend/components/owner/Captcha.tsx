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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-19 w-full max-w-55 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-100">
          {image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={image} alt="Captcha. Type the letters and numbers you see." width={220} height={76} draggable={false} className="h-full w-full select-none object-cover" />}
          {!image && !failed && <span className="text-xs text-slate-500" role="status">Loading…</span>}
          {failed && <span className="px-2 text-center text-xs text-rose-700" role="alert">Could not load the image</span>}
        </div>
        <button type="button" onClick={() => { onText(''); setReload((n) => n + 1) }} className="inline-flex h-11 items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-4 text-[0.8125rem] font-semibold text-slate-700 transition hover:border-brand hover:text-brand sm:self-center"><span aria-hidden="true">↻</span> New image</button>
      </div>
      <input id="captcha-text" value={text} onChange={(e) => onText(e.target.value)} className={`${fieldInput} mt-2.5 max-w-55 uppercase tracking-[0.3em]`} placeholder="Type the characters" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12} aria-invalid={Boolean(error)} />
      {error && <p className="mt-1.5 text-xs text-rose-700" role="alert">{error}</p>}
    </div>
  )
}
