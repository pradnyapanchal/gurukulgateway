'use client'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Badge, Card } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import { rupees } from '@/lib/admissions'

interface Track { reference: string; studentFirstName: string; classApplying: string; schoolName: string; branchName?: string; city: string; schoolSlug: string; status: string; paymentStatus: string; feeAmount: number; createdAt: string; paidAt?: string }
const STEPS = ['submitted', 'under_review', 'accepted']

/** Public page for one application, reachable only through its unique, unguessable link. No personal details are shown. */
export default function TrackPage() {
  const { slug } = useParams<{ slug: string }>(); const [t, setT] = useState<Track | null>(null); const [err, setErr] = useState<string | null>(null)
  useEffect(() => { api<{ data: Track }>(`/admissions/track/${slug}`).then((r) => setT(r.data)).catch(() => setErr('We could not find this application. Please check the link.')) }, [slug])
  const idx = t ? STEPS.indexOf(t.status) : -1
  return (
    <main className="min-h-screen bg-(--ad-bg) p-4 text-(--ad-ink) md:p-8"><div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold text-navy">Application status</h1>
      {err && <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{err}</p>}
      {!t && !err && <p className="text-sm text-slate-500">Loading…</p>}
      {t && <Card>
        <p className="text-xs text-slate-500">Reference {t.reference}</p>
        <p className="mt-1 text-lg font-semibold text-navy">{t.studentFirstName} · {t.classApplying}</p>
        <p className="text-sm text-slate-600"><Link href={`/schools/${t.schoolSlug}`} className="text-brand">{t.schoolName}{t.branchName ? ` (${t.branchName})` : ''}</Link>, {t.city}</p>
        <div className="mt-4 flex items-center gap-2"><Badge value={t.status} /><Badge value={`fee ${t.paymentStatus.replace('_', ' ')}`} /></div>
        {['rejected', 'withdrawn'].includes(t.status) ? <p className="mt-4 text-sm text-slate-600">This application is {t.status}.</p> : (
          <ol className="mt-4 space-y-2 text-sm">{[['Submitted', 0], ['Under review by the school', 1], ['Decision: accepted', 2]].map(([l, i]) => <li key={l as string} className={Number(i) <= idx ? 'font-semibold text-emerald-700' : 'text-slate-400'}>{Number(i) <= idx ? '✓' : '○'} {l}</li>)}</ol>)}
        <p className="mt-4 text-xs text-slate-500">Applied {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{t.paymentStatus === 'paid' ? ` · fee ${rupees(t.feeAmount)} paid` : ''}</p>
      </Card>}
    </div></main>
  )
}
