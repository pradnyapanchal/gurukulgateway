'use client'
import { useState, useCallback, useEffect, type SyntheticEvent } from 'react'
import { btn, btnDanger, btnPrimary, Card, input, PageHeader, State, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import type { SaUser } from '@/components/super-admin/Shell'

type SessionRow = { id: string; ip: string | null; userAgent: string | null; createdAt: string; lastSeenAt: string; current: boolean }
type Cfg = { captchaRequired: boolean; emailCodeEnabled: boolean; signInAlertEmailEnabled?: boolean; mailConfigured: boolean }
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const msgOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong')

function Note({ m }: Readonly<{ m: { ok: boolean; text: string } | null }>) {
  return m ? <p className={`rounded-lg p-3 text-sm ${m.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`} role="status">{m.text}</p> : null
}

function CaptchaField({ onId }: Readonly<{ onId: (id: string) => void }>) {
  const [img, setImg] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const load = useCallback(() => {
    setLoading(true)
    api<{ data: { id: string; image: string } }>('/super-admin/captcha')
      .then((r) => {
        setImg(r.data.image)
        onId(r.data.id)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [onId])
  useEffect(() => { load() }, [load])
  return (
    <div className="w-full space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-(--ad-ink)">Security verification code</label>
        <button
          type="button"
          onClick={load}
          aria-label="New image code"
          className="text-xs font-semibold text-(--ad-primary) hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span className={loading ? 'animate-spin inline-block' : ''}>↻</span>
          <span>Refresh code</span>
        </button>
      </div>
      <div className="relative h-11 w-full overflow-hidden rounded-xl border border-(--ad-line) bg-white">
        {img && !loading ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={img}
            alt="Image code"
            style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }}
            className="h-full w-full object-fill block m-0 p-0"
          />
        ) : (
          <div className="h-full w-full animate-pulse bg-slate-100 flex items-center justify-center text-xs text-(--ad-muted)">
            Generating code...
          </div>
        )}
      </div>
    </div>
  )
}

function PasswordCard({ captchaOn }: Readonly<{ captchaOn: boolean }>) {
  const [cid, setCid] = useState(''); const [m, setM] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false); const [k, setK] = useState(0)
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); setM(null)
    if (f.get('newPassword') !== f.get('again')) { setM({ ok: false, text: 'The two new passwords are different.' }); return }
    setBusy(true)
    try {
      const r = await api<{ data: { signedOutOthers: number } }>('/super-admin/account/password', 'POST', { currentPassword: f.get('currentPassword'), newPassword: f.get('newPassword'), captchaId: cid, captchaAnswer: f.get('captcha') })
      setM({ ok: true, text: `Password changed. ${r.data.signedOutOthers} other session(s) were signed out.` }); form.reset()
    } catch (err) { setM({ ok: false, text: msgOf(err) }) } finally { setBusy(false); setK((x) => x + 1) }
  }
  return (
    <Card title="Change password">
      <form onSubmit={submit} className="max-w-md space-y-3" autoComplete="off">
        <input name="currentPassword" type="password" required autoComplete="current-password" placeholder="Current password" className={input} />
        <input name="newPassword" type="password" required minLength={12} autoComplete="new-password" placeholder="New password" className={input} />
        <input name="again" type="password" required minLength={12} autoComplete="new-password" placeholder="New password again" className={input} />
        <p className="text-xs text-(--ad-muted)">At least 12 characters with upper-case, lower-case, a number and a symbol. Changing it signs out every other browser.</p>
        {captchaOn && <><CaptchaField key={k} onId={setCid} /><input name="captcha" required autoComplete="off" autoCapitalize="characters" placeholder="Type the letters you see" className={`${input} uppercase tracking-widest`} /></>}
        <Note m={m} />
        <button className={btnPrimary} disabled={busy}>{busy ? 'Saving' : 'Change password'}</button>
      </form>
    </Card>
  )
}

function EmailCard({ me, onDone }: Readonly<{ me: SaUser; onDone: () => void }>) {
  const [stage, setStage] = useState<'ask' | 'code'>('ask'); const [newEmail, setNewEmail] = useState(''); const [currentPw, setCurrentPw] = useState(''); const [m, setM] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false)
  async function ask(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setM(null); setBusy(true)
    const em = String(f.get('newEmail') || '').trim().toLowerCase()
    const pw = String(f.get('currentPassword') || '')
    try { await api('/super-admin/account/email/request', 'POST', { currentPassword: pw, newEmail: em }); setNewEmail(em); setCurrentPw(pw); setStage('code'); setM({ ok: true, text: `We sent a 6-digit verification code to ${em}. Check your email inbox.` }) } catch (err) { setM({ ok: false, text: msgOf(err) }) } finally { setBusy(false) }
  }
  async function resend() {
    if (!newEmail || !currentPw || busy) return
    setM(null); setBusy(true)
    try { await api('/super-admin/account/email/request', 'POST', { currentPassword: currentPw, newEmail }); setM({ ok: true, text: `A new 6-digit verification code was sent to ${newEmail}.` }) } catch (err) { setM({ ok: false, text: msgOf(err) }) } finally { setBusy(false) }
  }
  async function confirm(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setM(null); setBusy(true)
    try { await api('/super-admin/account/email/confirm', 'POST', { newEmail, code: f.get('code') }); setStage('ask'); setCurrentPw(''); setNewEmail(''); setM({ ok: true, text: 'E-mail verified and updated.' }); onDone() } catch (err) { setM({ ok: false, text: msgOf(err) }) } finally { setBusy(false) }
  }
  return (
    <Card title="Change e-mail (OTP Verified)">
      <p className="mb-3 text-sm text-(--ad-muted)">Current e-mail: <b className="text-(--ad-ink)">{me.email}</b></p>
      {stage === 'ask' ? (
        <form onSubmit={ask} className="max-w-md space-y-3" autoComplete="off">
          <input name="newEmail" type="email" required placeholder="New e-mail" className={input} />
          <input name="currentPassword" type="password" required autoComplete="current-password" placeholder="Current password" className={input} />
          <Note m={m} /><button className={btnPrimary} disabled={busy}>{busy ? 'Sending...' : 'Send code to new e-mail'}</button>
        </form>
      ) : (
        <form onSubmit={confirm} className="max-w-md space-y-3">
          <p className="text-xs text-(--ad-muted)">Enter the 6-digit code sent to <b>{newEmail}</b></p>
          <input name="code" inputMode="numeric" maxLength={6} required placeholder="6-digit code" className={`${input} tracking-[0.3em]`} />
          <Note m={m} />
          <div className="flex flex-wrap gap-2">
            <button className={btnPrimary} disabled={busy}>{busy ? 'Verifying...' : 'Confirm new e-mail'}</button>
            <button type="button" className={btn} disabled={busy} onClick={resend}>Resend code</button>
            <button type="button" className={btn} onClick={() => setStage('ask')}>Back</button>
          </div>
        </form>
      )}
    </Card>
  )
}

function SecurityCard({ cfg, reload }: Readonly<{ cfg: Cfg; reload: () => void }>) {
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null)
  async function toggle(key: 'captchaRequired' | 'emailCodeEnabled' | 'signInAlertEmailEnabled', value: boolean) {
    const pw = window.prompt('Enter your current password to change this setting')
    if (!pw) return
    setM(null)
    try { await api('/super-admin/account/settings', 'PUT', { currentPassword: pw, [key]: value }); reload() } catch (err) { setM({ ok: false, text: msgOf(err) }) }
  }
  const row = (title: string, text: string, on: boolean, key: 'captchaRequired' | 'emailCodeEnabled' | 'signInAlertEmailEnabled') => (
    <div className="flex items-start justify-between gap-4 border-b border-(--ad-line) py-3 last:border-0">
      <div><p className="font-semibold">{title}</p><p className="text-sm text-(--ad-muted)">{text}</p></div>
      <button className={on ? btnDanger : btnPrimary} onClick={() => toggle(key, !on)}>{on ? 'Turn off' : 'Turn on'}</button>
    </div>
  )
  return (
    <Card title="Sign-in protection">
      {row('Image code (captcha)', cfg.captchaRequired ? 'On: the letters image is needed to sign in and to change the password.' : 'Off: only e-mail and password are asked. Not recommended.', cfg.captchaRequired, 'captchaRequired')}
      {row('E-mail code at sign-in', cfg.emailCodeEnabled ? 'On: a 6-digit code is e-mailed after the password.' : cfg.mailConfigured ? 'Off: turn on to ask for a one-time e-mail code after the password.' : 'E-mail delivery is not set up on the server yet.', cfg.emailCodeEnabled, 'emailCodeEnabled')}
      {row('Sign-in notification emails', cfg.signInAlertEmailEnabled ? 'On: sends "new super-admin sign-in" email alert on every login.' : 'Off: login alert emails are disabled.', Boolean(cfg.signInAlertEmailEnabled), 'signInAlertEmailEnabled')}
      <div className="mt-2"><Note m={m} /></div>
    </Card>
  )
}

export default function Account() {
  const me = useLoad(() => api<{ data: SaUser }>('/super-admin/me'), [])
  const cfg = useLoad(() => api<{ data: Cfg }>('/super-admin/account/settings'), [])
  const sess = useLoad(() => api<{ data: SessionRow[] }>('/super-admin/sessions'), [])
  async function revoke(id: string) { await api(`/super-admin/sessions/${id}`, 'DELETE').catch(() => null); sess.reload() }
  async function all() {
    if (!confirm('Sign out of every browser, including this one?')) return
    await api('/super-admin/sessions/revoke-all', 'POST').catch(() => null)
    window.location.replace('/super-admin/login')
  }
  return (
    <div className="space-y-5">
      <PageHeader title="My account" subtitle="Your e-mail, password, sign-in protection and the browsers that are signed in." />
      <State loading={!me.data || !cfg.data} error={me.error ?? cfg.error}>
        {me.data && cfg.data && (
          <div className="grid gap-5 xl:grid-cols-2">
            <PasswordCard captchaOn={cfg.data.data.captchaRequired} />
            <EmailCard me={me.data.data} onDone={me.reload} />
            <SecurityCard cfg={cfg.data.data} reload={cfg.reload} />
            <Card title="Signed-in browsers" action={<button className={btnDanger} onClick={all}>Sign out everywhere</button>}>
              <State loading={sess.loading && !sess.data} error={sess.error}>
                <ul className="divide-y divide-(--ad-line)">
                  {sess.data?.data.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0"><p className="truncate font-medium">{s.userAgent ?? 'Unknown device'}{s.current && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">This browser</span>}</p>
                        <p className="text-xs text-(--ad-muted)">IP {s.ip ?? '-'} · signed in {when(s.createdAt)} · last active {when(s.lastSeenAt)}</p></div>
                      {!s.current && <button className={btn} onClick={() => revoke(s.id)}>Sign out</button>}
                    </li>
                  ))}
                </ul>
              </State>
            </Card>
          </div>
        )}
      </State>
    </div>
  )
}
