'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import PhotoManager from './PhotoManager'
import { btn, btnPrimary, Card, input } from './ui'

const FACILITIES = ['Hostel', 'Transport', 'Sports ground', 'Swimming pool', 'Science labs', 'Computer lab', 'Library', 'Smart classes', 'Medical room', 'CCTV', 'Canteen', 'Music and arts']
const STATUSES = ['draft', 'pending', 'info_requested', 'approved', 'rejected', 'suspended', 'archived']
const TEXT = [['name', 'School name'], ['branchName', 'Branch name'], ['city', 'City'], ['state', 'State'], ['area', 'Area'], ['classes', 'Classes'], ['boards', 'Boards (comma separated)'], ['medium', 'Medium'], ['languages', 'Languages (comma separated)'], ['udiseCode', 'UDISE code (11 digits)'], ['phone', 'Phone'], ['email', 'School email'], ['website', 'Website'], ['founded', 'Founded year'], ['feeMin', 'Fee from (₹/year)'], ['feeMax', 'Fee up to (₹/year)'], ['applicationFee', 'Application fee (₹)']] as const
type Key = (typeof TEXT)[number][0]
interface F extends Record<Key, string> { type: string; gender: string; address: string; description: string; highlights: string; status: string; verificationLevel: string; reviewNote: string; hostel: boolean; admissionsOpen: boolean; verified: boolean; partner: boolean; pinRecommended: boolean; facilities: string[]; isMainCampus: boolean }
const BLANK: F = { name: '', branchName: '', city: '', state: '', area: '', classes: 'Nursery - 12', boards: '', medium: '', languages: '', udiseCode: '', phone: '', email: '', website: '', founded: '', feeMin: '', feeMax: '', applicationFee: '', type: 'Day School', gender: 'Co-ed', address: '', description: '', highlights: '', status: 'approved', verificationLevel: 'none', reviewNote: '', hostel: false, admissionsOpen: true, verified: false, partner: false, pinRecommended: false, facilities: [], isMainCampus: false }
const list = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean)

/** Super admin: create or edit every field of any school, including fees, admissions, facilities, status, home placement and photos. */
export default function SchoolEditor({ id }: Readonly<{ id?: number }>) {
  const router = useRouter()
  const [f, setF] = useState<F>(BLANK); const [msg, setMsg] = useState<string | null>(null); const [owner, setOwner] = useState<{ _id: string; firstName: string; lastName: string; email: string } | null>(null)
  useEffect(() => {
    if (!id) return
    api<{ data: Record<string, any>; owner: typeof owner }>(`/admin/schools/${id}`).then(({ data: s, owner: o }) => {
      setOwner(o)
      setF({ ...BLANK, name: s['name'], branchName: s['branchName'] ?? '', city: s['city'], state: s['state'], area: s['area'] ?? '', classes: s['classes'], boards: (s['boards'] ?? []).join(', '), medium: s['medium'] ?? '', languages: (s['languages'] ?? []).join(', '), udiseCode: s['verification']?.udiseCode ?? '', phone: s['phone'] ?? '', email: s['email'] ?? '', website: s['website'] ?? '', founded: String(s['founded'] ?? ''), feeMin: String(s['feeMin'] ?? ''), feeMax: String(s['feeMax'] ?? ''), applicationFee: String(s['applicationFee'] ?? ''), type: s['type'], gender: s['gender'] ?? 'Co-ed', address: s['address'] ?? '', description: s['description'] ?? '', highlights: (s['highlights'] ?? []).join(', '), status: s['status'], verificationLevel: s['verification']?.level ?? 'none', reviewNote: s['reviewNote'] ?? '', hostel: !!s['hostel'], admissionsOpen: s['admissionsOpen'] !== false, verified: !!s['verified'], partner: !!s['partner'], pinRecommended: !!s['pinRecommended'], facilities: s['facilities'] ?? [], isMainCampus: !!s['isMainCampus'] })
    }).catch((e) => setMsg(e instanceof Error ? e.message : 'Could not load the school'))
  }, [id])

  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const tick = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.checked })
  async function save() {
    setMsg(null)
    const b: Record<string, unknown> = { name: f.name, branchName: f.branchName, city: f.city, state: f.state, area: f.area, classes: f.classes, boards: list(f.boards), medium: f.medium, languages: list(f.languages), phone: f.phone, email: f.email, website: f.website, type: f.type, gender: f.gender, address: f.address, description: f.description, highlights: list(f.highlights), status: f.status, verificationLevel: f.verificationLevel, reviewNote: f.reviewNote, hostel: f.hostel, admissionsOpen: f.admissionsOpen, verified: f.verified, partner: f.partner, pinRecommended: f.pinRecommended, facilities: f.facilities, isMainCampus: f.isMainCampus }
    for (const k of ['feeMin', 'feeMax', 'applicationFee', 'founded'] as const) if (f[k] !== '') b[k] = Number(f[k])
    if (f.udiseCode) b['udiseCode'] = f.udiseCode
    try {
      if (id) { await api(`/admin/schools/${id}`, 'PUT', b); setMsg('Saved.') }
      else { const r = await api<{ data: { id: number } }>('/admin/schools', 'POST', b); router.replace(`/admin/schools/${r.data.id}`) }
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') }
  }
  async function del() { if (!id || !confirm(`Delete ${f.name} and all its photos? This cannot be undone.`)) return; try { await api(`/admin/schools/${id}`, 'DELETE'); router.replace('/admin/schools') } catch (e) { setMsg(e instanceof Error ? e.message : 'Failed') } }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-navy">{id ? `Edit ${f.name || 'school'}` : 'New school'}</h1><Link className={btn} href="/admin/schools">Back to schools</Link></div>
      {msg && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">{msg}</p>}
      {owner && <p className="text-sm text-slate-600">Owner: <Link className="font-semibold text-brand" href={`/admin/owners/${owner._id}`}>{owner.firstName} {owner.lastName}</Link> ({owner.email})</p>}
      <Card title="Profile">
        <div className="grid gap-3 sm:grid-cols-2">
          {TEXT.map(([k, l]) => <label key={k} className="text-sm text-slate-600">{l}<input className={`${input} mt-1`} value={f[k]} onChange={set(k)} /></label>)}
          <label className="text-sm text-slate-600">Type<select className={`${input} mt-1`} value={f.type} onChange={set('type')}><option>Day School</option><option>Boarding School</option><option>Play School</option></select></label>
          <label className="text-sm text-slate-600">Students<select className={`${input} mt-1`} value={f.gender} onChange={set('gender')}><option>Co-ed</option><option>Boys</option><option>Girls</option></select></label>
          <label className="text-sm text-slate-600 sm:col-span-2">Address<input className={`${input} mt-1`} value={f.address} onChange={set('address')} /></label>
          <label className="text-sm text-slate-600 sm:col-span-2">Description<textarea className={`${input} mt-1`} rows={3} value={f.description} onChange={set('description')} /></label>
          <label className="text-sm text-slate-600 sm:col-span-2">Highlights (comma separated)<input className={`${input} mt-1`} value={f.highlights} onChange={set('highlights')} /></label>
          <fieldset className="sm:col-span-2"><legend className="mb-1 text-sm text-slate-600">Facilities</legend><div className="flex flex-wrap gap-x-4 gap-y-1">{FACILITIES.map((x) => <label key={x} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={f.facilities.includes(x)} onChange={(e) => setF({ ...f, facilities: e.target.checked ? [...f.facilities, x] : f.facilities.filter((y) => y !== x) })} />{x}</label>)}</div></fieldset>
        </div>
      </Card>
      <Card title="Admissions, status and home page">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-600">Listing status<select className={`${input} mt-1`} value={f.status} onChange={set('status')}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="text-sm text-slate-600">Verification level<select className={`${input} mt-1`} value={f.verificationLevel} onChange={set('verificationLevel')}><option>none</option><option>contact</option><option>official</option></select></label>
          <label className="text-sm text-slate-600 sm:col-span-2">Note to owner<input className={`${input} mt-1`} value={f.reviewNote} onChange={set('reviewNote')} /></label>
          {([['admissionsOpen', 'Admissions open'], ['hostel', 'Hostel available'], ['verified', 'Verified badge'], ['partner', 'Featured on home page'], ['pinRecommended', 'Pinned in Recommended'], ['isMainCampus', 'Main campus']] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f[k]} onChange={tick(k)} />{l}</label>)}
        </div>
        <div className="mt-4 flex gap-2"><button className={btnPrimary} onClick={save}>{id ? 'Save changes' : 'Create school'}</button>{id && <button className={btn} onClick={del}>Delete school</button>}</div>
      </Card>
      {id ? <Card title="Photos"><PhotoManager schoolId={id} base="/admin" /></Card> : <p className="text-sm text-slate-500">Save the school first, then add photos.</p>}
    </div>
  )
}
