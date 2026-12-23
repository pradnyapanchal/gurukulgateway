'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'
import {
  getDefaultBottomGuideSections,
  getDefaultTopGuideSections,
  type GGCategoryKey,
  type GGGuideSection,
  type ListingGuideConfig,
} from '@/lib/listing-guide-defaults'

const CATEGORIES: { key: GGCategoryKey; label: string }[] = [
  { key: 'boarding', label: 'Boarding Schools' },
  { key: 'day', label: 'Day Schools' },
  { key: 'play', label: 'Play & Pre-Schools' },
  { key: 'all', label: 'All Schools (Default)' },
]

export default function SuperAdminListingGuidePage() {
  const [cfg, setCfg] = useState<ListingGuideConfig | null>(null)
  const [activeCat, setActiveCat] = useState<GGCategoryKey>('boarding')
  const [placement, setPlacement] = useState<'top_sections' | 'bottom_sections'>('top_sections')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    api<{ data?: ListingGuideConfig } | ListingGuideConfig>('/super-admin/listing-guide-config')
      .then((res) => {
        const d = (res && 'data' in res && res.data ? res.data : res) as ListingGuideConfig
        setCfg(d)
      })
      .catch(() => setErr('Failed to load listing guide config.'))
      .finally(() => setLoading(false))
  }, [])

  const saveConfig = async (nextCfg?: ListingGuideConfig) => {
    const payload = nextCfg || cfg
    if (!payload) return
    setSaving(true)
    setMsg('')
    setErr('')
    try {
      const res = await api<{ data?: ListingGuideConfig } | ListingGuideConfig>(
        '/super-admin/listing-guide-config',
        'PUT',
        payload
      )
      const d = (res && 'data' in res && res.data ? res.data : res) as ListingGuideConfig
      setCfg(d)
      setMsg('Listing Guide & Contact settings saved and live immediately!')
      pushPanelNotification('Listing Guide & Contacts', 'Updated live listing guide & contact numbers', '/super-admin/listing-guide')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save listing guide settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !cfg) {
    return (
      <div className="p-6 text-xs text-slate-500">
        {err ? <span className="text-rose-600">{err}</span> : 'Loading Listing Guide & Contact Manager...'}
      </div>
    )
  }

  const catCfg = cfg.categories?.[activeCat] || {
    contact_phone: cfg.contact_phone || '',
    show_contact: true,
    top_sections: [],
    bottom_sections: [],
  }

  const currentSections: GGGuideSection[] = catCfg[placement] || []

  const updateCatCfg = (patch: Partial<typeof catCfg>) => {
    setCfg((prev) =>
      prev
        ? {
            ...prev,
            categories: {
              ...prev.categories,
              [activeCat]: { ...catCfg, ...patch },
            },
          }
        : prev
    )
  }

  const loadDefaultsIntoEditor = () => {
    const defaults =
      placement === 'top_sections'
        ? getDefaultTopGuideSections(activeCat, 'India', catCfg.contact_phone || cfg.contact_phone)
        : getDefaultBottomGuideSections(activeCat, 'India', catCfg.contact_phone || cfg.contact_phone)
    updateCatCfg({ [placement]: defaults })
  }

  const addSection = () => {
    updateCatCfg({
      [placement]: [
        ...currentSections,
        { title: 'New Guide Section', paragraphs: [''], bullets: [] },
      ],
    })
  }

  const updateSection = (idx: number, patch: Partial<GGGuideSection>) => {
    const next = currentSections.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    updateCatCfg({ [placement]: next })
  }

  const deleteSection = (idx: number) => {
    updateCatCfg({ [placement]: currentSections.filter((_, i) => i !== idx) })
  }

  const deleteContactPhone = () => {
    const nextCfg: ListingGuideConfig = {
      ...cfg,
      categories: {
        ...cfg.categories,
        [activeCat]: { ...catCfg, contact_phone: '', show_contact: false },
      },
    }
    setCfg(nextCfg)
    void saveConfig(nextCfg)
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Listing Page Guide Content &amp; Contact Number Manager
          </h1>
          <p className="text-xs text-slate-500">
            Manage Above-Listing &amp; Below-Listing Guide sections, layout alignment, and category contact phone numbers (edit, hide, or delete). Changes go live immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void saveConfig()}
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-[#0d2152] text-white text-xs font-bold hover:bg-[#173a96] transition cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save & Publish Live'}
        </button>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {msg}
        </div>
      )}
      {err && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          {err}
        </div>
      )}

      {/* Global Contact & Layout Controls */}
      <div className="grid gap-4 md:grid-cols-2 bg-white border border-slate-200 rounded-2xl p-5">
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Global Contact Helpline</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={cfg.contact_phone}
              onChange={(e) => setCfg({ ...cfg, contact_phone: e.target.value })}
              placeholder="+91 98100 22001"
              className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.show_contact}
                onChange={(e) => setCfg({ ...cfg, show_contact: e.target.checked })}
              />
              Show Globally
            </label>
            <button
              type="button"
              onClick={() => {
                const next = { ...cfg, contact_phone: '', show_contact: false }
                setCfg(next)
                void saveConfig(next)
              }}
              className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
            >
              Delete Global Number
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Guide Card Style &amp; Alignment</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select
              value={cfg.alignment}
              onChange={(e) => setCfg({ ...cfg, alignment: e.target.value as ListingGuideConfig['alignment'] })}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            >
              <option value="left">Align: Left</option>
              <option value="center">Align: Center</option>
              <option value="justify">Align: Justify</option>
            </select>
            <select
              value={cfg.spacing}
              onChange={(e) => setCfg({ ...cfg, spacing: e.target.value as ListingGuideConfig['spacing'] })}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            >
              <option value="compact">Spacing: Compact</option>
              <option value="normal">Spacing: Normal</option>
              <option value="relaxed">Spacing: Relaxed</option>
            </select>
            <select
              value={cfg.pointer_style}
              onChange={(e) => setCfg({ ...cfg, pointer_style: e.target.value as ListingGuideConfig['pointer_style'] })}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            >
              <option value="disc">Bullets: Disc</option>
              <option value="check">Bullets: Check</option>
              <option value="none">Bullets: None</option>
            </select>
            <select
              value={cfg.card_theme}
              onChange={(e) => setCfg({ ...cfg, card_theme: e.target.value as ListingGuideConfig['card_theme'] })}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            >
              <option value="light">Theme: Light</option>
              <option value="navy">Theme: Navy</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setActiveCat(c.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeCat === c.key
                ? 'bg-[#0d2152] text-white border-[#0d2152]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Per-Category Contact + Above/Below Sections */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Category Contact Number:</span>
            <input
              type="text"
              value={catCfg.contact_phone}
              onChange={(e) => updateCatCfg({ contact_phone: e.target.value })}
              placeholder="+91 98100 22001"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs w-44"
            />
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={catCfg.show_contact}
                onChange={(e) => updateCatCfg({ show_contact: e.target.checked })}
              />
              Visible
            </label>
            <button
              type="button"
              onClick={deleteContactPhone}
              className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
            >
              Delete Number
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlacement('top_sections')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                placement === 'top_sections' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Above Listing Content ({catCfg.top_sections?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setPlacement('bottom_sections')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                placement === 'bottom_sections' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Below Listing Content ({catCfg.bottom_sections?.length || 0})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            Leave empty to use the built-in dynamic location-aware guide, or load/customize sections below.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDefaultsIntoEditor}
              className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer"
            >
              Load Default Sections
            </button>
            <button
              type="button"
              onClick={addSection}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              + Add Section
            </button>
          </div>
        </div>

        {currentSections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
            No custom sections set for this slot — using automatic dynamic guide. Click <strong>Load Default Sections</strong> or <strong>+ Add Section</strong> to customize.
          </div>
        ) : (
          <div className="space-y-4">
            {currentSections.map((sec, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => updateSection(idx, { title: e.target.value })}
                    placeholder="Section Title"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => deleteSection(idx)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={(sec.paragraphs || []).join('\n\n')}
                  onChange={(e) =>
                    updateSection(idx, {
                      paragraphs: e.target.value
                        .split(/\n{2,}/)
                        .map((p) => p.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Paragraphs (separate multiple paragraphs with a blank line)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={(sec.bullets || []).map((b) => (b.label ? `${b.label}: ${b.text}` : b.text)).join('\n')}
                  onChange={(e) =>
                    updateSection(idx, {
                      bullets: e.target.value
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .map((line) => {
                          const colon = line.indexOf(':')
                          if (colon > 0 && colon < 40) {
                            return {
                              label: line.slice(0, colon).trim(),
                              text: line.slice(colon + 1).trim(),
                            }
                          }
                          return { text: line }
                        }),
                    })
                  }
                  placeholder="Bullet points (one per line, optional 'Label: description')"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
