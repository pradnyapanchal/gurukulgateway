'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'
import {
  getCustomizedPlans,
  saveCustomizedPlans,
  resetPlansToDefault,
  type PlanDefinition,
} from '@/lib/subscription'

export default function SuperAdminPlansPage() {
  const [plans, setPlans] = useState<PlanDefinition[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [editingPlan, setEditingPlan] = useState<PlanDefinition | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [busy, setBusy] = useState(false)

  const loadPlans = () => {
    setLoading(true)
    api<{ data?: Array<any> }>('/super-admin/plans')
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          const mapped: PlanDefinition[] = res.data.map((p: any) => ({
            key: p.code || p.key,
            name: p.name,
            monthlyPrice: p.priceMonthly ?? p.price_monthly ?? 0,
            yearlyPrice: p.priceYearly ?? p.price_yearly ?? 0,
            desc: p.description || '',
            photosLimit: p.limits?.photos ?? 10,
            videosLimit: p.limits?.videos ?? 0,
            branchesLimit: p.limits?.branches ?? 1,
            enquiriesMonthly: p.limits?.leads_per_month ?? p.limits?.enquiriesMonthly ?? 10,
            admissionsAccess: (p.code || p.key) === 'free' ? 'view_only' : 'full',
            featuredPlacement: Boolean(p.features?.featured || p.featured),
            contactsMasked: (p.code || p.key) === 'free',
            badge: p.badge || '',
            support: 'Standard support',
            btnClass: 'bg-brand text-white hover:bg-brand/90',
          }))
          setPlans(mapped)
          saveCustomizedPlans(mapped)
        } else {
          setPlans(getCustomizedPlans())
        }
      })
      .catch(() => setPlans(getCustomizedPlans()))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadPlans()
  }, [])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleOpenEdit = (plan: PlanDefinition) => {
    setIsNew(false)
    setEditingPlan({ ...plan })
  }

  const handleOpenCreate = () => {
    setIsNew(true)
    setEditingPlan({
      key: `custom_${Date.now().toString().slice(-4)}`,
      name: 'Custom Tier',
      monthlyPrice: 999,
      yearlyPrice: 9999,
      desc: 'Tailored admissions package for specialized academies.',
      photosLimit: 30,
      videosLimit: 5,
      branchesLimit: 2,
      enquiriesMonthly: 100,
      admissionsAccess: 'full',
      featuredPlacement: false,
      contactsMasked: false,
      badge: 'Custom',
      support: 'Priority support',
      btnClass: 'bg-brand text-white hover:bg-brand/90',
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPlan?.name || !editingPlan?.key) {
      alert('Plan key and name are required.')
      return
    }

    setBusy(true)
    try {
      let updated: PlanDefinition[]
      if (isNew) {
        updated = [...plans, editingPlan]
      } else {
        updated = plans.map((p) => (p.key === editingPlan.key ? editingPlan : p))
      }

      // Persist plan & lead limits to backend DB
      await api('/super-admin/plans', 'POST', {
        code: editingPlan.key,
        name: editingPlan.name,
        description: editingPlan.desc,
        priceMonthly: editingPlan.monthlyPrice ?? 0,
        priceYearly: editingPlan.yearlyPrice ?? 0,
        limits: {
          leads_per_month: editingPlan.enquiriesMonthly,
          photos: editingPlan.photosLimit,
          videos: editingPlan.videosLimit,
          branches: editingPlan.branchesLimit,
        },
        features: {
          featured: editingPlan.featuredPlacement,
          unmask_contacts: !editingPlan.contactsMasked,
          full_admissions: editingPlan.admissionsAccess === 'full',
        },
      })

      saveCustomizedPlans(updated)
      setPlans(updated)

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gurukul_plans_updated'))
        window.dispatchEvent(new Event('storage'))
      }

      notify(`Plan "${editingPlan.name}" saved to database! Lead limits and pricing are now active across the platform.`)
      setEditingPlan(null)
    } catch {
      alert('Failed to save plan customization.')
    } finally {
      setBusy(false)
    }
  }

  const handleResetDefaults = () => {
    if (confirm('Reset all plans to standard platform defaults (Free Starter, Basic, Premium, Enterprise)? This will overwrite custom price and feature edits.')) {
      const reset = resetPlansToDefault()
      setPlans(reset)
      notify('Plans successfully reset to platform defaults.')
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/super-admin"
        className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
      >
        ← Back to Super Admin
      </Link>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Plans & Subscriptions Customizer"
          subtitle="Customize subscription tiers, photo & video limits, contact unmasking rules, pricing, and owner portal feature access."
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            ↺ Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
          >
            + Create New Tier
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Info Callout */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950 flex items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">⚡</span>
          <div>
            <p className="font-bold text-navy">Live Workspace Synchronization Active</p>
            <p className="text-[11px] text-slate-600">
              Changes saved here instantly synchronize with the School Owner pricing table, contact unmasking permissions, and media upload limits.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-blue-900 uppercase">
          {plans.length} Tiers Configured
        </span>
      </div>

      {/* Plans List Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/75 uppercase tracking-wider text-[11px] font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">Plan Name & Key</th>
                <th className="py-3 px-4">Pricing (Yearly / Mo)</th>
                <th className="py-3 px-4">Media Limits</th>
                <th className="py-3 px-4">Lead Contacts</th>
                <th className="py-3 px-4">Admissions & Search</th>
                <th className="py-3 px-4">Badge</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    Loading plans...
                  </td>
                </tr>
              ) : (
                plans.map((p) => (
                  <tr key={p.key} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 text-sm">{p.name}</p>
                      <code className="text-[10px] text-slate-400 font-mono">key: {p.key}</code>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{p.desc}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-navy text-sm">
                        {p.yearlyPrice === null || p.yearlyPrice === undefined
                          ? 'Custom'
                          : p.yearlyPrice === 0
                          ? 'Free (₹0)'
                          : `₹${p.yearlyPrice.toLocaleString('en-IN')}/yr`}
                      </span>
                      {p.monthlyPrice !== null && p.monthlyPrice > 0 && (
                        <span className="text-slate-400 block text-[10px]">
                          ₹{p.monthlyPrice.toLocaleString('en-IN')}/mo
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <p>
                        Photos: <strong>{p.photosLimit === -1 ? 'Unlimited' : `${p.photosLimit} max`}</strong>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Videos: <strong>{p.videosLimit === 0 ? 'Locked (0)' : p.videosLimit === -1 ? 'Unlimited' : `${p.videosLimit} max`}</strong>
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {!p.contactsMasked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                          ✓ Unmasked (Real Leads)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
                          🔒 5-Field Masked View
                        </span>
                      )}
                      <p className="text-[11px] text-slate-500 mt-1">
                        {p.enquiriesMonthly === -1 ? 'Unlimited enquiries' : `${p.enquiriesMonthly} enquiries / mo`}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <p>
                        Admissions: <span className="font-semibold">{p.admissionsAccess === 'full' ? 'Full Management' : 'View Only'}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Featured Placement: {p.featuredPlacement ? <strong className="text-brand">Active</strong> : 'No'}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {p.badge ? (
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-brand uppercase">
                          {p.badge}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(p)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:border-blue-400 hover:text-blue-600 transition shadow-2xs cursor-pointer"
                      >
                        Customize Plan
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Plan Customizer Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-navy">
                  {isNew ? 'Create New Subscription Tier' : `Customize "${editingPlan.name}"`}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure limits, pricing, and owner privileges. Changes apply immediately upon save.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Plan Display Name *</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.name}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                    placeholder="e.g. Premium Plan"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Plan Key Code *</label>
                  <input
                    type="text"
                    required
                    disabled={!isNew && ['free', 'basic', 'premium', 'enterprise'].includes(editingPlan.key)}
                    value={editingPlan.key}
                    onChange={(e) => setEditingPlan({ ...editingPlan, key: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Marketing Description</label>
                <textarea
                  rows={2}
                  value={editingPlan.desc}
                  onChange={(e) => setEditingPlan({ ...editingPlan, desc: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                  placeholder="Short summary shown on the Owner upgrade cards..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Yearly Price (₹ INR)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={editingPlan.key === 'free'}
                    value={editingPlan.yearlyPrice ?? 0}
                    onChange={(e) => setEditingPlan({ ...editingPlan, yearlyPrice: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Monthly Price (₹ INR)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={editingPlan.key === 'free'}
                    value={editingPlan.monthlyPrice ?? 0}
                    onChange={(e) => setEditingPlan({ ...editingPlan, monthlyPrice: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Card Badge Label</label>
                  <input
                    type="text"
                    value={editingPlan.badge || ''}
                    onChange={(e) => setEditingPlan({ ...editingPlan, badge: e.target.value })}
                    placeholder="e.g. Popular, Best Value"
                    className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Limits Configuration */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h4 className="font-bold text-navy text-xs uppercase tracking-wider">
                  Capacity & Quota Limits (-1 = Unlimited)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Photos Limit</label>
                    <input
                      type="number"
                      value={editingPlan.photosLimit}
                      onChange={(e) => setEditingPlan({ ...editingPlan, photosLimit: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2 outline-none"
                    />
                    <span className="text-[10px] text-slate-400">e.g. 5, 20, 50, -1</span>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Videos Limit</label>
                    <input
                      type="number"
                      value={editingPlan.videosLimit}
                      onChange={(e) => setEditingPlan({ ...editingPlan, videosLimit: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2 outline-none"
                    />
                    <span className="text-[10px] text-slate-400">0 = Locked, -1 = Unltd</span>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Branches Limit</label>
                    <input
                      type="number"
                      value={editingPlan.branchesLimit}
                      onChange={(e) => setEditingPlan({ ...editingPlan, branchesLimit: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2 outline-none"
                    />
                    <span className="text-[10px] text-slate-400">e.g. 1, 3, -1</span>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Enquiries / Mo</label>
                    <input
                      type="number"
                      value={editingPlan.enquiriesMonthly}
                      onChange={(e) => setEditingPlan({ ...editingPlan, enquiriesMonthly: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2 outline-none"
                    />
                    <span className="text-[10px] text-slate-400">e.g. 10, 50, -1</span>
                  </div>
                </div>
              </div>

              {/* Feature Permissions */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h4 className="font-bold text-navy text-xs uppercase tracking-wider">
                  Access Permissions & Privileges
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={!editingPlan.contactsMasked}
                      onChange={(e) => setEditingPlan({ ...editingPlan, contactsMasked: !e.target.checked })}
                      className="rounded size-4 text-blue-600"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Unmask Lead Contacts</p>
                      <p className="text-[10px] text-slate-500">Reveal parent phone and email</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={editingPlan.admissionsAccess === 'full'}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          admissionsAccess: e.target.checked ? 'full' : 'view_only',
                        })
                      }
                      className="rounded size-4 text-blue-600"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Full Admissions</p>
                      <p className="text-[10px] text-slate-500">Manage, enroll & issue offers</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={editingPlan.featuredPlacement}
                      onChange={(e) => setEditingPlan({ ...editingPlan, featuredPlacement: e.target.checked })}
                      className="rounded size-4 text-blue-600"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Featured Placement</p>
                      <p className="text-[10px] text-slate-500">Top search priority badge</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Saving...' : 'Save Plan Customization'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
