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
const LABELS: Record<string, string> = {
  max_schools_per_owner: 'Schools per owner',
  max_photos_per_school: 'Photos per school',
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

  useEffect(() => {
    if (data) setVals(Object.fromEntries(data.data.settings.map((r) => [r.key, r.value])))
    setFooter(getFooterContact())
    setLimits(getContentLimits())
  }, [data])

  async function save() {
    setM(null)
    try {
      await api('/super-admin/settings', 'PUT', { values: vals })
      setM({ ok: true, text: 'System settings saved.' })
      reload()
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
        subtitle="Manage official footer contact information, social links, homepage limits, and system controls."
      />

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
