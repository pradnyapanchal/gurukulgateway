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

  const planInfo = (planKey in PLAN_RATES ? PLAN_RATES[planKey] : undefined) ?? DEFAULT_PLAN
  const basePrice = term === 'yearly' ? planInfo.yearly : planInfo.monthly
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

  async function handleSimulatedPayment(success: boolean) {
    setStatus('processing')
    try {
      const generatedInvoice = `TEST-INV-${Date.now().toString().slice(-6)}`
      if (success) {
        // Activate subscription in sandbox session cleanly (live activation uses Razorpay verify above)
        setActiveSubscription(primarySchool?.id, planKey, term)
        setInvoiceId(generatedInvoice)
        setStatus('success')
      } else {
        setStatus('failed')
      }
    } catch {
      setStatus('failed')
    }
  }

  if (!owner) return null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Test Mode Prominent Banner */}
      <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-4 text-xs font-semibold text-amber-950 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧪</span>
          <div>
            <p className="font-bold">Test Payment Gateway Simulation Mode</p>
            <p className="text-[11px] font-normal text-amber-900">
              PAYMENT_MODE=test. No real money or credit card information is required.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-900">
          TEST ENVIRONMENT
        </span>
      </div>

      {status === 'success' ? (
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="grid size-14 mx-auto place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
            ✓
          </div>
          <h2 className="text-xl font-bold text-navy">Test Payment Succeeded!</h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            Your subscription has been updated to <strong>{planInfo.name}</strong> ({term}).
            A test invoice has been generated with a <code className="bg-slate-100 px-1 py-0.5 rounded font-bold">TEST</code> watermark.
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
          <h2 className="text-xl font-bold text-navy">Simulated Payment Failed</h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            The test transaction was declined or cancelled. Your existing subscription remains unchanged.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand/90"
            >
              Retry Test Checkout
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
            <p className="text-xs text-slate-500">Review your subscription plan and simulated checkout details.</p>
          </div>

          <div className="space-y-3 border-y border-slate-100 py-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-navy">{planInfo.name} ({term})</span>
              <span className="font-semibold text-slate-800">₹{basePrice.toLocaleString()}</span>
            </div>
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
              {status === 'processing' ? 'Starting Razorpay...' : `Direct Razorpay Fallback (₹${totalAmount.toLocaleString()})`}
            </button>

            <span className="block text-[11px] font-bold text-slate-500 pt-2">Or Test Mode Simulation:</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={status === 'processing'}
                onClick={() => handleSimulatedPayment(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
              >
                {status === 'processing' ? 'Processing...' : '✓ Pay Successfully (Test)'}
              </button>
              <button
                type="button"
                disabled={status === 'processing'}
                onClick={() => handleSimulatedPayment(false)}
                className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                ✕ Simulate Failed Payment
              </button>
            </div>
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
