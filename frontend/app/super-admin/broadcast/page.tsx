'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { btnPrimary, Card, PageHeader } from '@/components/admin/ui'

export default function SuperAdminBroadcastPage() {
  const [settings, setSettings] = useState({
    batch_size: 15,
    batch_delay_minutes: 5,
    daily_limit: 300,
    max_retries: 3,
    daily_sent_count: 0,
  })
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [form, setForm] = useState({
    title: '',
    subject: '',
    body_html: '',
    start_now: true,
  })
  const [msg, setMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function loadAll() {
    try {
      const [sRes, cRes] = await Promise.all([
        api<any>('/super-admin/broadcasts/settings'),
        api<any>('/super-admin/broadcasts/campaigns'),
      ])
      if (sRes?.data) setSettings((prev) => ({ ...prev, ...sRes.data }))
      if (Array.isArray(cRes?.data)) setCampaigns(cRes.data)
    } catch {}
  }

  useEffect(() => {
    loadAll()
  }, [])

  async function saveRateSettings(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api('/super-admin/broadcasts/settings', 'PATCH', {
        batch_size: Number(settings.batch_size) || 15,
        batch_delay_minutes: Number(settings.batch_delay_minutes) || 5,
        daily_limit: Number(settings.daily_limit) || 300,
      })
      setMsg(`Broadcast rate saved: ${settings.batch_size} emails every ${settings.batch_delay_minutes} minutes.`)
      loadAll()
    } catch (err: any) {
      setMsg(err?.message || 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await api('/super-admin/broadcasts/campaigns', 'POST', {
        title: form.title,
        subject: form.subject || form.title,
        body_html: `<p>${form.body_html.replace(/\n/g, '<br/>')}</p>`,
        body_text: form.body_html,
        batch_size: Number(settings.batch_size) || 15,
        batch_delay_minutes: Number(settings.batch_delay_minutes) || 5,
        start_now: form.start_now,
      })
      setMsg(`Broadcast campaign queued (${settings.batch_size} emails / ${settings.batch_delay_minutes} min).`)
      setForm({ title: '', subject: '', body_html: '', start_now: true })
      loadAll()
    } catch (err: any) {
      setMsg(err?.message || 'Failed to create broadcast campaign')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="School Profile Owner Campaigns & Rate Limiter"
        subtitle="Send announcements to verified School Profile Owners with configurable batch throttling (default: 15 emails every 5 minutes)."
      />

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
          {msg}
        </div>
      )}

      <Card title="Broadcast Batch & Time Settings">
        <form onSubmit={saveRateSettings} className="grid gap-4 sm:grid-cols-4 items-end text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Emails Per Batch</label>
            <input
              type="number"
              min={1}
              max={200}
              value={settings.batch_size}
              onChange={(e) => setSettings({ ...settings, batch_size: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-navy"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Wait Interval (Minutes)</label>
            <input
              type="number"
              min={1}
              max={1440}
              value={settings.batch_delay_minutes}
              onChange={(e) => setSettings({ ...settings, batch_delay_minutes: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-navy"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">24h Daily Cap</label>
            <input
              type="number"
              min={1}
              max={10000}
              value={settings.daily_limit}
              onChange={(e) => setSettings({ ...settings, daily_limit: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-navy"
            />
          </div>
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? 'Saving...' : 'Save Rate Settings'}
          </button>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Compose Email Broadcast">
          <form onSubmit={handleSend} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Campaign Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Admissions 2027-28 Partner Update"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Subject</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Subject line..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Message Body</label>
              <textarea
                rows={5}
                required
                value={form.body_html}
                onChange={(e) => setForm({ ...form, body_html: e.target.value })}
                placeholder="Write the email content for school owners..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-navy"
              />
            </div>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? 'Dispatching...' : `Start Broadcast (${settings.batch_size} / ${settings.batch_delay_minutes} min)`}
            </button>
          </form>
        </Card>

        <Card title={`Recent Campaigns (${campaigns.length})`}>
          <div className="space-y-3 text-xs">
            {campaigns.length === 0 ? (
              <p className="text-slate-400">No broadcast campaigns sent yet.</p>
            ) : (
              campaigns.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{c.title}</span>
                    <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-blue-100 text-blue-800">{c.status}</span>
                  </div>
                  <div className="mt-1 text-slate-600">
                    {c.sent_count}/{c.total_recipients} sent · {c.failed_count} failed · {c.batch_size} emails / {c.batch_delay_minutes} min
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
