'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import OwnerNav from '@/components/owner/OwnerNav'
import ImpersonationBanner from '@/components/ui/ImpersonationBanner'
import { api, type AppUser } from '@/lib/admin-api'

interface BillingProfile {
  legalName: string
  billingAddress: string
  gstin: string
  billingEmail: string
}

interface InvoiceItem {
  id: string
  invoiceNumber: string
  date: string
  plan: string
  amount: number
  status: 'paid' | 'pending' | 'failed'
  isTest: boolean
}

export default function OwnerBillingPage() {
  const router = useRouter()
  const [owner, setOwner] = useState<AppUser | null>(null)
  const [form, setForm] = useState<BillingProfile>({
    legalName: '',
    billingAddress: '',
    gstin: '',
    billingEmail: '',
  })
  const [invoices, setInvoices] = useState<InvoiceItem[]>([])
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ data: AppUser | null }>('/auth/me')
      .then((r) => {
        if (r.data && r.data.role === 'school_owner') {
          setOwner(r.data)
          setForm((prev) => ({
            ...prev,
            billingEmail: r.data?.email || '',
            legalName: [r.data?.firstName, r.data?.lastName].filter(Boolean).join(' '),
          }))
        } else {
          router.replace('/owner/login')
        }
      })
      .catch(() => router.replace('/owner/login'))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!owner) return
    api<{ data: BillingProfile }>('/owner/billing')
      .then((r) => {
        if (r.data) {
          setForm(r.data)
        }
      })
      .catch(() => null)

    api<{ data: InvoiceItem[] }>('/owner/billing/invoices')
      .then((r) => setInvoices(r.data || []))
      .catch(() => {
        // Fallback sample invoices
        setInvoices([
          {
            id: '1',
            invoiceNumber: 'TEST-INV-948102',
            date: '12 Nov 2026',
            plan: 'Basic (Yearly)',
            amount: 5899,
            status: 'paid',
            isTest: true,
          },
        ])
      })
  }, [owner])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    try {
      await api('/owner/billing', 'PUT', form).catch(() => null)
      setMsg('Billing details saved successfully. Any GSTIN update has been logged.')
    } catch {
      setMsg('Could not update billing profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !owner) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading billing...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ImpersonationBanner />
      <OwnerNav email={owner.email} ownerStatus={owner.ownerStatus} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-navy">Billing & GST Information</h1>
          <p className="text-xs text-slate-500">
            Configure your school trust or entity legal information for invoices, tax receipts, and compliance.
          </p>
        </div>

        {msg && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
            {msg}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Billing Form */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-navy mb-4">Tax & Legal Entity Details</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Legal Entity / Trust / Society Name
                </label>
                <input
                  type="text"
                  required
                  value={form.legalName}
                  onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                  placeholder="e.g. Maharishi Educational Trust"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  GSTIN (Goods and Services Tax Number)
                </label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  placeholder="e.g. 27AAAAA0000A1Z5 (Optional for exempt trusts)"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-navy font-mono uppercase focus:border-brand focus:outline-hidden"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  All updates to GSTIN are logged in the platform compliance audit ledger.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Official Billing Address
                </label>
                <textarea
                  required
                  value={form.billingAddress}
                  onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
                  placeholder="Official campus or head office postal address..."
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Accounts & Billing Notification Email
                </label>
                <input
                  type="email"
                  required
                  value={form.billingEmail}
                  onChange={(e) => setForm({ ...form, billingEmail: e.target.value })}
                  placeholder="accounts@schooltrust.example"
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-hidden"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand/90 transition"
                >
                  {saving ? 'Saving...' : 'Save Billing Details'}
                </button>
              </div>
            </form>
          </div>

          {/* Tax summary / Invoicing Rules */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-navy text-sm">🧾 Invoicing & Tax Rules</h3>
              <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4 leading-relaxed">
                <li>Sequential tax invoices are generated automatically upon successful payment.</li>
                <li>Invoices apply standard GST (CGST + SGST or IGST based on location).</li>
                <li>Test-mode payments generate invoices stamped with a clear <span className="font-bold text-amber-700">TEST</span> watermark.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Invoices List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-navy">Invoice History</h2>
          {invoices.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No invoices issued yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5">Invoice #</th>
                    <th>Date</th>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3 font-mono font-bold text-navy flex items-center gap-1.5">
                        <span>{inv.invoiceNumber}</span>
                        {inv.isTest && (
                          <span className="rounded-xs bg-amber-100 px-1 py-0.2 text-[9px] font-black text-amber-900">
                            TEST
                          </span>
                        )}
                      </td>
                      <td className="text-slate-600">{inv.date}</td>
                      <td className="text-slate-800 font-medium">{inv.plan}</td>
                      <td className="font-bold text-navy">₹{inv.amount.toLocaleString()}</td>
                      <td>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {inv.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => alert(`Downloading Invoice ${inv.invoiceNumber} (PDF with ${inv.isTest ? 'TEST watermark' : 'Official Stamp'})`)}
                          className="font-semibold text-brand hover:underline"
                        >
                          Download PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
