'use client'
import Link from 'next/link'
import { useState, type ComponentType } from 'react'
import { IconArrow, IconCheck, IconClipboard, IconClock, IconSchool, IconUsers } from '@/components/admin/icons'
import { Badge, LiveBadge, State, Table, useLoad } from '@/components/admin/ui'
import { api, type Stats } from '@/lib/admin-api'

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

/** Tiny line chart from real numbers. */
function Sparkline({ values, color }: Readonly<{ values: number[]; color: string }>) {
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${34 - (v / max) * 30}`).join(' ')
  return <svg viewBox="0 0 100 38" className="h-10 w-28" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
}

function StatCard({ label, value, hint, Icon, tint, color, trend }: Readonly<{ label: string; value: number; hint: string; Icon: ComponentType<{ className?: string }>; tint: string; color: string; trend: number[] }>) {
  return (
    <div className={`ad-lift bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) ${tint} p-5`}>
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium" style={{ color }}>{label}</p>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/80" style={{ color }}><Icon className="h-5 w-5" /></span>
      </div>
      <p className="mt-1 text-4xl font-bold tracking-tight text-(--ad-ink)">{value.toLocaleString('en-IN')}</p>
      <div className="mt-1 flex items-end justify-between"><p className="text-xs text-(--ad-muted)">{hint}</p><Sparkline values={trend} color={color} /></div>
    </div>
  )
}

/** Ring chart of registration statuses. */
function Donut({ parts }: Readonly<{ parts: Array<{ label: string; value: number; color: string }> }>) {
  const total = parts.reduce((n, p) => n + p.value, 0)
  const r = 42, c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="h-36 w-36 -rotate-90" role="img" aria-label="Registrations by status">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#eef2fa" strokeWidth="12" />
        {total > 0 && parts.map((p) => { const len = (p.value / total) * c; const el = <circle key={p.label} cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="12" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />; offset += len; return el })}
        <text x="50" y="50" transform="rotate(90 50 50)" textAnchor="middle" dominantBaseline="central" className="fill-(--ad-ink) text-[18px] font-bold">{total}</text>
      </svg>
      <ul className="space-y-1.5 text-sm">{parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} /><span className="text-(--ad-muted)">{p.label}</span><b className="ml-auto pl-4">{p.value}</b></li>)}</ul>
    </div>
  )
}

function Bars({ days, a, b }: Readonly<{ days: string[]; a: number[]; b: number[] }>) {
  const max = Math.max(...a, ...b, 1)
  return (
    <div>
      <div className="flex h-40 items-end gap-3">
        {days.map((d, i) => (
          <div key={d} className="flex flex-1 items-end justify-center gap-1" title={`${fmt(d)}: ${a[i]} users, ${b[i]} registrations`}>
            <span className="w-3 rounded-t-md bg-(--ad-primary)" style={{ height: `${Math.max(((a[i] ?? 0) / max) * 100, 3)}%` }} />
            <span className="w-3 rounded-t-md bg-[#a9c4ff]" style={{ height: `${Math.max(((b[i] ?? 0) / max) * 100, 3)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 text-[0.7rem] text-(--ad-muted)">{days.map((d) => <span key={d} className="flex-1 text-center">{new Date(d).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })}</span>)}</div>
      <div className="mt-3 flex gap-4 text-xs text-(--ad-muted)"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-(--ad-primary)" />New users</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-[#a9c4ff]" />School registrations</span></div>
    </div>
  )
}

function Calendar() {
  const now = new Date(); const y = now.getFullYear(); const m = now.getMonth()
  const first = new Date(y, m, 1).getDay(); const count = new Date(y, m + 1, 0).getDate()
  const cells = [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  return (
    <div>
      <p className="mb-3 text-center font-semibold">{now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="pb-1 font-semibold text-(--ad-muted)">{d}</span>)}
        {cells.map((d, i) => <span key={i} className={`mx-auto grid h-8 w-8 place-items-center rounded-full ${d === now.getDate() ? 'bg-(--ad-primary) font-bold text-white shadow-md' : 'text-(--ad-ink)'}`}>{d}</span>)}
      </div>
    </div>
  )
}

const Panel = ({ title, link, children }: Readonly<{ title: string; link?: [string, string]; children: React.ReactNode }>) => (
  <section className="bg-(--ad-card) border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) p-5">
    <div className="mb-4 flex items-center justify-between"><h2 className="text-[0.95rem] font-semibold">{title}</h2>{link && <Link href={link[1]} className="text-xs font-semibold text-(--ad-primary)">{link[0]}</Link>}</div>
    {children}
  </section>
)

type Overview = { counts: { total: number; live: number; waiting: number; hidden: number; archived: number }; byState: Array<{ state: string; total: number; live: number }>; byCity: Array<{ state: string; city: string; total: number; live: number }> }

function SchoolCounts() {
  const { data, error, loading } = useLoad(() => api<{ data: Overview }>('/super-admin/overview').then((r) => r.data), [], 30_000)
  const [view, setView] = useState<'state' | 'city'>('state'); const [open, setOpen] = useState<string | null>(null)
  const c = data?.counts
  const tiles: Array<[string, number | undefined, string, string]> = [
    ['Total schools', c?.total, 'text-(--ad-ink)', 'Everything, including hidden and archived'], ['Live', c?.live, 'text-emerald-700', 'Visible to parents'],
    ['Waiting for approval', c?.waiting, 'text-amber-700', 'Pending or info requested'], ['Hidden or archived', c?.hidden, 'text-slate-600', `${c?.archived ?? 0} archived`]]
  return (
    <State loading={loading && !data} error={error}>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map(([label, n, tone, hint]) => <Link key={label} href="/super-admin/schools" className="ad-lift rounded-2xl border border-(--ad-line) bg-white px-5 py-4 shadow-(--ad-shadow)"><p className="text-sm font-medium text-(--ad-muted)">{label}</p><p className={`mt-1 text-3xl font-bold ${tone}`}>{(n ?? 0).toLocaleString('en-IN')}</p><p className="text-xs text-(--ad-muted)">{hint}</p></Link>)}
      </div>
      <Panel title="Schools by state and city">
        <div className="mb-3 flex gap-2">{(['state', 'city'] as const).map((v) => <button key={v} onClick={() => setView(v)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${view === v ? 'bg-(--ad-primary) text-white' : 'border border-(--ad-line) text-(--ad-muted)'}`}>By {v}</button>)}</div>
        <div className="max-h-80 overflow-y-auto">
          {view === 'state' ? (
            <Table head={['State', 'Total', 'Live']}>{data?.byState.map((r) => <tr key={r.state} className="cursor-pointer" onClick={() => { setOpen(open === r.state ? null : r.state); }}><td className="font-medium">{r.state}</td><td>{r.total}</td><td>{r.live}</td></tr>)}</Table>
          ) : (
            <Table head={['City', 'State', 'Total', 'Live']}>{data?.byCity.filter((r) => !open || r.state === open).map((r) => <tr key={`${r.state}-${r.city}`}><td className="font-medium">{r.city}</td><td>{r.state}</td><td>{r.total}</td><td>{r.live}</td></tr>)}</Table>
          )}
        </div>
        {view === 'city' && open && <button className="mt-2 text-xs font-semibold text-(--ad-primary)" onClick={() => setOpen(null)}>Showing {open} only. Show all cities</button>}
      </Panel>
    </State>
  )
}

export default function Dashboard() {
  const { data: s, error, loading, updatedAt } = useLoad(() => api<{ data: Stats }>('/admin/stats').then((r) => r.data), [], 10_000)
  const t = s?.trend
  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-xl font-bold">Dashboard</h1><LiveBadge at={updatedAt} /></div>
      <State loading={loading} error={error}>
        {s && t && (
          <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
            <div className="min-w-0 space-y-5">
              <section className="bg-[radial-gradient(120%_140%_at_100%_0%,#dbe8ff_0%,#eef4ff_45%,#f8faff_100%)] border border-(--ad-line) rounded-(--ad-radius) shadow-(--ad-shadow) relative overflow-hidden p-6 md:p-8">
                <p className="text-2xl font-bold md:text-3xl">{greeting()}! 👋</p>
                <p className="mt-1 text-(--ad-muted)">Keep the platform trusted and up to date.</p>
                <p className="mt-4 max-w-md text-[0.95rem]">You have <b className="text-(--ad-primary)">{s.pendingRegistrations} school registration{s.pendingRegistrations === 1 ? '' : 's'}</b> waiting for review.</p>
                <Link href="/super-admin/school-registrations" className="bg-linear-to-br from-[#2f6bff] to-[#1f4fd8] shadow-[0_8px_20px_rgba(37,99,235,0.3)] mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white">Review registrations <IconArrow className="h-4 w-4" /></Link>
                <IconSchool className="pointer-events-none absolute -bottom-6 right-6 hidden h-44 w-44 text-(--ad-primary)/10 md:block" />
              </section>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {([['School submissions', s.pendingSubmissions ?? 0, '/super-admin/submissions', 'waiting for review'], ['Photos', s.pendingPhotos ?? 0, '/super-admin/photos', 'waiting for approval'], ['Parent enquiries', s.newEnquiries ?? 0, '/super-admin/enquiries', 'new']] as const).map(([label, n, href, hint]) => (
                  <Link key={href} href={href} className="ad-lift flex items-center justify-between rounded-2xl border border-(--ad-line) bg-white px-5 py-4 shadow-(--ad-shadow)">
                    <span><span className="block text-sm font-medium text-(--ad-muted)">{label}</span><span className="text-xs text-(--ad-muted)">{hint}</span></span>
                    <span className={`grid h-11 min-w-11 place-items-center rounded-xl px-2 text-xl font-bold ${n > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{n}</span>
                  </Link>
                ))}
              </div>

              <SchoolCounts />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                <StatCard label="Total users" value={s.users} hint="Last 7 days" Icon={IconUsers} tint="bg-linear-to-br from-[#f2f7ff] to-[#e6efff]" color="#2563eb" trend={t.users} />
                <StatCard label="Total schools" value={s.schools} hint="Listed on the platform" Icon={IconSchool} tint="bg-linear-to-br from-[#f1fbf7] to-[#e2f6ee]" color="#16a37f" trend={t.registrations} />
                <StatCard label="Pending registrations" value={s.pendingRegistrations} hint="Need your decision" Icon={IconClock} tint="bg-linear-to-br from-[#fffaf0] to-[#fdf0d6]" color="#e59a1a" trend={t.registrations} />
                <StatCard label="Approved schools" value={s.approvedSchools} hint="Visible to parents" Icon={IconCheck} tint="bg-linear-to-br from-[#f7f4ff] to-[#ece6ff]" color="#7c5cf0" trend={t.registrations} />
              </div>

              <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
                <Panel title="Registrations by status">
                  <Donut parts={[
                    { label: 'Pending', value: s.pendingRegistrations, color: '#e59a1a' }, { label: 'Approved', value: s.approvedRegistrations, color: '#16a37f' },
                    { label: 'Rejected', value: s.rejectedRegistrations, color: '#e5484d' }, { label: 'Suspended', value: s.suspendedRegistrations, color: '#94a3b8' },
                  ]} />
                </Panel>
                <Panel title="Sign-ups, last 7 days"><Bars days={t.days} a={t.users} b={t.registrations} /></Panel>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title="Recent user registrations" link={['View all', '/super-admin/users']}>
                  <State loading={false} error={null} empty={s.recentUsers.length === 0}>
                    <Table head={['Name', 'Role', 'Joined']}>{s.recentUsers.map((u) => <tr key={u.id}><td className="px-3 py-2.5 font-medium">{u.firstName} {u.lastName}</td><td className="px-3 py-2.5 text-(--ad-muted)">{u.role.replace('_', ' ')}</td><td className="px-3 py-2.5 text-(--ad-muted)">{fmt(u.createdAt)}</td></tr>)}</Table>
                  </State>
                </Panel>
                <Panel title="Recent school registration requests" link={['View all', '/super-admin/school-registrations']}>
                  <State loading={false} error={null} empty={s.recentRegistrations.length === 0}>
                    <Table head={['School', 'City', 'Status']}>{s.recentRegistrations.map((r) => <tr key={r.id}><td className="px-3 py-2.5 font-medium">{r.schoolName}</td><td className="px-3 py-2.5 text-(--ad-muted)">{r.city}</td><td className="px-3 py-2.5"><Badge value={r.status} /></td></tr>)}</Table>
                  </State>
                </Panel>
              </div>
            </div>

            <aside className="space-y-5">
              <Panel title="Calendar"><Calendar /></Panel>
              <Panel title="Quick links">
                <div className="grid gap-2">
                  {([['Users and parents', '/super-admin/users', IconUsers], ['Schools', '/super-admin/schools', IconSchool], ['Registration approvals', '/super-admin/school-registrations', IconClipboard]] as const).map(([label, href, Icon]) => (
                    <Link key={href} href={href} className="flex items-center gap-3 rounded-xl border border-(--ad-line) px-3 py-2.5 text-sm font-medium transition hover:border-(--ad-primary) hover:bg-(--ad-primary-soft)"><Icon className="h-5 w-5 text-(--ad-primary)" />{label}<IconArrow className="ml-auto h-4 w-4 text-(--ad-muted)" /></Link>
                  ))}
                </div>
              </Panel>
            </aside>
          </div>
        )}
      </State>
    </div>
  )
}
