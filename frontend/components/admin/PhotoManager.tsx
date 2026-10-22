'use client'
import { useRef, useState } from 'react'
import { api, fileToDataUrl, thumb, type PhotoRec } from '@/lib/admin-api'
import { Badge, btn, input, useLoad } from './ui'

const ROLES = [['logo', 'Logo'], ['cover', 'Cover photo'], ['gallery', 'Gallery photo']] as const

/** Upload, list and delete a school's photos (stored in ImageKit). Owner uploads wait for admin approval; admin uploads go live at once. */
export default function PhotoManager({ schoolId, base }: Readonly<{ schoolId: number; base: '/owner' | '/admin' }>) {
  const { data, error, reload } = useLoad(() => api<{ data: PhotoRec[] }>(`${base}/schools/${schoolId}/photos`), [schoolId])
  const [role, setRole] = useState<'logo' | 'cover' | 'gallery'>('gallery'); const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null); const file = useRef<HTMLInputElement>(null)

  async function upload(f: File | undefined) {
    if (!f) return
    setBusy(true); setMsg(null)
    try {
      await api(`${base}/schools/${schoolId}/photos`, 'POST', { role, fileName: f.name, data: await fileToDataUrl(f), ...(caption ? { caption } : {}) })
      setMsg(base === '/owner' ? 'Uploaded. The admin will review it before it goes live.' : 'Uploaded and live.'); setCaption(''); reload()
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Upload failed') } finally { setBusy(false); if (file.current) file.current.value = '' }
  }
  const del = async (p: PhotoRec) => { if (!confirm('Delete this photo?')) return; try { await api(`${base}/photos/${p.id}`, 'DELETE'); reload() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') } }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm text-slate-600">Type<select className={`${input} mt-1 w-auto`} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="text-sm text-slate-600">Caption<input className={`${input} mt-1`} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Main building" /></label>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        <button className={btn} disabled={busy} onClick={() => file.current?.click()}>{busy ? 'Uploading…' : 'Choose photo'}</button>
      </div>
      {msg && <p className="text-sm text-blue-800" role="status">{msg}</p>}
      {error && <p className="text-sm text-rose-700">{error}</p>}
      {data?.data.length === 0 && <p className="text-sm text-slate-500">No photos yet. Add a logo, a cover photo and up to 12 gallery photos.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {data?.data.map((p) => (
          <figure key={p.id} className="rounded-xl border border-(--ad-line) p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(p.url)} alt={p.caption || p.role} className="h-24 w-full rounded-lg object-cover" />
            <figcaption className="mt-1.5 space-y-1 text-xs text-slate-600"><div className="flex items-center justify-between"><span>{p.role}</span><Badge value={p.status} /></div>
              {p.reviewNote && <p>Admin note: {p.reviewNote}</p>}<button className="font-semibold text-rose-700" onClick={() => del(p)}>Delete</button></figcaption>
          </figure>))}
      </div>
    </div>
  )
}
