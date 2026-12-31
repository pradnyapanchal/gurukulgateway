'use client'

import { useState, useEffect, useCallback } from 'react'

export interface PlanDefinition {
  key: string
  name: string
  monthlyPrice: number | null
  yearlyPrice: number | null
  desc: string
  photosLimit: number // -1 = unlimited
  videosLimit: number // -1 = unlimited
  branchesLimit: number // -1 = unlimited
  enquiriesMonthly: number // -1 = unlimited
  admissionsAccess: 'view_only' | 'full'
  featuredPlacement: boolean
  contactsMasked: boolean
  badge?: string
  support: string
  btnClass: string
}

export const DEFAULT_PLANS: PlanDefinition[] = [
  {
    key: 'free',
    name: 'Free Starter',
    monthlyPrice: 0,
    yearlyPrice: 0,
    desc: 'Basic online presence for single school campuses.',
    photosLimit: 5,
    videosLimit: 0,
    branchesLimit: 1,
    enquiriesMonthly: 10,
    admissionsAccess: 'view_only',
    featuredPlacement: false,
    contactsMasked: true,
    badge: 'Current Default',
    support: 'Help Centre',
    btnClass: 'border border-slate-200 text-slate-700 bg-slate-50',
  },
  {
    key: 'basic',
    name: 'Basic',
    monthlyPrice: 499,
    yearlyPrice: 4999,
    desc: 'For growing schools looking to actively capture admission leads.',
    photosLimit: 20,
    videosLimit: 2,
    branchesLimit: 1,
    enquiriesMonthly: 50,
    admissionsAccess: 'full',
    featuredPlacement: false,
    contactsMasked: false,
    badge: 'Popular',
    support: 'Email support',
    btnClass: 'bg-brand text-white hover:bg-brand/90',
  },
  {
    key: 'premium',
    name: 'Premium',
    monthlyPrice: 1499,
    yearlyPrice: 14999,
    desc: 'Maximum visibility with featured placements and unlimited leads.',
    photosLimit: 50,
    videosLimit: 10,
    branchesLimit: 3,
    enquiriesMonthly: -1,
    admissionsAccess: 'full',
    featuredPlacement: true,
    contactsMasked: false,
    badge: 'Best Value',
    support: 'Priority support',
    btnClass: 'bg-navy text-white hover:bg-navy/90',
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: 2999,
    yearlyPrice: 29999,
    desc: 'For school groups and chains needing custom multi-branch setups.',
    photosLimit: -1,
    videosLimit: -1,
    branchesLimit: -1,
    enquiriesMonthly: -1,
    admissionsAccess: 'full',
    featuredPlacement: true,
    contactsMasked: false,
    badge: 'Chains & Groups',
    support: 'Dedicated manager',
    btnClass: 'border border-navy text-navy hover:bg-navy hover:text-white',
  },
]

const PLANS_STORAGE_KEY = 'gurukul_custom_plans'
const SUBSCRIPTION_EVENT = 'gurukul_subscription_changed'

/** Fetch current plan definitions (customized by Super Admin if present, else defaults) */
export function getCustomizedPlans(): PlanDefinition[] {
  if (typeof window === 'undefined') return DEFAULT_PLANS
  try {
    const raw = localStorage.getItem(PLANS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {}
  return DEFAULT_PLANS
}

/** Save updated plan definitions customized in Super Admin */
export function saveCustomizedPlans(plans: PlanDefinition[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans))
    window.dispatchEvent(new CustomEvent(SUBSCRIPTION_EVENT))
  } catch {}
}

/** Reset plans back to default templates */
export function resetPlansToDefault(): PlanDefinition[] {
  if (typeof window === 'undefined') return DEFAULT_PLANS
  try {
    localStorage.removeItem(PLANS_STORAGE_KEY)
    window.dispatchEvent(new CustomEvent(SUBSCRIPTION_EVENT))
  } catch {}
  return DEFAULT_PLANS
}

export interface ActiveSubscriptionState {
  planKey: string
  plan: PlanDefinition
  isPaid: boolean
  term: 'monthly' | 'yearly'
  activatedAt: string
  expiresAt: string | null
  daysLeft: number | null
}

/** Get the active subscription for a specific school (or current owner school) */
export function getActiveSubscription(schoolId?: string | number): ActiveSubscriptionState {
  const plans = getCustomizedPlans()
  const fallback = plans[0] ?? DEFAULT_PLANS[0]!

  if (typeof window === 'undefined') {
    return {
      planKey: fallback.key,
      plan: fallback,
      isPaid: false,
      term: 'yearly',
      activatedAt: new Date().toISOString(),
      expiresAt: null,
      daysLeft: null,
    }
  }

  try {
    const sid = schoolId ? String(schoolId) : 'default'
    let storedKey = localStorage.getItem(`school_plan_${sid}`) || localStorage.getItem('gurukul_active_subscription_plan')
    
    const ggRaw = localStorage.getItem(`gg_school_plan_${sid}`)
    if (ggRaw) {
      try {
        const parsed = JSON.parse(ggRaw)
        if (parsed.plan) storedKey = parsed.plan
      } catch {
        if (ggRaw === 'paid' || ggRaw === 'free') storedKey = ggRaw
      }
    }
    
    // Also check global active subscription record if any
    let activeKey = storedKey || 'free'
    if (!storedKey) {
      const globalSub = localStorage.getItem('gurukul_active_subscription')
      if (globalSub) {
        const parsed = JSON.parse(globalSub)
        if (parsed.planKey) activeKey = parsed.planKey
      }
    }

    const matchedPlan = plans.find((p) => p.key === activeKey) || fallback
    const isPaid = matchedPlan.key !== 'free'

    return {
      planKey: matchedPlan.key,
      plan: matchedPlan,
      isPaid,
      term: 'yearly',
      activatedAt: new Date().toISOString(),
      expiresAt: isPaid ? new Date(Date.now() + 365 * 86400000).toISOString() : null,
      daysLeft: isPaid ? 365 : null,
    }
  } catch {
    return {
      planKey: fallback.key,
      plan: fallback,
      isPaid: false,
      term: 'yearly',
      activatedAt: new Date().toISOString(),
      expiresAt: null,
      daysLeft: null,
    }
  }
}

export interface OwnerInvoiceItem {
  id: string
  invoiceNumber: string
  date: string
  plan: string
  period?: string
  amount: number
  status: string
  reference?: string
}

export interface OwnerPaymentItem {
  id: string
  amount: number
  plan: string
  method: string
  reference: string
  status: string
  reason?: string
  notes?: string
  date: string
}

/** Record official GST Tax Invoice and payment receipt in owner records */
export function recordSubscriptionPaymentAndInvoice(
  schoolId: string | number | undefined,
  planKey: string,
  term: 'monthly' | 'yearly' = 'yearly'
) {
  if (typeof window === 'undefined') return
  const plans = getCustomizedPlans()
  const matched = plans.find((p) => p.key === planKey)
  if (!matched || planKey === 'free') return

  const price = term === 'yearly' ? (matched.yearlyPrice ?? 0) : (matched.monthlyPrice ?? 0)
  const gstAmount = Math.round(price * 0.18)
  const totalAmount = price + gstAmount

  const now = new Date()
  const dateStr = now.toISOString().split('T')[0] ?? ''
  const endDateStr = new Date(Date.now() + (term === 'yearly' ? 365 : 30) * 86400000).toISOString().split('T')[0] ?? ''
  const sid = schoolId ? String(schoolId) : 'default'
  const randomSuffix = Math.floor(1000 + Math.random() * 9000)
  const invoiceNumber = `INV-${now.getFullYear()}-GG-${randomSuffix}`
  const paymentRef = `UPI-TXN-${sid}-${now.getTime().toString().slice(-8)}`

  const invoice: OwnerInvoiceItem = {
    id: `inv-${Date.now()}`,
    invoiceNumber,
    date: dateStr,
    plan: `${matched.name} Plan (${term === 'yearly' ? 'Annual' : 'Monthly'})`,
    period: `${dateStr} to ${endDateStr}`,
    amount: totalAmount,
    status: 'PAID',
    reference: paymentRef,
  }

  const payment: OwnerPaymentItem = {
    id: `pay-${Date.now()}`,
    amount: totalAmount,
    plan: `${matched.name} Plan (${term === 'yearly' ? 'Annual' : 'Monthly'})`,
    method: 'UPI / NetBanking',
    reference: paymentRef,
    status: 'SUCCESS',
    notes: 'Official platform subscription fee (incl. 18% GST).',
    date: `${now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
  }

  try {
    const existingInvoices: OwnerInvoiceItem[] = JSON.parse(localStorage.getItem('gurukul_owner_invoices') || '[]')
    // Avoid exact duplicate
    if (!existingInvoices.some((i) => i.plan.includes(matched.name) && i.date === dateStr)) {
      localStorage.setItem('gurukul_owner_invoices', JSON.stringify([invoice, ...existingInvoices]))
    }

    const existingPayments: OwnerPaymentItem[] = JSON.parse(localStorage.getItem('gurukul_owner_payments') || '[]')
    if (!existingPayments.some((p) => p.plan.includes(matched.name) && p.reference === paymentRef)) {
      localStorage.setItem('gurukul_owner_payments', JSON.stringify([payment, ...existingPayments]))
    }
    window.dispatchEvent(new Event('gurukul_owner_billing_updated'))
  } catch {}
}

/** Set or upgrade the active subscription for a school */
export function setActiveSubscription(
  schoolId: string | number | undefined,
  planKey: string,
  term: 'monthly' | 'yearly' = 'yearly',
  durationDays = 365
) {
  if (typeof window === 'undefined') return
  const sid = schoolId ? String(schoolId) : 'default'
  const record = {
    planKey,
    schoolId: sid,
    term,
    durationDays,
    activatedAt: new Date().toISOString(),
    expiresAt: planKey !== 'free' ? new Date(Date.now() + durationDays * 86400000).toISOString() : null,
  }

  try {
    localStorage.setItem(`school_plan_${sid}`, planKey)
    localStorage.setItem('gurukul_active_subscription_plan', planKey)
    localStorage.setItem('gurukul_active_subscription', JSON.stringify(record))

    // Record invoice & payment receipt for paid subscriptions
    if (planKey !== 'free') {
      recordSubscriptionPaymentAndInvoice(sid, planKey, term)
    }

    // Update global plans list if schools sync is stored
    const allSubsRaw = localStorage.getItem('gurukul_school_plans')
    let allSubs: any[] = []
    if (allSubsRaw) {
      try {
        allSubs = JSON.parse(allSubsRaw)
      } catch {}
    }
    const idx = allSubs.findIndex((s) => String(s.schoolId) === sid)
    if (idx >= 0) {
      allSubs[idx] = { ...allSubs[idx], plan: planKey, status: 'active' }
    } else {
      allSubs.push({ schoolId: sid, plan: planKey, status: 'active' })
    }
    localStorage.setItem('gurukul_school_plans', JSON.stringify(allSubs))

    window.dispatchEvent(new CustomEvent(SUBSCRIPTION_EVENT, { detail: record }))
  } catch {}
}

/** Real-time React Hook for components in the Owner & Admin panels (synced from PostgreSQL + live storage fallback) */
export function useSchoolSubscription(schoolId?: string | number) {
  const [sub, setSub] = useState<ActiveSubscriptionState>(() => getActiveSubscription(schoolId))

  const refresh = useCallback(() => {
    setSub(getActiveSubscription(schoolId))
    if (typeof window === 'undefined') return
    const qs = schoolId ? `?schoolId=${encodeURIComponent(String(schoolId))}` : ''
    fetch(`/api/owner/billing${qs}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        const subData = body?.data?.subscription || body?.subscription
        const planData = body?.data?.plan || body?.plan || subData?.plan
        const code = String(planData?.code || subData?.planCode || '').toLowerCase()
        if (!code) return
        const plans = getCustomizedPlans()
        const matched = plans.find((p) => p.key === code) || {
          ...(plans[0] ?? DEFAULT_PLANS[0]!),
          key: code,
          name: planData?.name || code.toUpperCase(),
        }
        const isPaid = code !== 'free' && ['active', 'trial', 'expiring_soon'].includes(String(subData?.status || 'active'))
        setSub({
          planKey: code,
          plan: matched,
          isPaid,
          term: 'yearly',
          activatedAt: subData?.startDate || new Date().toISOString(),
          expiresAt: subData?.endDate || null,
          daysLeft: typeof subData?.daysLeft === 'number' ? subData.daysLeft : (isPaid ? 365 : null),
        })
      })
      .catch(() => {})
  }, [schoolId])

  useEffect(() => {
    refresh()
    const handleUpdate = () => refresh()
    window.addEventListener(SUBSCRIPTION_EVENT, handleUpdate)
    window.addEventListener('gg_school_plan_changed', handleUpdate)
    window.addEventListener('storage', handleUpdate)
    return () => {
      window.removeEventListener(SUBSCRIPTION_EVENT, handleUpdate)
      window.removeEventListener('gg_school_plan_changed', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [refresh])

  const upgradeTo = useCallback(
    (planKey: string, term: 'monthly' | 'yearly' = 'yearly') => {
      setActiveSubscription(schoolId, planKey, term)
      refresh()
    },
    [schoolId, refresh]
  )

  return {
    ...sub,
    upgradeTo,
    refresh,
  }
}
