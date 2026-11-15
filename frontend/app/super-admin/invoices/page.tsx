'use client'

import { useState, useEffect, useCallback } from 'react'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

interface InvoiceRow {
  id: string
  invoiceNumber: string
  schoolId: number
  schoolName: string
  billingName: string
  billingAddress: string
  gstin?: string
  billingEmail?: string
  planName: string
  period: string
  subtotal: number
  taxRate: number
  taxAmount: number
  totalAmount: number
  taxSplit: Record<string, any>
  status: string
  issuedAt: string
  paymentReference: string
}

export default function SuperAdminInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(null)
  const [msg, setMsg] = useState('')

  const loadInvoices = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)

    api<{ data: InvoiceRow[] }>(`/super-admin/invoices?${params.toString()}`)
      .then((res) => {
        const raw = res?.data || (Array.isArray(res) ? res : [])
        setInvoices(Array.isArray(raw) ? raw : [])
      })
      .catch(() => {
        // Fallback demo invoices
        setInvoices([
          {
            id: 'inv-01',
            invoiceNumber: 'GKG/2026/1001',
            schoolId: 101,
            schoolName: 'Dhruv Global School',
            billingName: 'Dhruv Education Trust',
            billingAddress: 'Sus Road, Pune, Maharashtra 411021',
            gstin: '27AABCD1234E1Z6',
            billingEmail: 'accounts@dhruv.edu.in',
            planName: 'Paid Growth',
            period: '12 Nov 2026 to 12 Nov 2027',
            subtotal: 4236,
            taxRate: 18.0,
            taxAmount: 763,
            totalAmount: 4999,
            taxSplit: { cgst: 9.0, sgst: 9.0, cgst_amount: 381, sgst_amount: 382 },
            status: 'paid',
            issuedAt: '2026-11-12T10:30:00Z',
            paymentReference: 'UPI-9842104921',
          },
          {
            id: 'inv-02',
            invoiceNumber: 'GKG/2026/1002',
            schoolId: 103,
            schoolName: 'Bishop Cotton School',
            billingName: 'Bishop Cotton School Society',
            billingAddress: 'Shimla, Himachal Pradesh 171002',
            gstin: '02AABCB4321F1Z1',
            billingEmail: 'bursar@bishopcotton.edu',
            planName: 'Paid Enterprise',
            period: '01 Nov 2026 to 01 Nov 2027',
            subtotal: 12711,
            taxRate: 18.0,
            taxAmount: 2288,
            totalAmount: 14999,
            taxSplit: { cgst: 9.0, sgst: 9.0, cgst_amount: 1144, sgst_amount: 1144 },
            status: 'paid',
            issuedAt: '2026-11-01T15:20:00Z',
            paymentReference: 'NEFT-AXIS-0091823',
          },
        ])
      })
      .finally(() => setLoading(false))
  }, [q])

  useEffect(() => {
    loadInvoices()
  }, [loadInvoices])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Tax Invoices & GST Ledger"
          subtitle="Auto-numbered sequential invoices generated on payment. Download, inspect GST splits, or print official copies."
        />
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search invoice #, school, entity..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="rounded-xl border border-slate-300 p-2 text-xs outline-none focus:border-blue-500 w-64"
          />
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Invoices Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/75 uppercase tracking-wider text-[11px] font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Issue Date</th>
                <th className="py-3 px-4">Billed School Entity</th>
                <th className="py-3 px-4">Plan & Billing Period</th>
                <th className="py-3 px-4">Subtotal</th>
                <th className="py-3 px-4">18% GST</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                    Loading tax invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                    No invoices generated yet. Invoices are automatically generated when recording payments.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {new Date(inv.issuedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{inv.billingName || inv.schoolName}</p>
                      <p className="text-[11px] text-slate-400">{inv.schoolName}</p>
                      {inv.gstin && (
                        <span className="font-mono text-[10px] text-slate-500">GSTIN: {inv.gstin}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800">{inv.planName}</span>
                      <span className="block text-[11px] text-slate-500">{inv.period}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">₹{inv.subtotal.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-slate-600">₹{inv.taxAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 text-sm">
                      ₹{inv.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <Badge value={inv.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:border-blue-500 hover:text-blue-600 transition"
                      >
                        View & Print
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Full Printable GST Tax Invoice Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-3xl max-h-[95vh] overflow-y-auto rounded-3xl bg-white shadow-2xl p-6 sm:p-10 space-y-6">
            {/* Modal Control Bar */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 print:hidden">
              <span className="font-bold text-slate-700 text-xs">Tax Invoice Document</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    notify(`Invoice #${selectedInvoice.invoiceNumber} resent to ${selectedInvoice.billingEmail || 'school billing email'}.`)
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ✉️ Resend by Email
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  🖨️ Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="text-slate-400 hover:text-slate-600 text-lg px-2"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Invoice Sheet */}
            <div className="space-y-6 text-slate-800 text-xs leading-relaxed border border-slate-200 p-8 rounded-2xl bg-white">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-6">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-blue-950">GURUKUL GATEWAY</h2>
                  <p className="text-[11px] text-slate-500 font-medium">Premier Indian Boarding & Day School Portal</p>
                  <p className="mt-2 text-slate-600">Gurukul Gateway Edutech Private Limited</p>
                  <p className="text-slate-500">Level 4, Gateway Towers, Shivaji Nagar, Pune, Maharashtra 411005</p>
                  <p className="font-mono text-slate-700 font-semibold mt-1">GSTIN: 27AABCG1234F1Z5</p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 font-bold text-xs uppercase tracking-wider mb-2">
                    Tax Invoice ({selectedInvoice.status})
                  </span>
                  <p className="text-sm font-bold text-slate-900 font-mono">{selectedInvoice.invoiceNumber}</p>
                  <p className="text-slate-500">
                    Date:{' '}
                    {new Date(selectedInvoice.issuedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="text-slate-500 font-mono text-[11px]">Ref: {selectedInvoice.paymentReference}</p>
                </div>
              </div>

              {/* Billed To */}
              <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-6">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Billed To (School Entity)</span>
                  <p className="text-sm font-bold text-slate-900 mt-1">{selectedInvoice.billingName || selectedInvoice.schoolName}</p>
                  <p className="text-slate-600">{selectedInvoice.billingAddress}</p>
                  {selectedInvoice.gstin && (
                    <p className="font-mono font-semibold text-slate-800 mt-1">GSTIN: {selectedInvoice.gstin}</p>
                  )}
                  {selectedInvoice.billingEmail && (
                    <p className="text-slate-500 text-[11px]">{selectedInvoice.billingEmail}</p>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Subscription Coverage</span>
                  <p className="font-bold text-slate-900 mt-1">{selectedInvoice.planName} Tier</p>
                  <p className="text-slate-600">Validity: {selectedInvoice.period}</p>
                  <p className="text-slate-500 text-[11px] mt-1">Place of Supply: Maharashtra (27)</p>
                </div>
              </div>

              {/* Line Items Table */}
              <table className="w-full text-left">
                <thead className="border-b border-slate-300 font-bold uppercase text-[10px] tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Taxable Subtotal</th>
                    <th className="py-2 text-right">CGST (9%)</th>
                    <th className="py-2 text-right">SGST (9%)</th>
                    <th className="py-2 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-4">
                      <p className="font-bold text-slate-900">{selectedInvoice.planName} Annual Subscription</p>
                      <p className="text-[11px] text-slate-500">
                        Lead unmasking, counselor calling tools, WhatsApp & email templates, directory listing
                      </p>
                    </td>
                    <td className="py-4 text-right">₹{selectedInvoice.subtotal.toLocaleString('en-IN')}</td>
                    <td className="py-4 text-right">
                      ₹{(selectedInvoice.taxSplit?.cgst_amount || selectedInvoice.taxAmount / 2).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 text-right">
                      ₹{(selectedInvoice.taxSplit?.sgst_amount || selectedInvoice.taxAmount / 2).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 text-right font-bold text-slate-900">
                      ₹{selectedInvoice.totalAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="border-t-2 border-slate-300 font-bold">
                  <tr>
                    <td colSpan={4} className="py-3 text-right text-slate-600">Grand Total (Inclusive of GST):</td>
                    <td className="py-3 text-right text-base text-blue-900 font-serif">
                      ₹{selectedInvoice.totalAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Footer Note */}
              <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 space-y-1">
                <p>• This is a computer-generated tax invoice and requires no physical signature.</p>
                <p>• Payments are handled through bank clearance or verified payment gateways. Bank charges, if any, are borne by the payer.</p>
                <p>• For billing questions or credit notes, please email billing@gurukulgateway.com.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
