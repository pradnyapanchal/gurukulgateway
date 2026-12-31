'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { api } from '@/lib/admin-api'

export interface ActiveGatewayOption {
  id: string
  provider: string
  display_name: string
  is_default: boolean
  is_sandbox: boolean
  public_key?: string | undefined
  upi_id?: string | undefined
  beneficiary_name?: string | undefined
  supported_methods?: string[] | undefined
}

export interface UnifiedCheckoutResult {
  status: 'paid' | 'pending' | 'failed'
  order_ref: string
  transaction_id?: string | undefined
  invoice_number?: string | undefined
  amount_inr?: number | undefined
  utr_number?: string | undefined
  message?: string | undefined
}

interface Props {
  purpose: 'subscription' | 'custom_pay' | 'application_fee'
  amountInr: number
  planCode?: string | undefined
  term?: 'monthly' | 'yearly' | undefined
  schoolId?: string | number | undefined
  couponCode?: string | undefined
  description?: string | undefined
  payerName: string
  payerEmail: string
  payerPhone: string
  includeGst?: boolean | undefined
  returnPath?: string | undefined
  buttonLabel?: string | undefined
  disabled?: boolean | undefined
  onSuccess?: ((res: UnifiedCheckoutResult) => void) | undefined
  onPendingUpi?: ((res: UnifiedCheckoutResult) => void) | undefined
  onError?: ((err: string) => void) | undefined
}

const PROVIDER_META: Record<string, { label: string; hint: string; badge: string }> = {
  razorpay: { label: 'Razorpay', hint: 'UPI, Cards, NetBanking & Wallets', badge: 'Instant' },
  instamojo: { label: 'Instamojo', hint: 'Cards, UPI & NetBanking (Hosted)', badge: 'Hosted' },
  payu: { label: 'PayU', hint: 'Cards, NetBanking, UPI & EMI', badge: 'Hosted' },
  cashfree: { label: 'Cashfree', hint: 'UPI AutoPay, Cards & NetBanking', badge: 'Instant' },
  stripe: { label: 'Stripe', hint: 'International & Domestic Cards', badge: 'Global' },
  upi: { label: 'Direct UPI QR', hint: 'Scan & Enter 12-Digit UTR Reference', badge: 'QR' },
}

function submitPostForm(actionUrl: string, fields: Record<string, string>) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = actionUrl
  Object.entries(fields).forEach(([k, v]) => {
    const inp = document.createElement('input')
    inp.type = 'hidden'
    inp.name = k
    inp.value = String(v ?? '')
    form.appendChild(inp)
  })
  document.body.appendChild(form)
  form.submit()
}

export function UnifiedGatewayCheckout({
  purpose,
  amountInr,
  planCode,
  term = 'yearly',
  schoolId,
  couponCode,
  description,
  payerName,
  payerEmail,
  payerPhone,
  includeGst = true,
  returnPath = '/pay',
  buttonLabel,
  disabled = false,
  onSuccess,
  onPendingUpi,
  onError,
}: Props) {
  const [gateways, setGateways] = useState<ActiveGatewayOption[]>([])
  const [checkoutMode, setCheckoutMode] = useState<'single' | 'multi'>('multi')
  const [selectedId, setSelectedId] = useState<string>('')
  const [loadingGws, setLoadingGws] = useState(true)
  const [busy, setBusy] = useState(false)

  const [upiSession, setUpiSession] = useState<{
    order_ref: string
    upi_id: string
    payee_name: string
    upi_uri: string
    qr_url: string
    amount_inr: number
  } | null>(null)
  const [utrInput, setUtrInput] = useState('')
  const [copiedUpi, setCopiedUpi] = useState(false)

  useEffect(() => {
    let live = true
    api<{ data?: { checkout_mode?: string; gateways?: ActiveGatewayOption[] } }>('/payments/active-gateways')
      .then((res) => {
        if (!live) return
        const list = res?.data?.gateways || []
        setGateways(list)
        setCheckoutMode(res?.data?.checkout_mode === 'single' ? 'single' : 'multi')
        const def = list.find((g) => g.is_default) || list[0]
        if (def) setSelectedId(def.id)
      })
      .catch(() => {
        if (live) setGateways([])
      })
      .finally(() => {
        if (live) setLoadingGws(false)
      })
    return () => {
      live = false
    }
  }, [])

  const selectedGw = gateways.find((g) => g.id === selectedId) || gateways[0] || null

  async function loadRazorpayScript(): Promise<boolean> {
    if (typeof window === 'undefined') return false
    if ((window as any).Razorpay) return true
    return new Promise((resolve) => {
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = () => resolve(true)
      s.onerror = () => resolve(false)
      document.body.appendChild(s)
    })
  }

  const handlePayNow = async () => {
    if (busy || disabled) return
    if (!selectedGw) {
      onError?.('No active payment gateway is enabled in Super Admin.')
      return
    }
    setBusy(true)
    try {
      const res: any = await api('/payments/create-checkout', 'POST', {
        purpose,
        gateway: selectedGw.provider,
        gateway_id: selectedGw.id,
        planCode,
        term,
        schoolId,
        coupon_code: couponCode || undefined,
        amount_inr: amountInr,
        description,
        payer_name: payerName,
        payer_email: payerEmail,
        payer_phone: payerPhone,
        include_gst: includeGst,
        return_origin: typeof window !== 'undefined' ? window.location.origin : '',
        return_path: returnPath,
      })

      const d = res?.data || res || {}
      if (d.free_plan) {
        onSuccess?.({ status: 'paid', order_ref: 'FREE', message: 'Free plan ready.' })
        setBusy(false)
        return
      }

      if (d.mode === 'sdk' && d.provider === 'razorpay') {
        const ok = await loadRazorpayScript()
        if (!ok) {
          onError?.('Unable to load Razorpay Checkout.')
          setBusy(false)
          return
        }
        const rzp = new (window as any).Razorpay({
          key: d.key_id,
          amount: d.amount,
          currency: d.currency || 'INR',
          name: 'GurukulGateway',
          description: description || 'GurukulGateway Payment',
          order_id: d.order_id,
          prefill: d.prefill || { name: payerName, email: payerEmail, contact: payerPhone },
          theme: { color: '#1b1f7a' },
          handler: async (rsp: any) => {
            try {
              const vRes: any = await api('/payments/verify', 'POST', {
                order_ref: d.order_ref,
                gateway_order_id: rsp.razorpay_order_id,
                razorpay_order_id: rsp.razorpay_order_id,
                razorpay_payment_id: rsp.razorpay_payment_id,
                razorpay_signature: rsp.razorpay_signature,
              })
              onSuccess?.(vRes?.data || vRes)
            } catch (ve: any) {
              onError?.(ve?.message || 'Razorpay verification failed.')
            } finally {
              setBusy(false)
            }
          },
          modal: { ondismiss: () => setBusy(false) },
        })
        rzp.open()
        return
      }

      if (d.mode === 'post_form' && d.action_url && d.form_fields) {
        submitPostForm(d.action_url, d.form_fields)
        return
      }

      if ((d.mode === 'redirect' || d.mode === 'cashfree_sdk') && d.redirect_url) {
        window.location.href = d.redirect_url
        return
      }

      if (d.mode === 'upi_qr') {
        setUpiSession({
          order_ref: d.order_ref,
          upi_id: d.upi_id,
          payee_name: d.payee_name,
          upi_uri: d.upi_uri,
          qr_url: d.qr_url,
          amount_inr: d.amount_inr,
        })
        setBusy(false)
        return
      }

      onError?.('Gateway returned an unexpected response.')
      setBusy(false)
    } catch (e: any) {
      onError?.(e?.message || 'Could not start payment.')
      setBusy(false)
    }
  }

  const handleUpiUtrSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!upiSession) return
    if (utrInput.trim().length < 6) {
      onError?.('Please enter a valid 6–24 character UPI UTR / Reference number.')
      return
    }
    setBusy(true)
    try {
      const res: any = await api('/payments/verify', 'POST', {
        order_ref: upiSession.order_ref,
        utr_number: utrInput.trim(),
      })
      setUpiSession(null)
      setUtrInput('')
      onPendingUpi?.(res?.data || res)
    } catch (err: any) {
      onError?.(err?.message || 'Could not submit UPI UTR.')
    } finally {
      setBusy(false)
    }
  }

  if (loadingGws) {
    return (
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
        Loading active payment options...
      </div>
    )
  }

  if (purpose === 'subscription' && amountInr <= 0) {
    return (
      <button
        type="button"
        onClick={() => void handlePayNow()}
        disabled={busy || disabled}
        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
      >
        {busy ? 'Activating Free Plan...' : 'Activate Free Starter Plan'}
      </button>
    )
  }

  if (gateways.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900">
        No online payment gateway is active yet. Enable Razorpay, Instamojo, PayU, Cashfree, Stripe, or UPI in Super Admin → <strong>Payments &amp; Gateways</strong>.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            {checkoutMode === 'multi' && gateways.length > 1 ? 'Choose Payment Method' : 'Active Payment Gateway'}
          </span>
          <span className="text-[10px] font-semibold text-emerald-700">✓ Server-Verified Checkout</span>
        </div>

        <div className={`grid gap-2.5 ${gateways.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {gateways.map((gw) => {
            const meta = PROVIDER_META[gw.provider] || { label: gw.provider.toUpperCase(), hint: 'Online Payment', badge: 'Verified' }
            const active = selectedGw?.id === gw.id
            return (
              <button
                key={gw.id}
                type="button"
                onClick={() => {
                  setSelectedId(gw.id)
                  setUpiSession(null)
                }}
                className={`text-left p-3 rounded-xl border transition flex items-start justify-between gap-2 cursor-pointer ${
                  active
                    ? 'border-[#1b1f7a] bg-indigo-50/70 ring-2 ring-[#1b1f7a]/20'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 truncate">{gw.display_name || meta.label}</span>
                    {gw.is_sandbox && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase">
                        Test
                      </span>
                    )}
                    {gw.is_default && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[9px] font-bold uppercase">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 mb-0 line-clamp-1">{meta.hint}</p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                  {meta.badge}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {upiSession ? (
        <form onSubmit={handleUpiUtrSubmit} className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-indigo-950">Scan &amp; Pay ₹{upiSession.amount_inr.toLocaleString('en-IN')}</span>
            <span className="text-[10px] font-mono text-indigo-700">Ref: {upiSession.order_ref}</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <img
              src={upiSession.qr_url}
              alt="UPI QR Code"
              width={150}
              height={150}
              className="w-36 h-36 rounded-xl border border-indigo-200 bg-white p-1.5 shrink-0"
            />
            <div className="space-y-2 text-xs text-slate-700 w-full min-w-0">
              <div className="font-semibold text-slate-900">{upiSession.payee_name}</div>
              <div className="flex items-center gap-2 flex-wrap">
                <code className="px-2 py-1 rounded bg-white border border-slate-200 font-mono text-[11px] text-slate-900 break-all">
                  {upiSession.upi_id}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(upiSession.upi_id)
                    setCopiedUpi(true)
                    setTimeout(() => setCopiedUpi(false), 2000)
                  }}
                  className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedUpi ? 'Copied' : 'Copy UPI'}
                </button>
              </div>
              <a
                href={upiSession.upi_uri}
                className="inline-block text-[11px] font-bold text-[#1b1f7a] hover:underline sm:hidden"
              >
                Open UPI App →
              </a>
              <div className="pt-1">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Enter 12-Digit UPI UTR / Transaction Reference *
                </label>
                <input
                  required
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="e.g. 432910984512"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 justify-end pt-1">
            <button
              type="button"
              onClick={() => setUpiSession(null)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Submitting...' : '✓ Submit UTR for Approval'}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => void handlePayNow()}
          disabled={busy || disabled || !selectedGw}
          className="w-full py-3 px-4 rounded-xl bg-[#1b1f7a] hover:bg-[#141862] text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer disabled:opacity-50"
        >
          {busy
            ? 'Processing...'
            : buttonLabel || `Pay Securely via ${selectedGw?.display_name || selectedGw?.provider?.toUpperCase()}`}
        </button>
      )}
    </div>
  )
}
