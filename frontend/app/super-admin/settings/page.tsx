'use client'

import { useEffect, useState } from 'react'
import { btnPrimary, Card, input, PageHeader, State, useLoad } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import {
  getContentLimits,
  getFooterContact,
  saveContentLimits,
  saveFooterContact,
  type ContentLimitsConfig,
  type FooterContact,
} from '@/lib/site-settings-store'

type Row = { key: string; note: string; value: string; choices: string[] | null }
type Res = { data: { settings: Row[]; storage: string } }
type ViewSettingsData = {
  limit: number
  defaultLimit: number
  minLimit: number
  maxLimit: number
  updatedAt: string | null
  todayUniqueViews?: number
}
type ViewSettingsRes = { data: ViewSettingsData }
const LABELS: Record<string, string> = {
  max_schools_per_owner: 'Schools per owner',
  max_photos_per_school: 'Photos per school',
  view_ip_daily_limit: 'Daily view IP limit (per school)',
  maintenance_banner: 'Site-wide banner',
  feature_reviews: 'Parent reviews',
  image_optimize: 'Optimise new photos',
}

export default function Settings() {
  const { data, error, loading, reload } = useLoad(() => api<Res>('/super-admin/settings'), [])
  const [vals, setVals] = useState<Record<string, string>>({})
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null)

  // Footer & Content Settings
  const [footer, setFooter] = useState<FooterContact | null>(null)
  const [limits, setLimits] = useState<ContentLimitsConfig | null>(null)
  const [footerMsg, setFooterMsg] = useState('')

  // View Tracking Daily IP Limit (live DB setting, 1..1000, instant without restart)
  const [viewCfg, setViewCfg] = useState<ViewSettingsData | null>(null)
  const [viewLimitInput, setViewLimitInput] = useState<string>('20')
  const [viewSaving, setViewSaving] = useState(false)
  const [viewMsg, setViewMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function loadViewSettings() {
    try {
      const res = await api<ViewSettingsRes>('/super-admin/view-settings')
      if (res?.data) {
        setViewCfg(res.data)
        setViewLimitInput(String(res.data.limit))
      }
    } catch {
      // Fall back silently if endpoint not yet migrated
    }
  }

  useEffect(() => {
    if (data) setVals(Object.fromEntries(data.data.settings.map((r) => [r.key, r.value])))
    setFooter(getFooterContact())
    setLimits(getContentLimits())
  }, [data])

  useEffect(() => {
    loadViewSettings()
  }, [])

  async function saveViewLimit() {
    setViewMsg(null)
    const trimmed = viewLimitInput.trim()
    if (!/^\d+$/.test(trimmed)) {
      setViewMsg({ ok: false, text: 'Enter a whole number between 1 and 1000.' })
      return
    }
    const parsed = Number(trimmed)
    if (parsed < 1 || parsed > 1000) {
      setViewMsg({ ok: false, text: 'Daily IP limit must be between 1 and 1000.' })
      return
    }
    setViewSaving(true)
    try {
      const res = await api<ViewSettingsRes>('/super-admin/view-settings', 'PUT', { limit: parsed })
      if (res?.data) {
        setViewCfg(res.data)
        setViewLimitInput(String(res.data.limit))
      }
      setViewMsg({ ok: true, text: `Daily IP limit updated to ${parsed} (active immediately, no restart needed).` })
      reload()
    } catch (e) {
      setViewMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not update daily IP limit.' })
    } finally {
      setViewSaving(false)
    }
  }

  async function save() {
    setM(null)
    try {
      await api('/super-admin/settings', 'PUT', { values: vals })
      setM({ ok: true, text: 'System settings saved.' })
      reload()
      loadViewSettings()
    } catch (e) {
      setM({ ok: false, text: e instanceof Error ? e.message : 'Failed' })
    }
  }

  function saveFooterAndLimits() {
    if (!footer || !limits) return
    saveFooterContact(footer)
    saveContentLimits(limits)
    setFooterMsg('Footer contact details, socials and limits saved successfully!')
    setTimeout(() => setFooterMsg(''), 3500)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Site Settings & Footer"
        subtitle="Manage official footer contact information, social links, homepage limits, view tracking caps, and system controls."
      />

      {/* View Tracking & Daily IP Limit Control */}
      <Card
        title="View Tracking & Daily IP Limit"
        action={
          <button
            type="button"
            disabled={viewSaving}
            className={btnPrimary}
            onClick={saveViewLimit}
          >
            {viewSaving ? 'Saving...' : 'Save IP Limit'}
          </button>
        }
      >
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Current Daily IP Limit</div>
            <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#0e1f4d]">
              {viewCfg ? viewCfg.limit : 20}
              <span className="ml-1.5 text-xs font-medium text-slate-500">views / IP / school / day</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Each browser (<code className="font-mono">vid</code> cookie) counts at most 1 view/school/day.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Last Updated</div>
            <div className="mt-1 text-sm font-bold text-[#0e1f4d]">
              {viewCfg?.updatedAt
                ? new Date(viewCfg.updatedAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })
                : 'Default (20) — not customized yet'}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Today&apos;s counted unique views:{' '}
              <b className="tabular-nums text-slate-700">{viewCfg?.todayUniqueViews ?? 0}</b>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <label htmlFor="gg-view-ip-limit" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Set Daily IP Limit (1 – 1000)
            </label>
            <input
              id="gg-view-ip-limit"
              type="number"
              min={1}
              max={1000}
              step={1}
              className={`${input} mt-1.5 tabular-nums`}
              value={viewLimitInput}
              onChange={(e) => setViewLimitInput(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { val: '1', label: '1 (Strict)' },
                { val: '5', label: '5 (Balanced)' },
                { val: '20', label: '20 (Default)' },
                { val: '50', label: '50 (Campus)' },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => setViewLimitInput(preset.val)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                    viewLimitInput === preset.val
                      ? 'border-[#1d4ed8] bg-blue-50 text-[#1d4ed8]'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          IP addresses are HMAC-hashed (never stored in plaintext). Bots and owner/admin previews are excluded automatically. Changes take effect immediately with zero server restart.
        </p>

        {viewMsg && (
          <p
            className={`mt-3 rounded-lg p-3 text-sm font-medium ${
              viewMsg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
            }`}
            role="status"
          >
            {viewMsg.text}
          </p>
        )}
      </Card>

      {/* Footer, Contact & Social Links */}
      {footer && limits && (
        <Card
          title="Footer & Contact Information"
          action={
            <button className={btnPrimary} onClick={saveFooterAndLimits}>
              Save Footer & Info
            </button>
          }
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Official Helpline Phone</label>
              <input
                className={`${input} mt-1`}
                value={footer.phone}
                onChange={(e) => setFooter({ ...footer, phone: e.target.value })}
                placeholder="+91 8828912891"
              />
              <p className="mt-1 text-xs text-slate-500">Displayed in footer, counselling headers, and direct calls.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Support Email Address</label>
              <input
                className={`${input} mt-1`}
                value={footer.email}
                onChange={(e) => setFooter({ ...footer, email: e.target.value })}
                placeholder="support@gurukulgateway.com"
              />
              <p className="mt-1 text-xs text-slate-500">Official platform support mailbox.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">HQ Address Line 1</label>
              <input
                className={`${input} mt-1`}
                value={footer.address[0]}
                onChange={(e) => setFooter({ ...footer, address: [e.target.value, footer.address[1]] })}
                placeholder="Level 4, Gateway Towers, Shivaji Nagar, Pune – 411005"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">HQ Address Line 2</label>
              <input
                className={`${input} mt-1`}
                value={footer.address[1]}
                onChange={(e) => setFooter({ ...footer, address: [footer.address[0], e.target.value] })}
                placeholder="Maharashtra, India"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Homepage Video Cards Limit</label>
              <input
                type="number"
                min={1}
                max={12}
                className={`${input} mt-1`}
                value={limits.homepageVideoLimit}
                onChange={(e) => setLimits({ ...limits, homepageVideoLimit: Number(e.target.value) || 3 })}
              />
              <p className="mt-1 text-xs text-slate-500">Number of video cards visible in Why Us section (default 3).</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">Homepage News/Blogs Limit</label>
              <input
                type="number"
                min={1}
                max={12}
                className={`${input} mt-1`}
                value={limits.homepageNewsLimit}
                onChange={(e) => setLimits({ ...limits, homepageNewsLimit: Number(e.target.value) || 4 })}
              />
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <h4 className="text-sm font-bold text-slate-800">Social Media Links</h4>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">YouTube Channel</label>
                <input
                  className={`${input} mt-1 text-xs`}
                  value={footer.socials.youtube}
                  onChange={(e) =>
                    setFooter({ ...footer, socials: { ...footer.socials, youtube: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Instagram</label>
                <input
                  className={`${input} mt-1 text-xs`}
                  value={footer.socials.instagram}
                  onChange={(e) =>
                    setFooter({ ...footer, socials: { ...footer.socials, instagram: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">LinkedIn</label>
                <input
                  className={`${input} mt-1 text-xs`}
                  value={footer.socials.linkedin}
                  onChange={(e) =>
                    setFooter({ ...footer, socials: { ...footer.socials, linkedin: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Facebook</label>
                <input
                  className={`${input} mt-1 text-xs`}
                  value={footer.socials.facebook}
                  onChange={(e) =>
                    setFooter({ ...footer, socials: { ...footer.socials, facebook: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">Twitter / X</label>
                <input
                  className={`${input} mt-1 text-xs`}
                  value={footer.socials.twitter}
                  onChange={(e) =>
                    setFooter({ ...footer, socials: { ...footer.socials, twitter: e.target.value } })
                  }
                />
              </div>
            </div>
          </div>

          {footerMsg && (
            <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status">
              ✓ {footerMsg}
            </p>
          )}
        </Card>
      )}

      {/* System Switches & Limits */}
      <State loading={loading && !data} error={error}>
        <Card title="System Feature Switches & Storage" action={<button className={btnPrimary} onClick={save}>Save System Switches</button>}>
          <div className="grid max-w-2xl gap-4">
            {data?.data.settings.map((r) => (
              <label key={r.key} className="block text-sm">
                <span className="font-semibold">{LABELS[r.key] ?? r.key}</span>{' '}
                <span className="text-(--ad-muted)">— {r.note}</span>
                {r.choices ? (
                  <select
                    className={`${input} mt-1`}
                    value={vals[r.key] ?? ''}
                    onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })}
                  >
                    {r.choices.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className={`${input} mt-1`}
                    value={vals[r.key] ?? ''}
                    maxLength={300}
                    onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })}
                  />
                )}
              </label>
            ))}
          </div>
          {m && (
            <p
              className={`mt-4 rounded-lg p-3 text-sm ${m.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
              role="status"
            >
              {m.text}
            </p>
          )}
          <p className="mt-4 text-sm text-(--ad-muted)">
            Photo storage in use: <b>{data?.data.storage}</b>
          </p>
        </Card>
      </State>
    </div>
  )
}
