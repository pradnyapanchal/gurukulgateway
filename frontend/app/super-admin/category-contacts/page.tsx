'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'

interface CategoryContactItem {
  id: string
  category: 'boarding' | 'day' | 'play'
  state: string
  city: string
  label: string
  phone: string
  is_active: boolean
  is_visible: boolean
  show_phone: boolean
  show_on_listing: boolean
  show_on_mobile_sticky: boolean
  show_on_detail: boolean
  visible_from: string | null
  visible_until: string | null
}

const CAT_LABELS: Record<string, string> = {
  boarding: 'Boarding School',
  day: 'Day School',
  play: 'Play School',
}

function toInputDt(iso: string | null): string {
  if (!iso) return ''
  return iso.slice(0, 16)
}

export default function CategoryContactsPage() {
  const [items, setItems] = useState<CategoryContactItem[]>([])
  const [contactsEnabled, setContactsEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [editing, setEditing] = useState<CategoryContactItem | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [previewCat, setPreviewCat] = useState<'boarding' | 'day' | 'play'>('boarding')
  const [previewState, setPreviewState] = useState('')
  const [previewCity, setPreviewCity] = useState('')
  const [previewPlacement, setPreviewPlacement] = useState<'listing' | 'mobile_sticky' | 'detail'>('listing')
  const [filterCat, setFilterCat] = useState('')
  const [filterState, setFilterState] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [form, setForm] = useState({
    category: 'boarding' as 'boarding' | 'day' | 'play',
    state: '',
    city: '',
    label: 'Admissions Helpline',
    phone: '',
    is_active: true,
    is_visible: true,
    show_phone: true,
    show_on_listing: true,
    show_on_mobile_sticky: true,
    show_on_detail: true,
    visible_from: '',
    visible_until: '',
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await api<any>('/admin/category-contacts')
      const d = res?.data && typeof res.data === 'object' ? res.data : res
      setItems(d?.items || [])
      setContactsEnabled(d?.contacts_enabled !== false)
    } catch {
      setErr('Failed to load category contacts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const toggleGlobal = async () => {
    const next = !contactsEnabled
    try {
      await api('/admin/settings/contacts', 'PATCH', { contacts_enabled: next })
      setContactsEnabled(next)
      setMsg(next ? 'Global contact numbers enabled.' : 'Global contact numbers hidden across all categories.')
    } catch {
      setErr('Could not update global contact switch.')
    }
  }

  const toggleRowVisibility = async (row: CategoryContactItem) => {
    const visibleOthers = items.filter((i) => i.category === row.category && i.id !== row.id && i.is_visible).length
    if (row.is_visible && visibleOthers === 0) {
      if (!window.confirm(`Warning: This is the last visible contact for ${CAT_LABELS[row.category] || row.category}. Hide it anyway?`)) {
        return
      }
    }
    try {
      const res = await api<any>(`/admin/category-contacts/${row.id}/visibility`, 'PATCH', {
        is_visible: !row.is_visible,
      })
      const d = res?.data && typeof res.data === 'object' ? res.data : res
      setMsg(
        d?.is_visible
          ? `${row.label} is now visible.`
          : `${row.label} hidden from visitors${d?.last_visible_hidden ? ' (no visible contacts remain for this category)' : ''}.`
      )
      await load()
    } catch {
      setErr('Could not toggle visibility.')
    }
  }

  const openEdit = (row: CategoryContactItem) => {
    setEditing(row)
    setShowNew(false)
    setForm({
      category: row.category,
      state: row.state || '',
      city: row.city || '',
      label: row.label,
      phone: row.phone,
      is_active: row.is_active,
      is_visible: row.is_visible,
      show_phone: row.show_phone,
      show_on_listing: row.show_on_listing,
      show_on_mobile_sticky: row.show_on_mobile_sticky,
      show_on_detail: row.show_on_detail,
      visible_from: toInputDt(row.visible_from),
      visible_until: toInputDt(row.visible_until),
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    const payload = {
      ...form,
      visible_from: form.visible_from ? new Date(form.visible_from).toISOString() : null,
      visible_until: form.visible_until ? new Date(form.visible_until).toISOString() : null,
    }
    try {
      if (editing) {
        await api(`/admin/category-contacts/${editing.id}`, 'PATCH', payload)
        setMsg('Contact updated & cache cleared.')
      } else {
        await api('/admin/category-contacts', 'POST', payload)
        setMsg('Contact created & cache cleared.')
      }
      setEditing(null)
      setShowNew(false)
      await load()
    } catch {
      setErr('Could not save contact.')
    }
  }

  const previewResult = useMemo(() => {
    if (!contactsEnabled) return { visible: false, reason: 'Global switch is OFF' }
    const st = previewState.trim().toLowerCase()
    const ct = previewCity.trim().toLowerCase()
    let active =
      (st && ct ? items.find((i) => i.category === previewCat && i.state.toLowerCase() === st && i.city.toLowerCase() === ct && i.is_active) : undefined) ||
      (st ? items.find((i) => i.category === previewCat && i.state.toLowerCase() === st && !i.city && i.is_active) : undefined) ||
      (ct ? items.find((i) => i.category === previewCat && !i.state && i.city.toLowerCase() === ct && i.is_active) : undefined) ||
      items.find((i) => i.category === previewCat && !i.state && !i.city && i.is_active)
    if (!active) return { visible: false, reason: 'No active contact for this category/state/city' }
    if (!active.is_visible) return { visible: false, reason: 'Category is_visible is OFF' }
    const now = Date.now()
    if (active.visible_from && now < new Date(active.visible_from).getTime()) return { visible: false, reason: 'Outside visible_from schedule' }
    if (active.visible_until && now > new Date(active.visible_until).getTime()) return { visible: false, reason: 'Outside visible_until schedule' }
    const plOk =
      (previewPlacement === 'listing' && active.show_on_listing) ||
      (previewPlacement === 'mobile_sticky' && active.show_on_mobile_sticky) ||
      (previewPlacement === 'detail' && active.show_on_detail)
    if (!plOk) return { visible: false, reason: `Placement "${previewPlacement}" switch is OFF` }
    if (!active.show_phone || !active.phone.trim()) return { visible: false, reason: 'show_phone is OFF or phone is empty' }
    return { visible: true, label: active.label, phone: active.phone }
  }, [contactsEnabled, items, previewCat, previewState, previewCity, previewPlacement])

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Category Contact Numbers — Show / Hide &amp; Schedule</h1>
          <p className="text-xs text-slate-500">
            Control contact numbers for Boarding, Day &amp; Play School listing pages with server-side hiding, placement switches &amp; schedules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={contactsEnabled} onChange={toggleGlobal} />
            <span>Show all contact numbers</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setShowNew(true)
              setForm({
                category: 'boarding',
                state: '',
                city: '',
                label: 'Admissions Helpline',
                phone: '',
                is_active: true,
                is_visible: true,
                show_phone: true,
                show_on_listing: true,
                show_on_mobile_sticky: true,
                show_on_detail: true,
                visible_from: '',
                visible_until: '',
              })
            }}
            className="px-3 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer"
          >
            + Add Contact
          </button>
        </div>
      </div>

      {msg && (() => { pushPanelNotification('Category Contacts', msg, '/super-admin/category-contacts'); setMsg(''); return null; })()}
      {err && <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">{err}</div>}

      {/* Live Visitor Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800">Live Visitor Contact Bar Preview</div>
          <div className="flex flex-wrap gap-2">
            <select value={previewCat} onChange={(e) => setPreviewCat(e.target.value as 'boarding' | 'day' | 'play')} className="border rounded-lg px-2 py-1 text-xs">
              <option value="boarding">Boarding School</option>
              <option value="day">Day School</option>
              <option value="play">Play School</option>
            </select>
            <input value={previewState} onChange={(e) => setPreviewState(e.target.value)} placeholder="State (blank = All States)" className="border rounded-lg px-2 py-1 text-xs w-36" />
            <input value={previewCity} onChange={(e) => setPreviewCity(e.target.value)} placeholder="City (blank = All Cities)" className="border rounded-lg px-2 py-1 text-xs w-36" />
            <select value={previewPlacement} onChange={(e) => setPreviewPlacement(e.target.value as 'listing' | 'mobile_sticky' | 'detail')} className="border rounded-lg px-2 py-1 text-xs">
              <option value="listing">Listing Header</option>
              <option value="mobile_sticky">Mobile Sticky</option>
              <option value="detail">School Detail</option>
            </select>
          </div>
        </div>
        {previewResult.visible ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs">
            <strong className="text-blue-900">{previewResult.label}:</strong>
            <span className="font-bold text-blue-700">{previewResult.phone}</span>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-500">
            Hidden on website ({previewResult.reason}) — contact bar is not rendered to visitors.
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white">
            <option value="">All Categories</option>
            <option value="boarding">Boarding School</option>
            <option value="day">Day School</option>
            <option value="play">Play School</option>
          </select>
          <select value={filterState} onChange={(e) => { setFilterState(e.target.value); setFilterCity('') }} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white">
            <option value="">All States (Filter)</option>
            <option value="__ALL__">All States (National Only)</option>
            {Array.from(new Set(items.map((i) => i.state).filter(Boolean))).sort().map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select value={filterCity} onChange={(e) => setFilterCity(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white">
            <option value="">All Cities (Filter)</option>
            <option value="__ALL__">All Cities Only</option>
            {Array.from(new Set(items.filter((i) => !filterState || filterState === '__ALL__' || i.state === filterState).map((i) => i.city).filter(Boolean))).sort().map((ct) => (
              <option key={ct} value={ct}>{ct}</option>
            ))}
          </select>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-slate-700">{selectedIds.length} selected</span>
            <button type="button" onClick={async () => { for (const id of selectedIds) await api(`/admin/category-contacts/${id}/visibility`, 'PATCH', { is_visible: true }).catch(() => null); setSelectedIds([]); await load() }} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">Show Selected</button>
            <button type="button" onClick={async () => { for (const id of selectedIds) await api(`/admin/category-contacts/${id}/visibility`, 'PATCH', { is_visible: false }).catch(() => null); setSelectedIds([]); await load() }} className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold cursor-pointer">Hide Selected</button>
            <button type="button" onClick={async () => { if (!window.confirm(`Delete ${selectedIds.length} selected contact(s)?`)) return; for (const id of selectedIds) await api(`/admin/category-contacts/${id}`, 'DELETE').catch(() => null); setSelectedIds([]); await load() }} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">Delete Selected</button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2.5 px-2">
                <input
                  type="checkbox"
                  checked={items.length > 0 && items.every((r) => selectedIds.includes(r.id))}
                  onChange={(e) => setSelectedIds(e.target.checked ? items.map((r) => r.id) : [])}
                />
              </th>
              <th className="py-2.5 px-3">Category &amp; Location</th>
              <th className="py-2.5 px-3">Label &amp; Phone</th>
              <th className="py-2.5 px-3">Active</th>
              <th className="py-2.5 px-3">Show / Hide</th>
              <th className="py-2.5 px-3">Placements</th>
              <th className="py-2.5 px-3">Schedule</th>
              <th className="py-2.5 px-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && <tr><td colSpan={8} className="py-6 text-center text-slate-400">Loading...</td></tr>}
            {items
              .filter((r) => {
                if (filterCat && r.category !== filterCat) return false
                if (filterState === '__ALL__' && r.state) return false
                if (filterState && filterState !== '__ALL__' && r.state !== filterState) return false
                if (filterCity === '__ALL__' && r.city) return false
                if (filterCity && filterCity !== '__ALL__' && r.city !== filterCity) return false
                return true
              })
              .map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="py-2.5 px-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(r.id)}
                    onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, r.id] : prev.filter((x) => x !== r.id)))}
                  />
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-bold text-slate-900">{CAT_LABELS[r.category] || r.category}</div>
                  <div className="text-[11px] text-slate-500">{r.state || 'All States'} · {r.city || 'All Cities'}</div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-slate-800">{r.label}</div>
                  <div className="text-slate-500">{r.phone || '—'} {!r.show_phone && '(phone hidden)'}</div>
                </td>
                <td className="py-2.5 px-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.is_active ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'}`}>
                    {r.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleRowVisibility(r)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      r.is_visible ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {r.is_visible ? 'Visible' : 'Hidden'}
                  </button>
                </td>
                <td className="py-2.5 px-3 text-[11px] text-slate-600">
                  {[r.show_on_listing && 'Listing', r.show_on_mobile_sticky && 'Mobile', r.show_on_detail && 'Detail'].filter(Boolean).join(', ') || 'None'}
                </td>
                <td className="py-2.5 px-3 text-[11px] text-slate-500">
                  {r.visible_from || r.visible_until
                    ? `${r.visible_from ? new Date(r.visible_from).toLocaleDateString('en-IN') : 'Now'} → ${r.visible_until ? new Date(r.visible_until).toLocaleDateString('en-IN') : 'Always'}`
                    : 'Always'}
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => openEdit(r)} className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 text-xs font-semibold cursor-pointer">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete contact "${r.label}"?`)) return
                        try {
                          await api(`/admin/category-contacts/${r.id}`, 'DELETE')
                          setMsg('Contact deleted.')
                          await load()
                        } catch {
                          setErr('Could not delete contact.')
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(editing || showNew) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900">{editing ? 'Edit Category Contact' : 'New Category Contact'}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as 'boarding' | 'day' | 'play' })} className="w-full border rounded-lg px-3 py-2 text-xs">
                  <option value="boarding">Boarding School</option>
                  <option value="day">Day School</option>
                  <option value="play">Play School</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contact Title / Display Label <span className="font-normal text-slate-400">(shown before phone)</span></label>
                <input required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="e.g. Admissions Helpline" className="w-full border rounded-lg px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">State <span className="font-normal text-slate-400">(blank = All States)</span></label>
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="e.g. Jammu and Kashmir" className="w-full border rounded-lg px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">City <span className="font-normal text-slate-400">(blank = All Cities)</span></label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Dehradun" className="w-full border rounded-lg px-3 py-2 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Phone Number</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98100 00000" className="w-full border rounded-lg px-3 py-2 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active for category</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.is_visible} onChange={(e) => setForm({ ...form, is_visible: e.target.checked })} /> Master Visible</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.show_phone} onChange={(e) => setForm({ ...form, show_phone: e.target.checked })} /> Show Phone Number</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.show_on_listing} onChange={(e) => setForm({ ...form, show_on_listing: e.target.checked })} /> Listing Page Header</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.show_on_mobile_sticky} onChange={(e) => setForm({ ...form, show_on_mobile_sticky: e.target.checked })} /> Mobile Sticky Button</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.show_on_detail} onChange={(e) => setForm({ ...form, show_on_detail: e.target.checked })} /> School Detail Page</label>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Visible From (optional)</label>
                <input type="datetime-local" value={form.visible_from} onChange={(e) => setForm({ ...form, visible_from: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Visible Until (optional)</label>
                <input type="datetime-local" value={form.visible_until} onChange={(e) => setForm({ ...form, visible_until: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setEditing(null); setShowNew(false) }} className="px-3 py-1.5 rounded-lg border text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
