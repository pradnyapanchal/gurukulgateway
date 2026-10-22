'use client'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Badge, btn, btnPrimary, Card } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import { API_ORIGIN, DOC_KINDS, docToDataUrl, rupees, type Admission } from '@/lib/admissions'

const METHODS = [['upi', 'UPI'], ['card', 'Debit / credit card'], ['netbanking', 'Net banking'], ['wallet', 'Wallet']] as const
const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')

/** Step 2 + 3 of an application: upload the student's photo and documents (stored in the database), then pay the application fee. */
function Manage() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const fresh = useSearchParams().get('new') === '1'
  const [a, setA] = useState<Admission | null>(null); const [err, setErr] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null); const [method, setMethod] = useState<string>('upi')
  const refs = useRef<Record<string, HTMLInputElement | null>>({})

  const load = useCallback(() => api<{ data: Admission }>(`/admissions/${id}`).then((r) => setA(r.data)).catch((e: Error) => {
    if (/sign in/i.test(e.message)) router.replace(`/login?next=${encodeURIComponent(`/admissions/manage/${id}`)}`); else setErr(e.message)
  }), [id, router])
  useEffect(() => { load() }, [load])

  async function upload(kind: string, f?: File) {
    if (!f) return
    setBusy(kind); setMsg(null)
    try { const r = await api<{ data: Admission }>(`/admissions/${id}/files`, 'POST', { kind, fileName: f.name, data: await docToDataUrl(f) }); setA(r.data); setMsg('Saved.') }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Upload failed') } finally { setBusy(null); const el = refs.current[kind]; if (el) el.value = '' }
  }
  async function remove(fid: string) {
    if (!confirm('Remove this file?')) return
    try { await api(`/admissions/${id}/files/${fid}`, 'DELETE'); await load() } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  async function pay() {
    setBusy('pay'); setMsg(null)
    try { const r = await api<{ data: Admission }>(`/admissions/${id}/pay`, 'POST', { method }); setA(r.data); setMsg('Payment successful. A receipt was emailed to you.') }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Payment failed') } finally { setBusy(null) }
  }

  const shell = (c: React.ReactNode) => <main className="min-h-screen bg-(--ad-bg) p-4 text-(--ad-ink) md:p-8"><div className="mx-auto max-w-2xl space-y-4"><Link href="/account/applications" className="text-sm font-medium text-brand">← My applications</Link>{c}</div></main>
  if (err) return shell(<p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{err}</p>)
  if (!a) return shell(<p className="text-sm text-slate-500">Loading…</p>)
  const open = ['submitted', 'under_review'].includes(a.status)
  const trackUrl = typeof window === 'undefined' ? a.trackUrl : `${window.location.origin}${a.trackUrl}`

  return shell(
    <>
      {fresh && <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800" role="status">Application submitted. Add the student’s photo and documents, then pay the application fee to complete it.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h1 className="text-2xl font-bold text-navy">{a.studentName} · {a.classApplying}</h1><p className="text-sm text-slate-600">{a.schoolName}{a.branchName ? ` (${a.branchName})` : ''}, {a.city}</p></div><Badge value={a.status} /></div>
      <Card title="Your application link">
        <p className="text-sm text-slate-600">Reference <b>{a.reference}</b>. Anyone with this link can see the progress (not your personal details):</p>
        <div className="mt-2 flex flex-wrap items-center gap-2"><a href={a.trackUrl} className="break-all text-sm font-medium text-brand">{trackUrl}</a><button className={btn} onClick={() => navigator.clipboard?.writeText(trackUrl).then(() => setMsg('Link copied.'))}>Copy</button></div>
      </Card>
      {msg && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">{msg}</p>}

      <Card title="Step 2 · Photo and documents">
        <p className="mb-3 text-xs text-slate-500">JPG, PNG, WebP or PDF, up to 2 MB each. The previous report card is asked only for Class 1 and above or when the child comes from another school. Files are stored securely in our database and visible only to you, the school and the administrator.</p>
        <div className="space-y-3">
          {DOC_KINDS.filter(([kind]) => kind === 'student_photo' || a.requiredDocs?.includes(kind)).map(([kind, label]) => {
            const required = a.requiredDocs?.includes(kind)
            const f = a.files?.find((x) => x.kind === kind)
            return (
              <div key={kind} className="flex flex-wrap items-center gap-3 rounded-xl border border-(--ad-line) p-3">
                {f && f.contentType.startsWith('image/') ? <img src={`${API_ORIGIN}${f.url}`} alt={label} className="h-14 w-14 rounded-lg object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-lg bg-slate-100 text-xs text-slate-500">{f ? 'PDF' : '—'}</div>}
                <div className="min-w-0 flex-1"><p className="text-sm font-medium">{label}{required ? ' *' : ''}</p><p className="truncate text-xs text-slate-500">{f ? <a className="text-brand" href={`${API_ORIGIN}${f.url}`} target="_blank" rel="noreferrer">{f.fileName}</a> : 'Not uploaded'}</p></div>
                {open && <><input ref={(el) => { refs.current[kind] = el }} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => upload(kind, e.target.files?.[0])} />
                  <button className={btn} disabled={busy !== null} onClick={() => refs.current[kind]?.click()}>{busy === kind ? 'Uploading…' : f ? 'Replace' : 'Upload'}</button>
                  {f && <button className={btn} onClick={() => remove(f.id)}>Remove</button>}</>}
              </div>)
          })}
        </div>
      </Card>

      <Card title="Step 3 · Application fee">
        {a.paymentStatus === 'paid' ? (
          <div className="space-y-2 text-sm"><p className="font-semibold text-emerald-700">Paid {rupees(a.feeAmount)} on {fmt(a.paidAt)}</p>
            {a.payments?.map((p) => <p key={p.id} className="text-slate-600">Receipt {p.receiptNo} · {p.method.toUpperCase()} · Transaction {p.transactionId}</p>)}</div>
        ) : a.paymentStatus === 'not_required' ? <p className="text-sm text-slate-600">This school does not charge an application fee.</p> : (
          <div className="space-y-3">
            <p className="text-sm text-slate-700">Application fee: <b>{rupees(a.feeAmount)}</b></p>
            <div className="grid gap-2 sm:grid-cols-2">{METHODS.map(([v, l]) => <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${method === v ? 'border-(--ad-primary) bg-blue-50' : 'border-(--ad-line)'}`}><input type="radio" name="method" checked={method === v} onChange={() => setMethod(v)} />{l}</label>)}</div>
            <p className="text-xs text-slate-500">Demo checkout: no real money is charged and no card details are asked. Clicking Pay records the payment immediately.</p>
            <button className={`${btnPrimary} w-full py-3 text-sm`} disabled={busy !== null || (!open && a.status !== 'accepted') || (a.requiredDocs ?? []).some((k) => !a.files?.some((f) => f.kind === k))} onClick={pay}>{busy === 'pay' ? 'Processing…' : `Pay ${rupees(a.feeAmount)}`}</button>
          </div>)}
      </Card>
    </>)
}
export default function ManagePage() { return <Suspense fallback={null}><Manage /></Suspense> }
