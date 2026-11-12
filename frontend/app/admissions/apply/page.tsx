'use client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState, type SyntheticEvent } from 'react'
import EmailVerify from '@/components/account/EmailVerify'
import { btnPrimary, Card, input } from '@/components/admin/ui'
import { PageLoader, Spinner } from '@/components/ui/Loading'
import { api, ApiFail, type AppUser } from '@/lib/admin-api'

const CLASSES = ['Playgroup', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)]
interface SchoolLite { id: number; name: string; branchName?: string; city: string; admissionsOpen: boolean; session?: string }

function Err({ e, k }: Readonly<{ e?: Record<string, string[]> | undefined; k: string }>) { return e?.[k]?.[0] ? <span className="mt-1 block text-xs text-rose-700">{e[k][0]}</span> : null }
const L = 'block text-sm font-medium text-slate-700'

function Apply() {
  const router = useRouter(); const id = useSearchParams().get('school')
  const [user, setUser] = useState<AppUser | null>(null); const [school, setSchool] = useState<SchoolLite | null>(null)
  const [loadErr, setLoadErr] = useState<string | null>(null); const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null); const [errors, setErrors] = useState<Record<string, string[]> | undefined>()

  useEffect(() => {
    if (!id || !/^\d+$/.test(id)) { setLoadErr('Choose a school to apply to.'); return }
    api<{ data: AppUser | null }>('/auth/me').then((r) => r.data ? setUser(r.data) : router.replace(`/login?next=${encodeURIComponent(`/admissions/apply?school=${id}`)}`)).catch(() => router.replace(`/login?next=${encodeURIComponent(`/admissions/apply?school=${id}`)}`))
    api<{ data: SchoolLite }>(`/schools/${id}`).then((r) => setSchool(r.data)).catch(() => setLoadErr('We could not find that school.'))
  }, [id, router])

  async function submit(ev: SyntheticEvent<HTMLFormElement>) {
    ev.preventDefault()
    const f = Object.fromEntries(new FormData(ev.currentTarget))
    setBusy(true); setError(null); setErrors(undefined)
    try { const r = await api<{ data: { id: string } }>('/admissions', 'POST', { ...f, schoolId: Number(id), consent: f['consent'] === 'on' }); router.push(`/admissions/manage/${r.data.id}?new=1`); setDone(true) } catch (e) {
      if (e instanceof ApiFail) { setError(e.message); setErrors(e.details) } else setError('Network error, please try again')
    } finally { setBusy(false) }
  }

  const shell = (children: React.ReactNode) => (
    <main className="min-h-screen bg-(--ad-bg) p-4 text-(--ad-ink) md:p-8"><div className="mx-auto max-w-2xl space-y-4"><Link href={school ? `/schools/${school.id}` : '/home'} className="text-sm font-medium text-brand">← Back</Link>{children}</div></main>)
  if (loadErr) return shell(<p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{loadErr}</p>)
  if (!user || !school) return shell(<div className="py-12"><PageLoader label="Loading application…" /></div>)
  if (done) return shell(<Card title="Application submitted"><p className="text-sm text-slate-700">Thank you. We emailed a confirmation to {user.email}. Next: add the student’s photo and documents and pay the application fee.</p><Link href="/account/applications" className={`${btnPrimary} mt-4 inline-block`}>My applications</Link></Card>)
  if (user.role !== 'parent') return shell(<p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Only parent accounts can apply. Please sign in with a parent account.</p>)
  if (!school.admissionsOpen) return shell(<p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Admissions are closed for {school.name}.</p>)

  const e = errors
  return shell(
    <>
      <h1 className="text-2xl font-bold text-navy">Admission application</h1>
      <p className="text-sm text-slate-600">{school.name}{school.branchName ? ` (${school.branchName})` : ''}, {school.city}</p>
      {!user.emailVerified && <Card title="Verify your email first"><p className="mb-3 text-sm text-slate-600">We confirm every application with a 6-digit code sent to your email.</p><EmailVerify mode="me" email={user.email} onVerified={() => setUser({ ...user, emailVerified: true })} /></Card>}
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={!user.emailVerified || busy} className="space-y-4 disabled:opacity-60">
          <Card title="Student">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={L}>Student’s full name<input name="studentName" required minLength={2} className={`${input} mt-1`} /><Err e={e} k="studentName" /></label>
              <label className={L}>Date of birth<input name="dob" type="date" required max={new Date().toISOString().slice(0, 10)} className={`${input} mt-1`} /><Err e={e} k="dob" /></label>
              <label className={L}>Gender<select name="gender" className={`${input} mt-1`}><option>Male</option><option>Female</option><option>Other</option></select></label>
              <label className={L}>Class applying for<select name="classApplying" defaultValue={user.classApplying ?? 'Nursery'} className={`${input} mt-1`}>{CLASSES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className={`${L} sm:col-span-2`}>Previous school (if any)<input name="previousSchool" className={`${input} mt-1`} /></label>
              <input type="hidden" name="session" value={school.session ?? ''} />
            </div>
          </Card>
          <Card title="Parent or guardian">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={L}>Full name<input name="guardianName" required defaultValue={`${user.firstName} ${user.lastName}`} className={`${input} mt-1`} /><Err e={e} k="guardianName" /></label>
              <label className={L}>Relation<select name="relation" className={`${input} mt-1`}><option>Father</option><option>Mother</option><option>Guardian</option></select></label>
              <label className={L}>Mobile number<input name="phone" type="tel" required defaultValue={user.phone ?? ''} className={`${input} mt-1`} /><Err e={e} k="phone" /></label>
              <label className={L}>Email<input value={user.email} readOnly className={`${input} mt-1 bg-slate-50`} /></label>
              <label className={`${L} sm:col-span-2`}>Home address<textarea name="address" required rows={2} className={`${input} mt-1`} /><Err e={e} k="address" /></label>
              <label className={`${L} sm:col-span-2`}>Anything the school should know (optional)<textarea name="message" rows={3} maxLength={1000} className={`${input} mt-1`} /></label>
            </div>
          </Card>
          <label className="flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" name="consent" className="mt-1" /> I confirm the details are correct and agree to share them with the school.</label>
          <Err e={e} k="consent" />
        </fieldset>
        {error && <p className="text-sm text-rose-700" role="alert">{error}</p>}
        <button className={`${btnPrimary} flex w-full items-center justify-center gap-2 py-3 text-sm`} disabled={!user.emailVerified || busy} aria-busy={busy}>{busy && <Spinner />}{busy ? 'Submitting…' : 'Continue to photo, documents and payment'}</button>
      </form>
    </>)
}

export default function ApplyPage() { return <Suspense fallback={null}><Apply /></Suspense> }
