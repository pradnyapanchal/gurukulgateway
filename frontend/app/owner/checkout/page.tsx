'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useEffect } from 'react'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import { setActiveSubscription } from '@/lib/subscription'
import { UnifiedGatewayCheckout } from '@/components/shared/UnifiedGatewayCheckout'

const PLAN_RATES: Record<string, { name: string; monthly: number; yearly: number }> = {
  free: { name: 'Free Starter', monthly: 0, yearly: 0 },
  basic: { name: 'Basic Plan', monthly: 499, yearly: 4999 },
  premium: { name: 'Premium Plan', monthly: 1499, yearly: 14999 },
  enterprise: { name: 'Enterprise Plan', monthly: 2999, yearly: 29999 },
}

const DEFAULT_PLAN = { name: 'Basic Plan', monthly: 499, yearly: 4999 }

function CheckoutContent() {
  const searchParams = useSearchParams()
  const planKey = searchParams.get('plan') || 'basic'
  const term = (searchParams.get('term') === 'monthly' ? 'monthly' : 'yearly') as 'monthly' | 'yearly'

  const { owner, primarySchool } = useOwner()
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle')
  const [invoiceId, setInvoiceId] = useState<string | null>(null)
  const [checkoutErr, setCheckoutErr] = useState('')
  const [livePlan, setLivePlan] = useState<{ name: string; monthly: number; yearly: number } | null>(null)
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent?: number; discountAmount?: number } | null>(null)
  const [couponMsg, setCouponMsg] = useState('')

  useEffect(() => {
    api<{ data?: any[] }>('/plans')
      .then((res) => {
        const list = res?.data || []
        const found = list.find((p: any) => String(p.code || p.key || '').toLowerCase() === planKey.toLowerCase())
        if (found) {
          setLivePlan({
            name: found.name,
            monthly: Number(found.priceMonthly ?? found.price ?? 0),
            yearly: Number(found.priceYearly ?? found.price ?? 0),
          })
        }
      })
      .catch(() => null)
  }, [planKey])

  const planInfo = livePlan ?? (planKey in PLAN_RATES ? PLAN_RATES[planKey] : undefined) ?? DEFAULT_PLAN
  const rawBasePrice = term === 'yearly' ? planInfo.yearly : planInfo.monthly
  const couponDiscount = appliedCoupon
    ? appliedCoupon.discountPercent
      ? Math.round(rawBasePrice * (appliedCoupon.discountPercent / 100))
      : Number(appliedCoupon.discountAmount || 0)
    : 0
  const basePrice = Math.max(0, rawBasePrice - couponDiscount)
  const gstAmount = Math.round(basePrice * 0.18)
  const totalAmount = basePrice + gstAmount

  const ggRef = searchParams.get('gg_ref') || ''
  useEffect(() => {
    if (!ggRef) return
    const params: Record<string, string> = { order_ref: ggRef }
    ;['payment_id', 'payment_request_id', 'stripe_session_id', 'cf_order_id', 'txnid', 'status', 'hash', 'mac', 'amount', 'productinfo', 'firstname', 'email', 'mihpayid'].forEach((k) => {
      const val = searchParams.get(k)
      if (val) params[k] = val
    })
    const call =
      params.payment_id || params.stripe_session_id || params.cf_order_id || params.hash
        ? api<any>('/payments/verify', 'POST', params)
        : api<any>(`/payments/status?ref=${encodeURIComponent(ggRef)}`)
    call
      .then((res) => {
        const d = res?.data || res
        if (d?.status === 'paid' || d?.status === 'success' || d?.verified) {
          setActiveSubscription(primarySchool?.id, planKey, term)
          setInvoiceId(d.invoice_number || d.transaction_id || ggRef)
          setStatus('success')
        }
      })
      .catch(() => {})
  }, [ggRef, searchParams, primarySchool?.id, planKey, term])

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

  async function handleRazorpayPayment() {
    setStatus('processing')
    setCheckoutErr('')
    try {
      const orderRes: any = await api('/owner/razorpay/create-order', 'POST', {
        planCode: planKey,
        term,
        schoolId: primarySchool?.id,
      })
      if (orderRes?.freePlan) {
        setActiveSubscription(primarySchool?.id, 'free', term)
        setStatus('success')
        return
      }
      if (!orderRes?.order_id || !orderRes?.key_id) {
        setCheckoutErr(orderRes?.error || 'Razorpay keys not configured.')
        setStatus('idle')
        return
      }
      const loaded = await loadRazorpayScript()
      if (!loaded) {
        setCheckoutErr('Failed to load Razorpay Checkout.')
        setStatus('idle')
        return
      }
      const rzp = new (window as any).Razorpay({
        key: orderRes.key_id,
        amount: orderRes.amount,
        currency: orderRes.currency || 'INR',
        name: 'GurukulGateway',
        description: `${orderRes.planName || planInfo.name} (${term})`,
        order_id: orderRes.order_id,
        prefill: orderRes.prefill || {},
        theme: { color: '#1b1f7a' },
        handler: async (response: any) => {
          try {
            const vRes: any = await api('/owner/razorpay/verify', 'POST', {
              planCode: planKey,
              term,
              schoolId: primarySchool?.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            if (vRes?.success) {
              setActiveSubscription(primarySchool?.id, planKey, term)
              setInvoiceId(vRes.invoiceNumber || response.razorpay_payment_id)
              setStatus('success')
            } else {
              setCheckoutErr(vRes?.error || 'Payment verification failed.')
              setStatus('failed')
            }
          } catch (e: any) {
            setCheckoutErr(e?.message || 'Payment verification failed.')
            setStatus('failed')
          }
        },
        modal: {
          ondismiss: () => setStatus('idle'),
        },
      })
      rzp.open()
    } catch (e: any) {
      setCheckoutErr(e?.message || 'Unable to start Razorpay checkout.')
      setStatus('idle')
    }
  }

  if (!owner) return null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs font-semibold text-blue-950 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xl">🔒</span>
          <div>
            <p className="font-bold">Encrypted Subscription Billing</p>
            <p className="text-[11px] font-normal text-blue-900">
              Your school subscription plan, featured listing boost, and GST invoice activate immediately after verified payment.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-blue-200 px-2.5 py-0.5 text-[10px] font-black uppercase text-blue-900">
          SECURE CHECKOUT
        </span>
      </div>

      {status === 'success' ? (
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="grid size-14 mx-auto place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
            ✓
          </div>
          <h2 className="text-xl font-bold text-navy">Subscription Activated!</h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            Your subscription has been updated to <strong>{planInfo.name}</strong> ({term}).
            Your official GST invoice has been generated and saved under Invoices &amp; Billing.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 font-mono">
            Invoice Reference: {invoiceId}
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/owner/billing"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Invoices &amp; Billing
            </Link>
            <Link
              href="/owner/dashboard"
              className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand/90"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      ) : status === 'failed' ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="grid size-14 mx-auto place-items-center rounded-full bg-rose-100 text-2xl text-rose-700">
            ✕
          </div>
          <h2 className="text-xl font-bold text-navy">Payment Not Completed</h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            The payment was declined or cancelled. Your existing subscription remains unchanged.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand/90"
            >
              Retry Payment
            </button>
            <Link
              href="/owner/subscription"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Plans
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div>
            <h1 className="text-xl font-bold text-navy">Order Summary</h1>
            <p className="text-xs text-slate-500">Review your subscription plan, apply any promo coupon, and choose a payment gateway.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Promo / Coupon Code"
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs uppercase w-44"
            />
            <button
              type="button"
              onClick={async () => {
                const code = couponInput.trim().toUpperCase()
                if (!code) { setAppliedCoupon(null); setCouponMsg(''); return }
                try {
                  const res: any = await api('/owner/billing/validate-coupon', 'POST', { code, amount: rawBasePrice })
                  if (res?.valid) {
                    setAppliedCoupon({ code: res.code, discountPercent: res.discountPercent, discountAmount: res.discountAmount })
                    setCouponMsg(`Applied ${res.code} (${res.discountPercent ? `${res.discountPercent}% off` : `₹${res.discountAmount} off`})`)
                  } else {
                    setAppliedCoupon(null); setCouponMsg(res?.error || 'Invalid coupon code.')
                  }
                } catch (e: unknown) {
                  setAppliedCoupon(null)
                  setCouponMsg(e instanceof Error ? e.message : 'Invalid coupon code.')
                }
              }}
              className="rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              Apply Coupon
            </button>
            {couponMsg && <span className={`text-[11px] font-semibold ${appliedCoupon ? 'text-emerald-700' : 'text-rose-600'}`}>{couponMsg}</span>}
          </div>

          <div className="space-y-3 border-y border-slate-100 py-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-navy">{planInfo.name} ({term})</span>
              <span className="font-semibold text-slate-800">₹{rawBasePrice.toLocaleString()}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex items-center justify-between text-emerald-700">
                <span>Coupon Discount ({appliedCoupon?.code})</span>
                <span>-₹{couponDiscount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-slate-500">
              <span>GST (18%)</span>
              <span>₹{gstAmount.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-sm font-bold text-navy pt-2 border-t border-slate-100">
              <span>Total Amount</span>
              <span>₹{totalAmount.toLocaleString()}</span>
            </div>
          </div>

          {checkoutErr && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {checkoutErr}
            </div>
          )}

          <div className="space-y-4">
            <UnifiedGatewayCheckout
              purpose="subscription"
              planCode={planKey}
              term={term}
              schoolId={primarySchool?.id}
              amountInr={basePrice}
              couponCode={appliedCoupon?.code}
              description={`${planInfo.name} (${term})`}
              payerName={owner?.firstName ? `${owner.firstName} ${owner.lastName || ''}`.trim() : (primarySchool?.name || 'School Owner')}
              payerEmail={owner?.email || 'billing@gurukulgateway.com'}
              payerPhone={owner?.phone || '9999999999'}
              returnPath="/owner/checkout"
              onSuccess={(res) => {
                setActiveSubscription(primarySchool?.id, planKey, term)
                setInvoiceId(res.invoice_number || res.transaction_id || res.order_ref)
                setStatus('success')
              }}
              onPendingUpi={(res) => {
                setInvoiceId(res.order_ref)
                setCheckoutErr(res.message || 'UPI UTR submitted for Super Admin approval.')
              }}
              onError={(e) => setCheckoutErr(e)}
            />

            <button
              type="button"
              disabled={status === 'processing'}
              onClick={handleRazorpayPayment}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-60"
            >
              {status === 'processing' ? 'Starting Razorpay...' : `Direct Razorpay Checkout (₹${totalAmount.toLocaleString()})`}
            </button>

            <div className="text-center pt-2">
              <Link
                href="/owner/subscription"
                className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
              >
                Cancel and return to plans
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function OwnerCheckoutPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[40vh] place-items-center text-sm text-slate-500">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  )
}
