'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'
import {
  getDefaultBottomGuideSections,
  getDefaultTopGuideSections,
  normalizeOverridePath,
  type GGCategoryKey,
  type GGGuideSection,
  type GGPageGuideOverride,
  type ListingGuideConfig,
} from '@/lib/listing-guide-defaults'

const CATEGORIES: { key: GGCategoryKey; label: string }[] = [
  { key: 'boarding', label: 'Boarding Schools' },
  { key: 'day', label: 'Day Schools' },
  { key: 'play', label: 'Play & Pre-Schools' },
  { key: 'all', label: 'All Schools (Default)' },
]

const PRESET_PATHS = [
  '/schools-in/agra',
  '/schools-in/uttar-pradesh/agra/boarding',
  '/schools-in/dehradun/boarding',
  '/schools-in/pune/day',
  '/schools-in/mumbai/play',
]

export default function SuperAdminListingGuidePage() {
  const [cfg, setCfg] = useState<ListingGuideConfig | null>(null)
  const [scopeMode, setScopeMode] = useState<'category' | 'page'>('category')
  const [activeCat, setActiveCat] = useState<GGCategoryKey>('boarding')
  const [activePagePath, setActivePagePath] = useState<string>('/schools-in/agra')
  const [newPagePath, setNewPagePath] = useState<string>('')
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
        const existingPages = Object.keys(d?.page_overrides || {})
        if (existingPages.length > 0 && existingPages[0]) {
          setActivePagePath(existingPages[0])
        }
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
      try {
        localStorage.setItem('gg_listing_guide_ts', String(Date.now()))
        new BroadcastChannel('gg_listing_guide_sync').postMessage({ updated: true })
      } catch {}
      setMsg('Listing Guide & Contact settings saved and synced live immediately!')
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

  const pageOverrides = cfg.page_overrides || {}
  const catCfg = cfg.categories?.[activeCat] || {
    contact_phone: cfg.contact_phone || '',
    show_contact: true,
    top_sections: [],
    bottom_sections: [],
  }

  const normPage = normalizeOverridePath(activePagePath) || '/schools-in/agra'
  const pageCfg: GGPageGuideOverride = pageOverrides[normPage] || {
    path: normPage,
    label: normPage,
    contact_phone: '',
    show_contact: true,
    category_label: '',
    session: '',
    top_sections: [],
    bottom_sections: [],
  }

  const currentSections: GGGuideSection[] =
    scopeMode === 'category' ? catCfg[placement] || [] : pageCfg[placement] || []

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

  const updatePageCfg = (patch: Partial<GGPageGuideOverride>) => {
    setCfg((prev) =>
      prev
        ? {
            ...prev,
            page_overrides: {
              ...(prev.page_overrides || {}),
              [normPage]: { ...pageCfg, path: normPage, ...patch },
            },
          }
        : prev
    )
  }

  const updateActiveSections = (next: GGGuideSection[]) => {
    if (scopeMode === 'category') updateCatCfg({ [placement]: next })
    else updatePageCfg({ [placement]: next })
  }

  const loadDefaultsIntoEditor = () => {
    const phone =
      (scopeMode === 'page' ? pageCfg.contact_phone : catCfg.contact_phone) || cfg.contact_phone || ''
    const defaults =
      placement === 'top_sections'
        ? getDefaultTopGuideSections(activeCat, '{city}', phone, undefined, '{state}', cfg.session || '2026-27')
        : getDefaultBottomGuideSections(activeCat, '{city}', phone, '{state}', cfg.session || '2026-27')
    updateActiveSections(defaults)
  }

  const addSection = () => {
    updateActiveSections([
      ...currentSections,
      { title: '{category} in {city} for {session} Session', paragraphs: [''], bullets: [] },
    ])
  }

  const updateSection = (idx: number, patch: Partial<GGGuideSection>) => {
    updateActiveSections(currentSections.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }

  const deleteSection = (idx: number) => {
    updateActiveSections(currentSections.filter((_, i) => i !== idx))
  }

  const deleteContactPhone = () => {
    if (scopeMode === 'category') {
      const nextCfg: ListingGuideConfig = {
        ...cfg,
        categories: {
          ...cfg.categories,
          [activeCat]: { ...catCfg, contact_phone: '', show_contact: false },
        },
      }
      setCfg(nextCfg)
      void saveConfig(nextCfg)
    } else {
      const nextCfg: ListingGuideConfig = {
        ...cfg,
        page_overrides: {
          ...pageOverrides,
          [normPage]: { ...pageCfg, path: normPage, contact_phone: '', show_contact: false },
        },
      }
      setCfg(nextCfg)
      void saveConfig(nextCfg)
    }
  }

  const addOrSelectPagePath = (rawPath: string) => {
    const nk = normalizeOverridePath(rawPath)
    if (!nk) return
    setActivePagePath(nk)
    if (!pageOverrides[nk]) {
      setCfg((prev) =>
        prev
          ? {
              ...prev,
              page_overrides: {
                ...(prev.page_overrides || {}),
                [nk]: {
                  path: nk,
                  label: nk,
                  contact_phone: '',
                  show_contact: true,
                  top_sections: [],
                  bottom_sections: [],
                },
              },
            }
          : prev
      )
    }
    setNewPagePath('')
  }

  const removePageOverride = (nk: string) => {
    const copy = { ...(cfg.page_overrides || {}) }
    delete copy[nk]
    const nextCfg = { ...cfg, page_overrides: copy }
    setCfg(nextCfg)
    const remaining = Object.keys(copy)
    setActivePagePath(remaining[0] || '/schools-in/agra')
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
            Customize Above-Listing &amp; Below-Listing guides and Contact Numbers globally, by Category, or per Single Page URL. Dynamic variables update automatically per city &amp; state.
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

      {/* Dynamic Variable Cheat Sheet */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs">
        <span className="font-bold text-[#0e1f4d]">Dynamic Variables:</span>
        {['{city}', '{state}', '{location}', '{category}', '{phone}', '{session}'].map((v) => (
          <code key={v} className="rounded-md bg-white border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-700">
            {v}
          </code>
        ))}
        <span className="text-slate-600 text-[11px]">
          (Automatically switches for Agra, Dehradun, Pune, Uttar Pradesh, Maharashtra, Boarding/Day/Play &amp; Contact Number)
        </span>
      </div>

      {/* Global Contact & Layout Controls */}
      <div className="grid gap-4 md:grid-cols-2 bg-white border border-slate-200 rounded-2xl p-5">
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Global Contact Helpline &amp; Session</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={cfg.contact_phone}
              onChange={(e) => setCfg({ ...cfg, contact_phone: e.target.value })}
              placeholder="+91 98100 22001"
              className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={cfg.session || '2026-27'}
              onChange={(e) => setCfg({ ...cfg, session: e.target.value })}
              placeholder="2026-27"
              className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
              title="Academic Session (used by {session})"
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
              Hide Global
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

      {/* Scope Mode Switcher: By Category vs Single Page Override */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setScopeMode('category')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
            scopeMode === 'category'
              ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
          }`}
        >
          1. All / Single Category (Boarding · Day · Play)
        </button>
        <button
          type="button"
          onClick={() => setScopeMode('page')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
            scopeMode === 'page'
              ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
          }`}
        >
          2. Single Page Overrides ({Object.keys(pageOverrides).length})
        </button>
      </div>

      {scopeMode === 'category' ? (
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
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newPagePath}
              onChange={(e) => setNewPagePath(e.target.value)}
              placeholder="/schools-in/uttar-pradesh/agra/boarding"
              className="flex-1 min-w-[240px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => addOrSelectPagePath(newPagePath)}
              className="px-3.5 py-2 rounded-lg bg-[#0d2152] text-white text-xs font-bold cursor-pointer"
            >
              + Add Single Page URL
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">Quick pages:</span>
            {[...new Set([...Object.keys(pageOverrides), ...PRESET_PATHS])].map((p) => (
              <div key={p} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => addOrSelectPagePath(p)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer ${
                    normPage === p
                      ? 'bg-[#0d2152] text-white border-[#0d2152]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {p}
                </button>
                {pageOverrides[p] && (
                  <button
                    type="button"
                    onClick={() => removePageOverride(p)}
                    title="Delete single page override"
                    className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Scope Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-700">
              {scopeMode === 'page' ? `Contact for ${normPage}:` : 'Category Contact Number:'}
            </span>
            <input
              type="text"
              value={scopeMode === 'page' ? pageCfg.contact_phone || '' : catCfg.contact_phone}
              onChange={(e) =>
                scopeMode === 'page'
                  ? updatePageCfg({ contact_phone: e.target.value })
                  : updateCatCfg({ contact_phone: e.target.value })
              }
              placeholder="+91 98100 22001"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs w-44"
            />
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={scopeMode === 'page' ? pageCfg.show_contact !== false : catCfg.show_contact}
                onChange={(e) =>
                  scopeMode === 'page'
                    ? updatePageCfg({ show_contact: e.target.checked })
                    : updateCatCfg({ show_contact: e.target.checked })
                }
              />
              Visible
            </label>
            <button
              type="button"
              onClick={deleteContactPhone}
              className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
            >
              Hide Number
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
              Above Listing Content ({(scopeMode === 'page' ? pageCfg.top_sections : catCfg.top_sections)?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setPlacement('bottom_sections')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                placement === 'bottom_sections' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Below Listing Content ({(scopeMode === 'page' ? pageCfg.bottom_sections : catCfg.bottom_sections)?.length || 0})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            Leave empty to use the built-in dynamic location-aware guide, or load &amp; edit sections with <code>{'{city}'}</code>, <code>{'{state}'}</code>, <code>{'{category}'}</code>, <code>{'{phone}'}</code>.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDefaultsIntoEditor}
              className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer"
            >
              Load Full Template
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
            Using the automatic dynamic guide for <strong>{scopeMode === 'page' ? normPage : activeCat}</strong>. Click <strong>Load Full Template</strong> or <strong>+ Add Section</strong> to customize.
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
                    placeholder="Section Title (supports {city}, {state}, {category}, {phone})"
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
