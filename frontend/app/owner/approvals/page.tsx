'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import OwnerNav from '@/components/owner/OwnerNav'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { api, type AppUser } from '@/lib/admin-api'

interface ApprovalEntry {
  id: string
  entityType: 'School Profile' | 'Photo Upload' | 'Fee Structure' | 'Announcement' | 'School Registration'
  title: string
  submittedAt: string
  status: 'pending' | 'approved' | 'rejected' | 'info_requested'
  reason?: string
  diffSummary?: string
}

export default function OwnerApprovalsPage() {
  const router = useRouter()
  const [owner, setOwner] = useState<AppUser | null>(null)
  const [items, setItems] = useState<ApprovalEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ data: AppUser | null }>('/auth/me')
      .then((r) => {
        if (r.data && r.data.role === 'school_owner') {
          setOwner(r.data)
        } else {
          router.replace('/owner/login')
        }
      })
      .catch(() => router.replace('/owner/login'))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!owner) return
    api<{ data: ApprovalEntry[] }>('/owner/approvals')
      .then((r) => setItems(r.data || []))
      .catch(() => {
        // Fallback sample items
        setItems([
          {
            id: 'sub-1',
            entityType: 'School Registration',
            title: 'Initial School Verification & Listing Request',
            submittedAt: '12 Nov 2026',
            status: owner.ownerStatus === 'approved' ? 'approved' : 'pending',
            diffSummary: 'Official registration with affiliation details and verified email domain.',
          },
          {
            id: 'sub-2',
            entityType: 'Photo Upload',
            title: 'Campus Science Labs & Sports Ground (5 Photos)',
            submittedAt: '11 Nov 2026',
            status: 'approved',
            diffSummary: 'High-res photos verified against campus facilities.',
          },
        ])
      })
  }, [owner])

  if (loading || !owner) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading approvals...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <OwnerNav email={owner.email} ownerStatus={owner.ownerStatus} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">Approvals & Moderation History</h1>
          <p className="text-xs text-slate-500">
            Track all submitted profile updates, new branches, and photo moderation decisions with admin reviewer feedback.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-navy">Submissions Activity Log</h2>
            <Link
              href="/owner/dashboard"
              className="text-xs font-semibold text-brand hover:underline"
            >
              ← Back to Dashboard Editor
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <div key={item.id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 uppercase">
                      {item.entityType}
                    </span>
                    <h3 className="font-bold text-navy text-xs sm:text-sm">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">{item.submittedAt}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        item.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : item.status === 'info_requested'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {item.diffSummary && (
                  <p className="text-xs text-slate-600 pl-1">{item.diffSummary}</p>
                )}

                {item.reason && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                    <strong>Admin Note:</strong> {item.reason}
                  </div>
                )}

                {item.status === 'info_requested' || item.status === 'rejected' ? (
                  <div className="pt-1">
                    <Link
                      href="/owner/dashboard"
                      className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                    >
                      ✏️ Edit & Resubmit Changes →
                    </Link>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
