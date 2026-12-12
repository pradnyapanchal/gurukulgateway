'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, Card, State, Table, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import { useOwner } from '@/components/owner/OwnerContext'

interface Row {
  id: string
  schoolName: string
  city?: string
  preferredBoard?: string
  parentName: string
  phone?: string
  email?: string
  classApplying?: string
  message?: string
  status: 'new' | 'contacted' | 'closed'
  createdAt: string
  isMasked?: boolean
  contactLocked?: boolean
}

interface EnquiriesResp {
  data: Row[]
  meta?: { isFreePlan?: boolean; upgradeRequired?: boolean; planTier?: string; planName?: string }
}

/** Owner inbox: every enquiry for all of the owner's schools. Plan-gated contact details + CSV export. */
export default function OwnerEnquiries() {
  const { owner } = useOwner()
  const [status, setStatus] = useState('')
  const q = useLoad(
    () => api<EnquiriesResp>(`/owner/enquiries?limit=100${status ? `&status=${status}` : ''}`),
    [Boolean(owner), status],
    15_000,
  )
  const rows = q.data?.data ?? []
  const isFreePlan = Boolean(q.data?.meta?.isFreePlan) || rows.some((r) => r.contactLocked || r.isMasked)

  const mark = async (id: string, s: Row['status']) => {
    await api(`/owner/enquiries/${id}`, 'PATCH', { status: s }).catch(() => null)
    q.reload()
  }

  const exportCsv = () => {
    if (isFreePlan || rows.length === 0) return
    window.location.href = `/api/owner/enquiries?format=csv${status ? `&status=${status}` : ''}`
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl text-navy">Student Enquiries</h1>
          <p className="text-xs text-slate-500">Live admission and counselling enquiries across your schools.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            className="rounded-xl border border-(--ad-line) bg-white px-3 py-1.5 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="closed">Closed</option>
          </select>
          <button type="button" className={btn} onClick={() => q.reload()}>Refresh Live</button>
          {isFreePlan ? (
            <Link className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100" href="/owner/subscription">
              🔒 Export CSV (Paid Plan)
            </Link>
          ) : (
            <button type="button" className={btn} onClick={exportCsv}>Export CSV</button>
          )}
          <Link className={btn} href="/owner/dashboard">Back to panel</Link>
        </div>
      </div>

      {isFreePlan && (
        <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/70 to-blue-50/50 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 uppercase">
              Free Plan Active
            </span>
            <h2 className="text-base font-extrabold text-[#0e1f4d]">Unlock Full Student Lead Details!</h2>
            <p className="text-xs text-slate-700 leading-relaxed">
              You&apos;re currently using the Free Plan. You can view student enquiries, but student contact details such as phone numbers and email addresses are available with eligible paid plans.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-slate-700">
              <li>✓ Access complete student contact information.</li>
              <li>✓ Connect directly with interested parents.</li>
              <li>✓ Follow up on admission enquiries.</li>
              <li>✓ Improve your chances of converting leads into admissions.</li>
              <li className="sm:col-span-2">✓ Unlock additional premium features.</li>
            </ul>
          </div>
          <Link
            href="/owner/subscription"
            className="shrink-0 rounded-xl bg-amber-600 hover:bg-amber-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs text-center"
          >
            Upgrade Your Plan →
          </Link>
        </div>
      )}

      <Card>
        <State loading={q.loading && !q.data} error={q.error} empty={rows.length === 0}>
          <Table head={['Date', 'School / Board', 'Parent & Email', 'Phone', 'Class', 'Counselling Details', 'Status', '']}>
            {rows.map((e) => {
              const locked = Boolean(e.contactLocked || e.isMasked || isFreePlan)
              return (
                <tr key={e.id}>
                  <td className="px-3 py-2.5 text-(--ad-muted)">{new Date(e.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td className="px-3 py-2.5 font-medium">
                    <div>{e.schoolName}</div>
                    {e.preferredBoard && <span className="text-[11px] text-indigo-700">{e.preferredBoard}</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold">{e.parentName}</div>
                    {locked ? (
                      <span className="block font-mono text-[11px] text-amber-800">🔒 {e.email || 'u******@***.com'}</span>
                    ) : (
                      <span className="block text-xs text-(--ad-muted)">{e.email || '—'}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {locked ? (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                        🔒 {e.phone || 'XXXXXXXXXX'}
                      </span>
                    ) : (
                      <a className="text-(--ad-primary) font-mono font-semibold" href={`tel:${e.phone}`}>{e.phone}</a>
                    )}
                  </td>
                  <td className="px-3 py-2.5">{e.classApplying ?? '-'}</td>
                  <td className="max-w-56 truncate px-3 py-2.5 text-(--ad-muted)" title={e.message}>{e.message || '—'}</td>
                  <td className="px-3 py-2.5"><Badge value={e.status} /></td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {locked ? (
                      <Link href="/owner/subscription" className="text-xs font-bold text-blue-700 hover:underline">Upgrade →</Link>
                    ) : (
                      <>
                        {e.status !== 'contacted' && <button className={btn} onClick={() => mark(e.id, 'contacted')}>Contacted</button>}{' '}
                        {e.status !== 'closed' && <button className={btn} onClick={() => mark(e.id, 'closed')}>Close</button>}
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </Table>
        </State>
      </Card>
    </div>
  )
}
