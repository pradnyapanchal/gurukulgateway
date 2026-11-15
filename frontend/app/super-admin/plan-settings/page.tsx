'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface PlanSettingsState {
  defaultPlan: string
  gracePeriodDays: number
  expiryReminderDays: number[]
  trialLengthDays: number
  taxRatePercent: number
  companyLegalName: string
  companyGstin: string
  companyAddress: string
  invoicePrefix: string
  nextInvoiceNumber: number
  upgradeBannerText: string
}

export default function SuperAdminPlanSettingsPage() {
  const [settings, setSettings] = useState<PlanSettingsState>({
    defaultPlan: 'free',
    gracePeriodDays: 7,
    expiryReminderDays: [7, 3, 1],
    trialLengthDays: 14,
    taxRatePercent: 18.0,
    companyLegalName: 'Gurukul Gateway Edutech Private Limited',
    companyGstin: '27AABCG1234F1Z5',
    companyAddress: 'Level 4, Gateway Towers, Shivaji Nagar, Pune, Maharashtra 411005',
    invoicePrefix: 'GKG/2026/',
    nextInvoiceNumber: 1001,
    upgradeBannerText: 'You have new parent leads waiting. Upgrade to a Paid plan to instantly unmask phone numbers and email addresses.',
  })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api<{ data: PlanSettingsState }>('/super-admin/plan-settings')
      .then((res) => {
        if (res?.data) {
          setSettings(res.data)
        }
      })
      .catch(() => null)
  }, [])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api('/super-admin/plan-settings', 'POST', settings)
      notify('Global plan, taxation, and invoice settings updated successfully.')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update settings')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Plan & Billing Global Settings"
        subtitle="Configure default onboarding tiers, grace periods, reminder schedules, taxation, and sequential invoice formatting."
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Tier & Lifecycle Rules */}
        <Card title="Subscription Lifecycle Rules">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Default Plan for Newly Registered Schools</label>
              <select
                value={settings.defaultPlan}
                onChange={(e) => setSettings({ ...settings, defaultPlan: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 outline-none focus:border-blue-500"
              >
                <option value="free">Free Starter (5-Field Masked View)</option>
                <option value="paid">Paid Growth (Full Contacts Unmasked)</option>
              </select>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Approved schools begin on this plan automatically.
              </span>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Grace Period After Expiry (Days)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={settings.gracePeriodDays}
                onChange={(e) => setSettings({ ...settings, gracePeriodDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Contacts remain unmasked during grace period before hard revert to Free Starter.
              </span>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Standard Free Trial Length (Days)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.trialLengthDays}
                onChange={(e) => setSettings({ ...settings, trialLengthDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Duration granted when issuing promotional Paid trials to schools.
              </span>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Expiry Reminder Schedule (Days Before)</label>
              <input
                type="text"
                value={settings.expiryReminderDays.join(', ')}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    expiryReminderDays: e.target.value
                      .split(',')
                      .map((x) => Number(x.trim()))
                      .filter((n) => !isNaN(n) && n > 0),
                  })
                }
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Comma-separated days before expiry (e.g. 7, 3, 1).
              </span>
            </div>
          </div>
        </Card>

        {/* Taxation & Legal Billing Entity */}
        <Card title="Taxation & Official Invoice Header">
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Company Legal Entity Name *</label>
                <input
                  type="text"
                  required
                  value={settings.companyLegalName}
                  onChange={(e) => setSettings({ ...settings, companyLegalName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Company GSTIN Number *</label>
                <input
                  type="text"
                  required
                  value={settings.companyGstin}
                  onChange={(e) => setSettings({ ...settings, companyGstin: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Registered Office Address (Printed on Invoices)</label>
              <textarea
                rows={2}
                value={settings.companyAddress}
                onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Applicable GST Rate (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={settings.taxRatePercent}
                  onChange={(e) => setSettings({ ...settings, taxRatePercent: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-bold"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">Split evenly as CGST (9%) + SGST (9%).</span>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Invoice Prefix (Sequential)</label>
                <input
                  type="text"
                  value={settings.invoicePrefix}
                  onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">e.g. GKG/2026/</span>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Next Sequential Invoice Number</label>
                <input
                  type="number"
                  min={1}
                  value={settings.nextInvoiceNumber}
                  onChange={(e) => setSettings({ ...settings, nextInvoiceNumber: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-mono font-bold"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">Incremented automatically per invoice.</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Free Plan Upgrade Banner */}
        <Card title="Owner Portal Upgrade Banner">
          <div className="space-y-3 mt-2">
            <label className="block font-medium text-slate-700 mb-1">
              Banner Message Shown to Free Plan Owners (Above Masked Leads)
            </label>
            <textarea
              rows={3}
              value={settings.upgradeBannerText}
              onChange={(e) => setSettings({ ...settings, upgradeBannerText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
              placeholder="Upgrade message explaining benefits of unmasking..."
            />
            <span className="text-[11px] text-slate-400 block">
              Shown on the School Owner Leads inbox whenever phone & email contacts are hidden.
            </span>
          </div>
        </Card>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#2563eb] px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50 shadow-xs"
          >
            {busy ? 'Saving...' : 'Save All Plan & Billing Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}
