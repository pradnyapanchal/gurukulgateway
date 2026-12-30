'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import { UnifiedGatewayCheckout, type UnifiedCheckoutResult } from '@/components/shared/UnifiedGatewayCheckout'
import { api } from '@/lib/admin-api'

function PayContent() {
  const searchParams = useSearchParams()
  const qAmount = Number(searchParams.get('amount') || 0)
  const qPurpose = searchParams.get('purpose') || ''
  const ggRefReturn = searchParams.get('gg_ref') || ''

  const [payerName, setPayerName] = useState(searchParams.get('name') || '')
  const [payerEmail, setPayerEmail] = useState(searchParams.get('email') || '')
  const [payerPhone, setPayerPhone] = useState(searchParams.get('phone') || '')
  const [purposeTitle, setPurposeTitle] = useState(qPurpose || 'School Admissions & Counselling Fee')
  const [amountInput, setAmountInput] = useState(qAmount > 0 ? String(qAmount) : '2500')
  const [includeGst, setIncludeGst] = useState(true)

  const [taxRate, setTaxRate] = useState(18)
  const [result, setResult] = useState<UnifiedCheckoutResult | null>(null)
  const [errMsg, setErrMsg] = useState('')
  const [verifyingReturn, setVerifyingReturn] = useState(false)

  useEffect(() => {
    try {
      const cached = localStorage.getItem('gg_user')
      if (cached) {
        const u = JSON.parse(cached)
        if (u) {
          if (!payerName) setPayerName(u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim())
          if (!payerEmail) setPayerEmail(u.email || '')
          if (!payerPhone) setPayerPhone(u.phone || '')
        }
      }
    } catch {}
    api<{ data?: { tax_rate_percent?: number } }>('/payments/active-gateways')
      .then((res) => {
        if (res?.data?.tax_rate_percent !== undefined) setTaxRate(Number(res.data.tax_rate_percent || 0))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!ggRefReturn) return
    setVerifyingReturn(true)
    const params: Record<string, string> = { order_ref: ggRefReturn }
    ;['payment_id', 'payment_request_id', 'stripe_session_id', 'cf_order_id', 'txnid', 'status', 'hash', 'mac', 'amount', 'productinfo', 'firstname', 'email', 'mihpayid'].forEach((k) => {
      const val = searchParams.get(k)
      if (val) params[k] = val
    })

    const call =
      params.payment_id || params.stripe_session_id || params.cf_order_id || params.hash
        ? api<{ data?: UnifiedCheckoutResult }>('/payments/verify', 'POST', params)
        : api<{ data?: UnifiedCheckoutResult }>(`/payments/status?ref=${encodeURIComponent(ggRefReturn)}`)

    call
      .then((res) => {
        setResult(res?.data || (res as unknown as UnifiedCheckoutResult))
      })
      .catch((e: any) => {
        setErrMsg(e?.message || 'Could not confirm payment return status.')
      })
      .finally(() => setVerifyingReturn(false))
  }, [ggRefReturn, searchParams])

  const rawAmount = Math.max(0, Number(amountInput) || 0)
  const gstAmount = includeGst ? Math.round((rawAmount * taxRate) / 100) : 0
  const estimatedTotal = Math.round(rawAmount + gstAmount)

  const presets = [
    { label: 'Parent Counselling Pass', amt: '999', title: '1-on-1 Priority School Shortlist' },
    { label: 'Application Processing', amt: '2500', title: 'Verified School Admission Processing' },
    { label: 'School Featured Listing', amt: '4999', title: 'School Partner Onboarding Package' },
  ]

  return (
    <main className="min-h-screen bg-[#f8fafc] py-6 sm:py-8">
      <div className="container-x max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SmartBackButton variant="light" fallbackHref="/home" />
          <span className="text-xs font-semibold text-slate-600">GurukulGateway Official Payment Desk</span>
        </div>

        <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0e1f4d] to-[#1e3a8a] p-5 sm:p-7 text-white shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-bold text-[#0e1f4d]">
            Direct &amp; Verified Checkout
          </span>
          <h1 className="mt-2 text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight">
            Pay Online — GurukulGateway
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-white/85 max-w-2xl">
            Pay counselling fees, school registration deposits, or partner invoices safely using Razorpay, Instamojo, PayU, Cashfree, Stripe, or UPI QR.
          </p>
        </div>

        {verifyingReturn ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-[#0e1f4d]">
            Verifying gateway signature and preparing your official receipt...
          </div>
        ) : result ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm max-w-2xl mx-auto space-y-5">
            <div className="flex items-start gap-3">
              <span className={`grid size-10 place-items-center rounded-full text-lg font-bold shrink-0 ${result.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                {result.status === 'paid' ? '✓' : '◷'}
              </span>
              <div>
                <h2 className="text-xl font-bold text-[#0e1f4d]">
                  {result.status === 'paid' ? 'Payment Verified & Confirmed' : 'UPI Reference Submitted for Approval'}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {result.message || 'Your transaction is recorded securely with an official invoice number.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs">
              <div><span className="text-slate-500 block">Order / Txn ID</span><strong className="font-mono text-slate-900">{result.transaction_id || result.order_ref}</strong></div>
              <div><span className="text-slate-500 block">Invoice Number</span><strong className="text-[#1b1f7a]">{result.invoice_number || 'Pending Approval'}</strong></div>
              <div><span className="text-slate-500 block">Amount</span><strong className="text-slate-900">₹{(result.amount_inr || estimatedTotal).toLocaleString('en-IN')}</strong></div>
              <div><span className="text-slate-500 block">Status</span><strong className="uppercase text-emerald-700">{result.status}</strong></div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-[#0e1f4d] text-white text-xs font-bold cursor-pointer"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Make Another Payment
              </button>
              <Link href="/home" className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            <div className="lg:col-span-3 rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-[#0e1f4d]">1. Payer &amp; Fee Details</h2>
                <span className="text-[11px] font-semibold text-emerald-700">No login required</span>
              </div>

              {errMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {errMsg}
                </div>
              )}

              {!qAmount && (
                <div className="flex flex-wrap gap-2">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setAmountInput(p.amt)
                        setPurposeTitle(p.title)
                      }}
                      className="px-3 py-1.5 rounded-full border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-[11px] font-semibold text-[#0e1f4d] cursor-pointer"
                    >
                      {p.label} · ₹{p.amt}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Full Name / School Name *</label>
                  <input
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Parent Name or School"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Email Address (for Receipt) *</label>
                  <input
                    type="email"
                    required
                    value={payerEmail}
                    onChange={(e) => setPayerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Amount (₹ INR) *</label>
                  <input
                    type="number"
                    min={1}
                    max={5000000}
                    required
                    readOnly={qAmount > 0}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">Payment Purpose / Notes</label>
                  <input
                    value={purposeTitle}
                    onChange={(e) => setPurposeTitle(e.target.value)}
                    placeholder="Counselling fee, registration deposit, or listing invoice"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                <input type="checkbox" checked={includeGst} onChange={(e) => setIncludeGst(e.target.checked)} />
                Include {taxRate}% GST Tax Invoice
              </label>
            </div>

            <div className="lg:col-span-2 rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
              <h2 className="text-base font-bold text-[#0e1f4d] border-b border-slate-100 pb-3">2. Order Summary</h2>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Purpose</span><span className="font-semibold text-slate-900 text-right max-w-[60%] truncate">{purposeTitle}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Base Amount</span><span className="font-semibold text-slate-900">₹{rawAmount.toLocaleString('en-IN')}</span></div>
                {includeGst && (
                  <div className="flex justify-between"><span className="text-slate-500">GST ({taxRate}%)</span><span className="font-semibold text-slate-900">₹{gstAmount.toLocaleString('en-IN')}</span></div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-[#0e1f4d]">
                  <span>Total Payable</span>
                  <span>₹{estimatedTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <UnifiedGatewayCheckout
                purpose="custom_pay"
                amountInr={rawAmount}
                description={purposeTitle}
                payerName={payerName}
                payerEmail={payerEmail}
                payerPhone={payerPhone}
                includeGst={includeGst}
                returnPath="/pay"
                disabled={!payerName.trim() || !payerEmail.trim() || rawAmount < 1}
                onSuccess={(res) => setResult(res)}
                onPendingUpi={(res) => setResult(res)}
                onError={(e) => setErrMsg(e)}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

export default function PublicPayPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-sm text-slate-500">Loading payment desk...</div>}>
      <PayContent />
    </Suspense>
  )
}
