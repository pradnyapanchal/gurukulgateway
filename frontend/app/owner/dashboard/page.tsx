'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Badge, btn, btnPrimary, Card, input, State, useLoad } from '@/components/admin/ui'
import PhotoManager from '@/components/admin/PhotoManager'
import { useOwner } from '@/components/owner/OwnerContext'
import { api, type Institution, type OwnerSchool } from '@/lib/admin-api'

const FACILITIES = ['Hostel', 'Transport', 'Sports ground', 'Swimming pool', 'Science labs', 'Computer lab', 'Library', 'Smart classes', 'Medical room', 'CCTV', 'Canteen', 'Music and arts']
const EMPTY = {
  name: '', branchName: '', type: 'Day School', gender: 'Co-ed', city: '', state: '', area: '',
  classes: 'Nursery - 12', boards: '', address: '', phone: '', email: '', website: '', description: '',
  feeMin: '', feeMax: '', applicationFee: '', founded: '', udiseCode: '', hostel: false, admissionsOpen: true,
  facilities: [] as string[], isMainCampus: false,
  studentTeacherRatio: '', campusSize: '', boardingType: '', academicSession: '', schoolTiming: '', affiliationNo: ''
}
type Form = typeof EMPTY
const TEXT: ReadonlyArray<readonly [keyof Form, string]> = [
  ['name', 'School name'],
  ['branchName', 'Branch name (optional)'],
  ['city', 'City'],
  ['state', 'State'],
  ['area', 'Area'],
  ['classes', 'Classes'],
  ['boards', 'Boards (comma separated)'],
  ['udiseCode', 'UDISE code (11 digits)'],
  ['affiliationNo', 'Affiliation / Reg. No.'],
  ['phone', 'Phone'],
  ['email', 'School email'],
  ['website', 'Website'],
  ['founded', 'Founded year'],
  ['studentTeacherRatio', 'Student-Teacher Ratio (e.g. 1:15)'],
  ['campusSize', 'Campus size (e.g. 12 Acres)'],
  ['academicSession', 'Academic session (e.g. April - March)'],
  ['schoolTiming', 'School timing (e.g. 8:00 AM - 2:30 PM)'],
  ['feeMin', 'Fee from (₹/year)'],
  ['feeMax', 'Fee up to (₹/year)'],
  ['applicationFee', 'Application fee (₹)'],
]
const LOCKED: ReadonlyArray<keyof Form> = ['name', 'branchName', 'city', 'state', 'udiseCode']

/** School owner panel (under the school login). Institution, many schools and branches, verification, submit for review. */
export default function OwnerDashboard() {
  const { owner, schools: ctxSchools, loading: ctxLoading, reload: reloadOwner } = useOwner()
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [form, setForm] = useState<Form>(EMPTY); const [msg, setMsg] = useState<string | null>(null)
  const [q, setQ] = useState(''); const [fs, setFs] = useState('')
  const [branchOf, setBranchOf] = useState<OwnerSchool | null>(null); const [br, setBr] = useState({ branchName: '', city: '', state: '', area: '', address: '' })
  const [photosFor, setPhotosFor] = useState<number | null>(null)
  const [codeFor, setCodeFor] = useState<{ id: number; demo?: string } | null>(null); const [code, setCode] = useState('')
  const [instEdit, setInstEdit] = useState(false); const [inst, setInst] = useState({ name: '', trustName: '', website: '', description: '' })
  const dash = useLoad(() => api<{ data: { schools: number; pendingPhotos: number; openEnquiries: number; totalEnquiries?: number; unreadNotifications: number; todo: string[]; openLeads?: number; contactedLeads?: number; visitPlannedLeads?: number; appliedLeads?: number; followupsToday?: number; admittedLeads?: number; totalLeads?: number; totalAdmissions?: number; confirmedAdmissions?: number; pendingAdmissions?: number; waitlistedAdmissions?: number; totalVisits?: number; totalReviews?: number; avgRating?: number; conversionRate?: string; isPaidPlan?: boolean; activePlan?: { name?: string; code?: string; status?: string }; leadEntitlement?: { planName?: string; leadLimit?: number | null; isUnlimited?: boolean; leadsUsed?: number; leadsRemaining?: number | null; leadsReceived?: number; limitReached?: boolean }; generatedAt?: string } }>('/owner/dashboard'), [owner?.id], 30_000)
  const instQ = useLoad(() => api<{ data: Institution }>('/owner/institution'), [owner?.id])

  const all = ctxSchools
  const shown = all.filter((s) => (!fs || s.status === fs) && (!q || `${s.name} ${s.branchName ?? ''} ${s.city}`.toLowerCase().includes(q.toLowerCase())))
  const count = (st: string) => all.filter((s) => s.status === st).length

  async function run(fn: () => Promise<string | void | unknown>, ok: string) {
    if (busy) return
    setBusy(true)
    setMsg(null)
    try {
      const result = await fn()
      setMsg(typeof result === 'string' && result ? result : ok)
      await reloadOwner()
      void dash.reload()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }
  const open = (s?: OwnerSchool) => {
    setMsg(null); setEditing(s ? s.id : 'new')
    setForm(s ? { ...EMPTY, name: s.name, branchName: s.branchName ?? '', type: s.type, gender: s.gender ?? 'Co-ed', city: s.city, state: s.state, area: s.area ?? '', classes: s.classes, boards: s.boards?.join(', ') ?? '', address: s.address ?? '', phone: s.phone ?? '', email: s.email ?? '', website: s.website ?? '', description: s.description ?? '', feeMin: String(s.feeMin ?? ''), feeMax: String(s.feeMax ?? ''), applicationFee: String(s.applicationFee ?? ''), founded: String(s.founded ?? ''), udiseCode: s.verification?.udiseCode ?? '', hostel: Boolean(s.hostel), admissionsOpen: s.admissionsOpen !== false, facilities: s.facilities ?? [], isMainCampus: Boolean(s.isMainCampus) } : EMPTY)
  }
  const cur = all.find((s) => s.id === editing); const locked = Boolean(cur) && !['draft', 'rejected', 'info_requested'].includes(cur!.status)
  const payload = () => {
    const b: Record<string, unknown> = {
      classes: form.classes, area: form.area, address: form.address, phone: form.phone, email: form.email,
      website: form.website, description: form.description, gender: form.gender, hostel: form.hostel,
      admissionsOpen: form.admissionsOpen, facilities: form.facilities,
      studentTeacherRatio: form.studentTeacherRatio || undefined,
      campusSize: form.campusSize || undefined,
      academicSession: form.academicSession || undefined,
      schoolTiming: form.schoolTiming || undefined,
      affiliationNo: form.affiliationNo || undefined,
      boards: form.boards.split(',').map((x) => x.trim()).filter(Boolean),
    }
    if (form.feeMin) b['feeMin'] = Number(form.feeMin); if (form.feeMax) b['feeMax'] = Number(form.feeMax); if (form.applicationFee) b['applicationFee'] = Number(form.applicationFee); if (form.founded) b['founded'] = Number(form.founded)
    if (!locked) Object.assign(b, { name: form.name, branchName: form.branchName || undefined, type: form.type, city: form.city, state: form.state, ...(form.udiseCode ? { udiseCode: form.udiseCode } : {}) })
    return b
  }
  const save = () => run(async () => {
    const p = payload()
    if (editing === 'new') {
      await api('/owner/schools', 'POST', p)
      setEditing(null)
      return 'School created as a draft. You and the admin were notified.'
    }
    const res = await api<{ changedCount?: number; message?: string; pendingApproval?: boolean }>(`/owner/schools/${editing}`, 'PATCH', p)
    setEditing(null)
    if (res?.message) return res.message
    if (res?.pendingApproval) {
      return `${res.changedCount ?? 1} changed field(s) submitted for Super Admin approval. Unchanged fields were not resent.`
    }
    return 'Changes saved.'
  }, 'Changes saved.')
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value })

  const requestCode = (s: OwnerSchool) => run(async () => { const r = await api<{ demoCode?: string }>(`/owner/schools/${s.id}/verify/request`, 'POST'); setCodeFor({ id: s.id, ...(r.demoCode ? { demo: r.demoCode } : {}) }); setCode('') }, `Code emailed to ${owner?.email}.`)
  const confirmCode = () => codeFor && run(async () => { await api(`/owner/schools/${codeFor.id}/verify/confirm`, 'POST', { code }); setCodeFor(null) }, 'Verified.')
  const saveInst = () => run(async () => { await api('/owner/institution', 'PUT', Object.fromEntries(Object.entries(inst).filter(([, v]) => v))); setInstEdit(false); instQ.reload() }, 'Institution saved.')

  const primarySchool = all[0]
  const primaryCompleteness = primarySchool ? (() => {
    const missing: string[] = []
    let score = 0
    if (primarySchool.name && primarySchool.type && primarySchool.classes && (primarySchool.boards?.length ?? 0) > 0) score += 20
    else missing.push('Boards & classes')
    if (primarySchool.city && primarySchool.state && primarySchool.address) score += 20
    else missing.push('Campus address')
    if (primarySchool.phone && primarySchool.email) score += 20
    else missing.push('Contact info')
    if (primarySchool.feeMin && primarySchool.feeMax) score += 20
    else missing.push('Fee range')
    if (primarySchool.description && (primarySchool.facilities?.length ?? 0) >= 2) score += 20
    else missing.push('Description & facilities')
    return { percent: score, missing }
  })() : null

  if (!owner) return null
  const I = instQ.data?.data
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-navy">Dashboard &amp; School Overview</h2>
          <p className="text-xs text-slate-500">Manage your school listings, verified profile, and admission enquiries</p>
        </div>
        <div className="flex items-center gap-2">
          {owner.ownerStatus === 'approved' ? (
            <Link href="/owner/schools/new" className={btnPrimary}>
              + Add School
            </Link>
          ) : (
            <button className={`${btnPrimary} opacity-60 cursor-not-allowed`} title="Add school unlocks after admin approval" disabled>
              + Add School
            </button>
          )}
        </div>
      </div>
      {msg && (
        <>
          <div className="fixed top-6 right-6 sm:right-10 z-[99999] max-w-md w-full animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-start gap-3 rounded-2xl p-4 shadow-2xl border backdrop-blur-md bg-[#0f241a]/95 text-white border-emerald-500/60 shadow-emerald-950/40">
              <span className="text-2xl shrink-0">✅</span>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm tracking-tight text-white">Action Completed</h4>
                <p className="text-xs text-slate-200 mt-0.5 leading-relaxed break-words">{msg}</p>
              </div>
              <button
                type="button"
                onClick={() => setMsg(null)}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-slate-300 hover:text-white transition shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
          <p className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 text-xs text-blue-900" role="status">
            {msg}
          </p>
        </>
      )}

      {owner.ownerStatus && owner.ownerStatus !== 'approved' && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-100 text-2xl" aria-hidden="true">⏳</span>
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-amber-950">
                  {owner.ownerStatus === 'info_requested' ? 'Action Required: Additional Information Needed' : owner.ownerStatus === 'rejected' ? 'Application Status: Not Approved' : 'Owner Account Under Review'}
                </h2>
                <span className="rounded-full bg-amber-200/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-900">
                  {owner.ownerStatus.replace('_', ' ')}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-amber-900/90">
                {owner.ownerStatus === 'info_requested'
                  ? 'Our admin team requires additional verification details before approving your account. Please check your email inbox.'
                  : owner.ownerStatus === 'rejected'
                  ? 'Your owner registration was not approved. Please contact support@gurukulgateway.com if you believe this was an error.'
                  : 'Thank you for registering! Our Super Admin team is verifying your school credentials (usually 1–2 working days). You will be notified by email once approved.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs font-semibold text-amber-950">
                <span>✓ Email Verified</span>
                <span>• Verification: {owner.affiliationRef ? `Ref ${owner.affiliationRef}` : 'Institutional Review'}</span>
                <span>• Role: {owner.designation || 'School Owner'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Live Analytics KPI Strip */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Real-Time Dashboard Analytics</span>
            {dash.data?.data?.generatedAt && (
              <span className="text-[10px] text-emerald-700 font-normal">
                · Updated {new Date(dash.data.data.generatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dash.reload()}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ↻ Refresh Live
            </button>
            <Link href="/owner/analytics" className="text-xs font-bold text-blue-700 hover:underline">
              Full Analytics →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/owner/leads" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-blue-300 transition block">
            <span className="text-xs font-semibold text-slate-500">Total Student Leads</span>
            <p className="mt-1 text-2xl font-bold text-[#0e1f4d]">{dash.data?.data?.totalLeads ?? 0}</p>
            <span className="text-[11px] text-blue-600">{dash.data?.data?.openLeads ?? 0} new · {dash.data?.data?.conversionRate ?? '0.0%'} conversion</span>
          </Link>
          <Link href="/owner/admissions" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-emerald-300 transition block">
            <span className="text-xs font-semibold text-slate-500">Confirmed Admissions</span>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{dash.data?.data?.confirmedAdmissions ?? dash.data?.data?.admittedLeads ?? 0}</p>
            <span className="text-[11px] text-emerald-600">{dash.data?.data?.totalAdmissions ?? 0} total applications submitted</span>
          </Link>
          <Link href="/owner/admissions" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-blue-300 transition block">
            <span className="text-xs font-semibold text-slate-500">Pending Review &amp; Visits</span>
            <p className="mt-1 text-2xl font-bold text-blue-600">{dash.data?.data?.pendingAdmissions ?? 0}</p>
            <span className="text-[11px] text-slate-500">{dash.data?.data?.totalVisits ?? 0} campus visits · {dash.data?.data?.waitlistedAdmissions ?? 0} waitlisted</span>
          </Link>
          <Link href="/owner/subscription" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-300 transition block">
            <span className="text-xs font-semibold text-slate-500">Active Plan &amp; Lead Quota</span>
            <p className="mt-1 text-lg font-bold text-amber-700 truncate">{dash.data?.data?.leadEntitlement?.planName || dash.data?.data?.activePlan?.name || 'Free Starter'}</p>
            <span className="text-[11px] text-slate-500">
              {dash.data?.data?.leadEntitlement
                ? (dash.data.data.leadEntitlement.isUnlimited
                    ? `${dash.data.data.leadEntitlement.leadsUsed ?? 0} leads unlocked · Unlimited`
                    : `${dash.data.data.leadEntitlement.leadsUsed ?? 0} / ${dash.data.data.leadEntitlement.leadLimit ?? 0} leads used`)
                : (dash.data?.data?.isPaidPlan ? 'Full lead contacts unlocked' : 'Free plan · Upgrade')}
            </span>
          </Link>
        </div>
      </div>

      {dash.data && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-4">
            {([['Schools', dash.data.data.schools], ['Pending photos', dash.data.data.pendingPhotos], ['Open enquiries', dash.data.data.openEnquiries], ['Unread alerts', dash.data.data.unreadNotifications]] as const).map(([l, n]) => (
              <div key={l} className="rounded-2xl border border-(--ad-line) bg-white p-4 shadow-(--ad-shadow)"><p className="text-xs font-medium text-(--ad-muted)">{l}</p><p className="mt-1 text-2xl font-bold">{n}</p></div>
            ))}
          </div>

          <div className="rounded-2xl border border-blue-200 bg-linear-to-r from-blue-50/80 to-indigo-50/60 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0e1f4d]">Admission Leads Pipeline</span>
                <span className="rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5">NEW</span>
              </div>
              <p className="text-xs text-slate-600">Track and respond to incoming family enquiries and admission applications.</p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-center px-3 py-1 bg-white rounded-xl border border-slate-200">
                <span className="block text-[11px] font-medium text-slate-500">Open Leads</span>
                <strong className="text-base font-bold text-blue-700">{dash.data.data.openLeads ?? 0}</strong>
              </div>
              <div className="text-center px-3 py-1 bg-white rounded-xl border border-slate-200">
                <span className="block text-[11px] font-medium text-slate-500">Follow-ups Today</span>
                <strong className="text-base font-bold text-amber-700">{dash.data.data.followupsToday ?? 0}</strong>
              </div>
              <div className="text-center px-3 py-1 bg-white rounded-xl border border-slate-200">
                <span className="block text-[11px] font-medium text-slate-500">Admitted</span>
                <strong className="text-base font-bold text-emerald-700">{dash.data.data.admittedLeads ?? 0}</strong>
              </div>
              <Link
                href="/owner/leads"
                className="h-9 px-3.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition flex items-center shrink-0"
              >
                Open Leads Inbox →
              </Link>
            </div>
          </div>

          {dash.data.data.todo.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:col-span-4"><p className="mb-1 font-semibold">To do</p><ul className="list-inside list-disc space-y-0.5">{dash.data.data.todo.slice(0, 6).map((t) => <li key={t}>{t}</li>)}</ul></div>
          )}
        </div>
      )}

      {primaryCompleteness && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-navy text-base">Profile Completeness</h3>
                {all[0] && (
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-brand">
                    {all[0].name}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Detailed profiles receive 3x more parent admission inquiries and top ranking in search.
              </p>
            </div>
            <span className={`text-xl font-black ${primaryCompleteness.percent >= 80 ? 'text-emerald-600' : primaryCompleteness.percent >= 60 ? 'text-amber-600' : 'text-brand'}`}>
              {primaryCompleteness.percent}%
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                primaryCompleteness.percent >= 80 ? 'bg-emerald-500' : primaryCompleteness.percent >= 60 ? 'bg-amber-500' : 'bg-brand'
              }`}
              style={{ width: `${primaryCompleteness.percent}%` }}
            />
          </div>
          {primaryCompleteness.missing.length > 0 && (
            <p className="mt-2.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">Add these to reach 100%:</span> {primaryCompleteness.missing.join(' · ')}
            </p>
          )}
        </div>
      )}

      <Card title="Institution" action={<button className={btn} disabled={busy} onClick={() => { setInst({ name: I?.name ?? '', trustName: I?.trustName ?? '', website: I?.website ?? '', description: I?.description ?? '' }); setInstEdit(!instEdit) }}>{instEdit ? 'Close' : 'Edit'}</button>}>
        {!instEdit ? <p className="text-sm text-slate-600"><b className="text-navy">{I?.name ?? '…'}</b>{I?.trustName ? ` · ${I.trustName}` : ''}{I?.website ? ` · ${I.website}` : ''}<br />{all.length} school{all.length === 1 ? '' : 's'}: {count('approved')} live, {count('pending')} in review, {count('draft')} draft, {count('rejected')} need changes.</p> : (
          <div className="grid gap-3 sm:grid-cols-2">{(['name', 'trustName', 'website', 'description'] as const).map((k) => <label key={k} className="text-sm text-slate-600">{k === 'trustName' ? 'Trust name' : k[0]!.toUpperCase() + k.slice(1)}<input className={`${input} mt-1`} value={inst[k]} onChange={(e) => setInst({ ...inst, [k]: e.target.value })} /></label>)}
            <div><button className={btnPrimary} disabled={busy} onClick={saveInst}>{busy ? 'Saving...' : 'Save institution'}</button></div></div>)}
      </Card>

      {editing !== null && (
        <Card title={editing === 'new' ? 'New school' : `Edit ${form.name}`}>
          {locked && <p className="mb-3 text-sm text-amber-700">This school is {cur!.status}. Name, city, state and UDISE are locked; the admin can change them.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {TEXT.map(([k, l]) => <label key={k} className="text-sm text-slate-600">{l}<input className={`${input} mt-1`} value={String(form[k])} onChange={set(k)} disabled={locked && LOCKED.includes(k)} /></label>)}
            <label className="text-sm text-slate-600">Type<select className={`${input} mt-1`} value={form.type} onChange={set('type')} disabled={locked}><option>Day School</option><option>Boarding School</option><option>Play School</option></select></label>
            <label className="text-sm text-slate-600">Students<select className={`${input} mt-1`} value={form.gender} onChange={set('gender')}><option>Co-ed</option><option>Boys</option><option>Girls</option></select></label>
            <label className="text-sm text-slate-600 sm:col-span-2">Address<input className={`${input} mt-1`} value={form.address} onChange={set('address')} /></label>
            <label className="text-sm text-slate-600 sm:col-span-2">Description<textarea className={`${input} mt-1`} rows={3} value={form.description} onChange={set('description')} /></label>
            <fieldset className="sm:col-span-2"><legend className="mb-1 text-sm text-slate-600">Facilities</legend><div className="flex flex-wrap gap-x-4 gap-y-1">{FACILITIES.map((f) => <label key={f} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={form.facilities.includes(f)} onChange={(e) => setForm({ ...form, facilities: e.target.checked ? [...form.facilities, f] : form.facilities.filter((x) => x !== f) })} />{f}</label>)}</div></fieldset>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.hostel} onChange={(e) => setForm({ ...form, hostel: e.target.checked })} />Hostel available</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.admissionsOpen} onChange={(e) => setForm({ ...form, admissionsOpen: e.target.checked })} />Admissions open</label>
          </div>
          <div className="mt-3 flex gap-2"><button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save school'}</button><button className={btn} disabled={busy} onClick={() => setEditing(null)}>Cancel</button></div>
        </Card>)}

      {branchOf && (
        <Card title={`Add a branch of ${branchOf.name}`}>
          <p className="mb-2 text-sm text-slate-500">Copies type, boards, fees, facilities and description. The branch gets its own location, verification and review.</p>
          <div className="grid gap-3 sm:grid-cols-2">{(['branchName', 'city', 'state', 'area', 'address'] as const).map((k) => <label key={k} className="text-sm text-slate-600">{k === 'branchName' ? 'Branch name' : k[0]!.toUpperCase() + k.slice(1)}<input className={`${input} mt-1`} value={br[k]} onChange={(e) => setBr({ ...br, [k]: e.target.value })} /></label>)}</div>
          <div className="mt-3 flex gap-2"><button className={btnPrimary} disabled={busy} onClick={() => run(async () => { await api(`/owner/schools/${branchOf.id}/branch`, 'POST', Object.fromEntries(Object.entries(br).filter(([, v]) => v))); setBranchOf(null); setBr({ branchName: '', city: '', state: '', area: '', address: '' }) }, 'Branch created as a draft.')}>{busy ? 'Creating...' : 'Create branch'}</button><button className={btn} disabled={busy} onClick={() => setBranchOf(null)}>Cancel</button></div>
        </Card>)}

      {/* Campus Details & Verification Section Anchor */}
      <div id="campus-details" className="scroll-mt-6">
        <div id="schools" className="flex flex-wrap gap-2">
          <input className={`${input} max-w-xs`} placeholder="Search your schools" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={`${input} w-auto`} value={fs} onChange={(e) => setFs(e.target.value)}><option value="">All statuses</option>{['draft', 'pending', 'approved', 'rejected', 'archived', 'suspended'].map((x) => <option key={x}>{x}</option>)}</select>
        </div>
      </div>
      <State loading={ctxLoading && all.length === 0} error={null} empty={shown.length === 0}>
        {shown.map((s) => {
          const v = s.verification; const editable = ['draft', 'rejected', 'info_requested'].includes(s.status)
          return (
            <Card key={s.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="font-semibold text-navy">{s.name}{s.branchName ? ` (${s.branchName})` : ''} {s.isMainCampus && <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Main campus</span>}</p><p className="text-sm text-slate-500">{s.type} · {s.city}, {s.state}</p></div><Badge value={s.status} /></div>
              {s.hasPendingChanges && (
                <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/90 p-3 text-xs text-blue-900">
                  <span className="text-base leading-none">📝</span>
                  <div>
                    <p className="font-semibold text-blue-950">Profile Updates Pending Admin Review</p>
                    <p className="mt-0.5 text-blue-800">
                      Your recent changes have been staged and submitted to the moderation queue. While under review, your public school page continues to show existing verified data.
                    </p>
                  </div>
                </div>
              )}
              {s.pendingReviewNote && !s.hasPendingChanges && (
                <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                  <p className="font-semibold text-rose-950">Previous Edits Feedback</p>
                  <p className="mt-0.5 text-rose-800">{s.pendingReviewNote}</p>
                </div>
              )}
              {s.reviewNote && <p className="mt-2 text-sm text-slate-600">Admin note: {s.reviewNote}</p>}
              {editable && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <p className="mb-1 font-semibold text-navy">Verify before submitting</p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    <span>{v?.udiseCode ? '✓' : '○'} UDISE code {v?.udiseCode ?? 'missing'}</span>
                    <span>{v?.emailVerifiedAt ? '✓' : '○'} Email{!v?.emailVerifiedAt && <button className="ml-2 font-semibold text-brand cursor-pointer disabled:opacity-50" disabled={busy} onClick={() => requestCode(s)}>{busy ? 'Sending...' : 'Send code'}</button>}</span>
                  </div>
                  {codeFor?.id === s.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-2"><input className={`${input} w-32`} inputMode="numeric" maxLength={6} placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} /><button className={btnPrimary} disabled={busy} onClick={confirmCode}>{busy ? 'Verifying...' : 'Confirm'}</button>
                      <span className="text-xs text-slate-500">Demo mode: use code {codeFor.demo ?? '123456'} (also emailed to {owner.email}).</span></div>)}
                </div>)}
              <div className="mt-3 flex flex-wrap gap-2">
                {editable && <Link href={`/owner/schools/new?id=${s.id}`} className={btnPrimary}>Continue in wizard</Link>}
                <button className={btn} disabled={busy} onClick={() => open(s)}>Edit</button>
                <button className={btn} disabled={busy} onClick={() => setPhotosFor(photosFor === s.id ? null : s.id)}>Photos</button>
                <button className={btn} disabled={busy} onClick={() => { setBranchOf(s); setBr({ branchName: '', city: '', state: s.state, area: '', address: '' }) }}>Add branch</button>
                {editable && <button className={btnPrimary} disabled={busy} onClick={() => run(() => api(`/owner/schools/${s.id}/submit`, 'POST'), 'Submitted for review. The admin and you were emailed.')}>{busy ? 'Submitting...' : 'Submit for review'}</button>}
                {s.status === 'approved' && <><button className={btn} disabled={busy} onClick={() => run(() => api(`/owner/schools/${s.id}`, 'PATCH', { admissionsOpen: !(s.admissionsOpen !== false) }), 'Admissions updated.')}>{busy ? 'Updating...' : s.admissionsOpen !== false ? 'Close admissions' : 'Open admissions'}</button><Link className={btn} href={`/schools/${s.slug}`} target="_blank">View public page</Link></>}
                <button className={btn} disabled={busy} onClick={() => confirm(`Delete ${s.name}?`) && run(() => api(`/owner/schools/${s.id}`, 'DELETE'), 'Deleted.')}>{busy ? 'Deleting...' : 'Delete'}</button>
              </div>
              {photosFor === s.id && <div className="mt-3 border-t border-(--ad-line) pt-3"><PhotoManager schoolId={s.id} base="/owner" /></div>}
            </Card>)
        })}
      </State>
    </div>
  )
}
