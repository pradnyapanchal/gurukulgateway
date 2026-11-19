'use client'
import Link from 'next/link'
import { Badge, Card, PageHeader, State, Table, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

type Row = { id: string; action: string; targetId: string; meta: { reason?: string; ua?: string } | null; ip: string | null; createdAt: string; actor: { email: string } | null }
type Sec = { recent: Row[]; failedLast24h: number; lockedNow: string[]; idleMinutes: number; limits: { perAccount: number; perIp: number; windowMinutes: number }; captchaRequired: boolean; emailCodeEnabled: boolean; signInAlertEmailEnabled?: boolean; activeSessions: number }
const LABEL: Record<string, string> = { 'sa.login.ok': 'Signed in', 'sa.login.fail': 'Wrong password', 'sa.login.captcha': 'Wrong image code', 'sa.login.locked': 'Account locked', 'sa.password.change': 'Password changed', 'sa.email.change': 'E-mail changed', 'sa.sessions.revoke_all': 'Signed out everywhere', 'sa.settings.update': 'Protection changed' }
const tone = (a: string) => (a === 'sa.login.ok' ? 'approved' : a.includes('fail') || a.includes('locked') || a.includes('captcha') ? 'rejected' : 'pending')

export default function Security() {
  const { data, error, loading } = useLoad(() => api<{ data: Sec }>('/super-admin/security'), [], 30000)
  const s = data?.data
  const tile = (label: string, value: string | number, bad = false) => <div className="rounded-xl border border-(--ad-line) bg-white p-4"><p className="text-xs text-(--ad-muted)">{label}</p><p className={`mt-1 text-2xl font-bold ${bad ? 'text-rose-600' : ''}`}>{value}</p></div>
  return (
    <div className="space-y-5">
      <PageHeader title="Security" subtitle="Recent sign-ins and protection status." actions={<Link href="/super-admin/account" className="text-sm font-semibold text-(--ad-primary)">Change protection →</Link>} />
      <State loading={loading && !data} error={error}>
        {s && <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tile('Failed sign-ins (24 h)', s.failedLast24h, s.failedLast24h > 10)}
            {tile('Locked right now', s.lockedNow.length, s.lockedNow.length > 0)}
            {tile('Active sessions', s.activeSessions)}
            {tile('Inactivity sign-out', `${s.idleMinutes} min`)}
          </div>
          <Card title="Protection">
            <p className="text-sm text-(--ad-muted)">Image code: <b>{s.captchaRequired ? 'on' : 'off'}</b> · E-mail code: <b>{s.emailCodeEnabled ? 'on' : 'off'}</b> · Login alert emails: <b>{s.signInAlertEmailEnabled ? 'on' : 'off'}</b> · Lock after {s.limits.perAccount} wrong passwords per account or {s.limits.perIp} failed attempts per IP, for {s.limits.windowMinutes} minutes.</p>
          </Card>
          <Card title="Recent activity">
            <Table head={['When', 'Event', 'Account', 'IP', 'Device']}>
              {s.recent.map((r) => (
                <tr key={r.id}><td className="whitespace-nowrap">{new Date(r.createdAt).toLocaleString('en-IN')}</td><td><Badge value={tone(r.action)} /> <span className="ml-1">{LABEL[r.action] ?? r.action}</span></td>
                  <td>{r.actor?.email ?? r.targetId}</td><td>{r.ip ?? '-'}</td><td className="max-w-xs truncate text-(--ad-muted)">{r.meta?.ua ?? ''}</td></tr>
              ))}
            </Table>
          </Card>
        </>}
      </State>
    </div>
  )
}
