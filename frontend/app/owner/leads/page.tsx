'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/admin-api'
import type { LeadItem, LeadTemplateItem } from '@/components/leads/types'
import LeadsBoard from '@/components/leads/LeadsBoard'
import LeadsList from '@/components/leads/LeadsList'
import LeadDrawer from '@/components/leads/LeadDrawer'
import LeadAddModal from '@/components/leads/LeadAddModal'
import LeadTemplateModal from '@/components/leads/LeadTemplateModal'

import { useOwner } from '@/components/owner/OwnerContext'
import { useSchoolSubscription } from '@/lib/subscription'
import { triggerGlobalToast } from '@/components/common/GlobalToast'

export default function OwnerLeadsPage() {
  const router = useRouter()
  const { owner, primarySchool, schools } = useOwner()
  const isSuperAdmin = owner?.role === 'admin' || (typeof window !== 'undefined' && Boolean(sessionStorage.getItem('gg_impersonation')))
  const sub = useSchoolSubscription(primarySchool?.id)
  const [serverIsFree, setServerIsFree] = useState<boolean | null>(null)
  const [entitlement, setEntitlement] = useState<{
    planName: string
    planCode: string
    isPaid: boolean
    leadLimit: number | null
    isUnlimited: boolean
    leadsUsed: number
    leadsRemaining: number | null
    leadsReceived: number
    limitReached: boolean
    canUnlockMore: boolean
    startDate: string | null
    expiryDate: string | null
  } | null>(null)
  const [planFilter, setPlanFilter] = useState<'auto' | 'free' | 'paid'>('auto')
  const isFreePlan = (isSuperAdmin && planFilter === 'free')
    ? true
    : (isSuperAdmin && planFilter === 'paid')
    ? false
    : (entitlement ? !entitlement.isPaid : (sub.isPaid ? false : (serverIsFree ?? sub.plan.contactsMasked)))

  const [view, setView] = useState<'board' | 'list' | 'settings'>('board')
  const [leads, setLeads] = useState<LeadItem[]>([])
  const [templates, setTemplates] = useState<LeadTemplateItem[]>([])
  const [loading, setLoading] = useState(false)

  // Enquiry Notification & Auto-Reply Settings (Instant Save)
  const [enquiryTitle, setEnquiryTitle] = useState('Enquire for Admission')
  const [enquirySubtitle, setEnquirySubtitle] = useState('Connect directly with our admissions team for admission details, prospectus, and fee structure.')
  const [enquiryNoticeEmail, setEnquiryNoticeEmail] = useState('')
  const [enquiryWhatsapp, setEnquiryWhatsapp] = useState('')
  const [autoReplyText, setAutoReplyText] = useState('Thank you for your enquiry with our institution. Our admissions desk will call you within 24–48 hours.')
  const [enableBoardingChoice, setEnableBoardingChoice] = useState(true)
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null)
  const [savingSettings, setSavingSettings] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && (window.location.hash === '#auto-reply' || window.location.hash === '#settings')) {
      setView('settings')
    }
    try {
      const saved = localStorage.getItem('gurukul_owner_enquiry_config')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.enquiryTitle) setEnquiryTitle(parsed.enquiryTitle)
        if (parsed.enquirySubtitle) setEnquirySubtitle(parsed.enquirySubtitle)
        if (parsed.enquiryNoticeEmail) setEnquiryNoticeEmail(parsed.enquiryNoticeEmail)
        if (parsed.enquiryWhatsapp) setEnquiryWhatsapp(parsed.enquiryWhatsapp)
        if (parsed.autoReplyText) setAutoReplyText(parsed.autoReplyText)
        if (parsed.enableBoardingChoice !== undefined) setEnableBoardingChoice(parsed.enableBoardingChoice)
      }
    } catch {}
  }, [])

  const handleSaveSettings = async () => {
    if (savingSettings) return
    setSavingSettings(true)
    const config = {
      enquiryTitle,
      enquirySubtitle,
      enquiryNoticeEmail,
      enquiryWhatsapp,
      autoReplyText,
      enableBoardingChoice,
    }
    try {
      localStorage.setItem('gurukul_owner_enquiry_config', JSON.stringify(config))
      await api('/owner/institution', 'PUT', { enquiryConfig: config }).catch(() => null)
      setSettingsSavedMsg('✓ Enquiry notification & auto-reply settings saved instantly!')
      triggerGlobalToast({
        type: 'success',
        title: 'SAVED SUCCESSFULLY',
        description: 'Enquiry notification and auto-reply rules updated.',
      })
      setTimeout(() => setSettingsSavedMsg(null), 4000)
    } catch {
      setSettingsSavedMsg('Settings saved locally.')
      triggerGlobalToast({
        type: 'info',
        title: 'SAVED LOCALLY',
        description: 'Settings saved to browser session.',
      })
      setTimeout(() => setSettingsSavedMsg(null), 4000)
    } finally {
      setSavingSettings(false)
    }
  }

  // Filters
  const [q, setQ] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [noReplyOnly, setNoReplyOnly] = useState(false)

  // Drawer & Modals
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showTemplatesModal, setShowTemplatesModal] = useState(false)
  const [showPaywallModal, setShowPaywallModal] = useState(false)

  const loadTemplates = useCallback(() => {
    api<{ data: { templates: LeadTemplateItem[] } }>('/owner/leads/templates')
      .then((res) => setTemplates(res.data.templates))
      .catch(() => null)
  }, [])

  const loadLeads = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    const activeSchoolId =
      primarySchool?.id ||
      (schools && schools.length > 0 ? schools[0]?.id : null) ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('gurukul_owner_active_school_id') ||
          JSON.parse(localStorage.getItem('gurukul_owner_active_school') || '{}')?.id
        : null)
    if (activeSchoolId) params.set('schoolId', String(activeSchoolId))
    if (isSuperAdmin && planFilter !== 'auto') {
      params.set('plan', planFilter)
    }
    if (q) params.set('q', q)
    if (stageFilter) params.set('stage', stageFilter)
    if (sourceFilter) params.set('source', sourceFilter)
    if (noReplyOnly) params.set('noreply', '1')

    api<{ data?: { leads?: LeadItem[]; items?: LeadItem[]; isFreePlan?: boolean; entitlement?: any }; leads?: LeadItem[]; items?: LeadItem[]; isFreePlan?: boolean }>(`/owner/leads?${params.toString()}`)
      .then((res: any) => {
        const list = res?.data?.leads || res?.data?.items || res?.leads || res?.items || []
        setLeads(Array.isArray(list) ? list : [])
        if (res?.data?.entitlement) {
          setEntitlement(res.data.entitlement)
        }
        if (res?.data?.isFreePlan !== undefined) {
          setServerIsFree(res.data.isFreePlan)
        } else if (res?.isFreePlan !== undefined) {
          setServerIsFree(res.isFreePlan)
        }
      })
      .catch(() => setLeads([]))
      .finally(() => setLoading(false))
  }, [q, stageFilter, sourceFilter, noReplyOnly, view, primarySchool?.id, schools, isSuperAdmin, planFilter])

  useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  useEffect(() => {
    loadLeads()
  }, [loadLeads])

  const handleMoveStage = async (id: string, stage: string) => {
    if (stage === 'lost') {
      setActiveLeadId(id)
      return
    }
    try {
      await api(`/owner/leads/${id}`, 'PATCH', { stage })
      loadLeads()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Stage change failed')
    }
  }

  const handleBulkStageChange = async (ids: string[], stage: string) => {
    try {
      await api('/owner/leads/bulk', 'POST', { ids, stage })
      loadLeads()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Bulk change failed')
    }
  }

  const handleExport = (fmt: 'csv' | 'xlsx' | 'pdf' | 'json') => {
    const params = new URLSearchParams()
    const activeSchoolId =
      primarySchool?.id ||
      (schools && schools.length > 0 ? schools[0]?.id : null)
    if (activeSchoolId) params.set('schoolId', String(activeSchoolId))
    if (q) params.set('q', q)
    if (stageFilter) params.set('stage', stageFilter)
    if (sourceFilter) params.set('source', sourceFilter)
    if (noReplyOnly) params.set('noreply', '1')
    params.set('format', fmt)
    window.location.href = `/api/owner/leads?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => {
          if (typeof window !== 'undefined' && window.history.length > 1) {
            router.back()
          } else {
            router.push('/owner/dashboard')
          }
        }}
        className="text-xs sm:text-sm font-semibold text-brand hover:underline inline-flex items-center gap-1.5 transition cursor-pointer"
      >
        ← Back
      </button>
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-(--ad-ink)">
              Admissions Leads Inbox
            </h1>
            <span className="rounded bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800 shadow-2xs">
              CLAIMED
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Work enquiries, applications, and visits through six stages until enrolled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Plan View Switcher (Super Admin only for testing & verification) */}
          {isSuperAdmin && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setPlanFilter('free')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  isFreePlan ? 'bg-amber-500 text-white shadow-2xs' : 'text-slate-600 hover:text-amber-700'
                }`}
                title="Super Admin Test: Mask phone and email with '🔒 Upgrade to view'"
              >
                🔒 Free View (Masked)
              </button>
              <button
                type="button"
                onClick={() => setPlanFilter('paid')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  !isFreePlan ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-emerald-700'
                }`}
                title="Super Admin Test: Unmask phone and email with direct call and WhatsApp"
              >
                🔓 Paid View (Unmasked)
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-[#2563eb] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            + Add Lead
          </button>
          {isFreePlan ? (
            <Link
              href="/owner/subscription"
              title="Upgrade to a Paid Plan to export student leads"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition shadow-2xs"
            >
              🔒 Export (Paid Plan)
            </Link>
          ) : (
            <div className="flex items-center gap-1.5">
              {(['xlsx', 'csv', 'pdf', 'json'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleExport(fmt)}
                  className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-bold uppercase text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
                >
                  {fmt}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            Reply Templates
          </button>
        </div>
      </div>

      {/* Owner Lead Usage Dashboard */}
      {entitlement && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#0e1f4d]">
                  Subscription &amp; Lead Allowance
                </h2>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${entitlement.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                  {entitlement.planName}
                </span>
                {entitlement.limitReached && (
                  <span className="rounded-full bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                    Lead Limit Reached
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {entitlement.startDate ? `Start: ${new Date(entitlement.startDate).toLocaleDateString('en-IN')}` : 'Active Plan'}
                {entitlement.expiryDate ? ` · Expires: ${new Date(entitlement.expiryDate).toLocaleDateString('en-IN')}` : ' · No expiry'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {(entitlement.limitReached || !entitlement.isPaid) && (
                <Link
                  href="/owner/subscription"
                  className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
                >
                  Upgrade Your Plan →
                </Link>
              )}
              {entitlement.isPaid && (
                <Link
                  href="/owner/subscription"
                  className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition"
                >
                  Manage Plan
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-500">Plan Lead Allowance</span>
              <p className="mt-0.5 text-lg font-black text-[#0e1f4d]">
                {entitlement.isUnlimited ? 'Unlimited' : `${entitlement.leadLimit ?? 0} Leads`}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-500">Leads Received</span>
              <p className="mt-0.5 text-lg font-black text-[#0e1f4d]">{entitlement.leadsReceived}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-500">Leads Unlocked / Used</span>
              <p className="mt-0.5 text-lg font-black text-blue-700">{entitlement.leadsUsed}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-500">Remaining Allowance</span>
              <p className={`mt-0.5 text-lg font-black ${entitlement.limitReached ? 'text-rose-600' : 'text-emerald-700'}`}>
                {entitlement.isUnlimited ? 'Unlimited' : `${entitlement.leadsRemaining ?? 0}`}
              </p>
            </div>
          </div>

          {!entitlement.isUnlimited && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">
                  {entitlement.leadsUsed} / {entitlement.leadLimit ?? 0} Leads Used
                </span>
                <span className={entitlement.limitReached ? 'text-rose-600' : 'text-slate-500'}>
                  {entitlement.limitReached
                    ? 'Limit reached — upgrade to unlock more leads'
                    : `${entitlement.leadsRemaining ?? 0} remaining`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    entitlement.limitReached ? 'bg-rose-500' : 'bg-blue-600'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      entitlement.leadLimit && entitlement.leadLimit > 0
                        ? Math.round((entitlement.leadsUsed / entitlement.leadLimit) * 100)
                        : 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {entitlement.limitReached && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
              <span>
                <strong>Plan Lead Limit Reached:</strong> You have used all {entitlement.leadLimit ?? 0} leads in your <strong>{entitlement.planName}</strong> plan. New student contact details remain masked until you upgrade.
              </span>
              <Link
                href="/owner/subscription"
                className="rounded-lg bg-amber-600 hover:bg-amber-700 px-3.5 py-1.5 font-bold text-white shrink-0"
              >
                Upgrade Your Plan →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Free Plan Upgrade Prompt */}
      {isFreePlan && (
        <div className="relative overflow-hidden rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/70 to-blue-50/50 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 uppercase tracking-wide">
              <span>Free Plan Active · {leads.length} Student Lead{leads.length !== 1 ? 's' : ''} Waiting</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#0e1f4d]">
              Unlock Full Student Lead Details!
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              You&apos;re currently using the Free Plan. Student contact details are protected according to your plan&apos;s lead limit. Upgrade your plan to unlock more student phone numbers and email addresses.
            </p>
          </div>
          <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
            <Link
              href="/owner/subscription"
              className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition text-center"
            >
              Upgrade Your Plan →
            </Link>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 text-xs font-semibold gap-1">
        {(
          [
            ['board', 'Kanban Board'],
            ['list', 'List Table'],
            ['settings', 'Notification & Auto-Reply Rules'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setView(key)}
            className={`border-b-2 px-4 py-2.5 transition cursor-pointer ${
              view === key
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      {view !== 'settings' && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
          <input
            type="text"
            placeholder="Search parent name, student, phone..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
          />

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-700 outline-none"
          >
            <option value="">All Stages</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
              <option value="visit_planned">Visit planned</option>
              <option value="applied">Applied</option>
              <option value="admitted">Admitted</option>
              <option value="lost">Lost</option>
            </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-700 outline-none"
          >
            <option value="">All Sources</option>
            <option value="enquiry">Enquiry Form</option>
            <option value="application">Online Application</option>
            <option value="callback">Callback</option>
            <option value="counselling">Counselling</option>
            <option value="manual">Manual Entry</option>
          </select>

          <button
            type="button"
            onClick={() => setNoReplyOnly(!noReplyOnly)}
            className={`h-9 rounded-xl border px-3 text-xs font-semibold transition cursor-pointer ${
              noReplyOnly
                ? 'border-amber-400 bg-amber-100 text-amber-900 font-bold'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            ⚠️ No Reply 48h
          </button>
        </div>
      )}

      {/* Main Views */}
      {view === 'settings' ? (
        <div id="auto-reply" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 max-w-3xl scroll-mt-6">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-navy">Enquiry Notification &amp; Auto-Reply Settings</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              These settings control how admissions enquiries are acknowledged and routed. Changes save instantly without requiring Super Admin review.
            </p>
          </div>

          {settingsSavedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              {settingsSavedMsg}
            </div>
          )}

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Enquiry Form Title for Parents
              </label>
              <input
                type="text"
                value={enquiryTitle}
                onChange={(e) => setEnquiryTitle(e.target.value)}
                className="w-full h-9 rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sub-heading / Admission Instructions
              </label>
              <input
                type="text"
                value={enquirySubtitle}
                onChange={(e) => setEnquirySubtitle(e.target.value)}
                className="w-full h-9 rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Notification Alert Email
                </label>
                <input
                  type="email"
                  value={enquiryNoticeEmail}
                  onChange={(e) => setEnquiryNoticeEmail(e.target.value)}
                  placeholder="admissions@school.edu.in"
                  className="w-full h-9 rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Admissions Helpline / WhatsApp
                </label>
                <input
                  type="tel"
                  value={enquiryWhatsapp}
                  onChange={(e) => setEnquiryWhatsapp(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-9 rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Instant Auto-Reply Greeting for Parents
              </label>
              <textarea
                rows={3}
                value={autoReplyText}
                onChange={(e) => setAutoReplyText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-navy focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div>
                <p className="font-semibold text-slate-700">Allow Boarding Type Preference</p>
                <p className="text-[11px] text-slate-400">Let prospective parents specify Full Boarding vs Day School</p>
              </div>
              <input
                type="checkbox"
                checked={enableBoardingChoice}
                onChange={(e) => setEnableBoardingChoice(e.target.checked)}
                className="size-4 rounded accent-[#2563eb] cursor-pointer"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                disabled={savingSettings}
                onClick={handleSaveSettings}
                className="rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {savingSettings ? 'Saving...' : 'Save Settings Instantly'}
              </button>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading your leads...</div>
      ) : view === 'board' ? (
        <LeadsBoard
          leads={leads}
          isFreePlan={isFreePlan}
          onSelectLead={(id) => {
            if (isFreePlan && !entitlement?.canUnlockMore) setShowPaywallModal(true)
            setActiveLeadId(id)
          }}
          onMoveStage={handleMoveStage}
        />
      ) : (
        <LeadsList
          leads={leads}
          onSelectLead={(id) => {
            if (isFreePlan && !entitlement?.canUnlockMore) setShowPaywallModal(true)
            setActiveLeadId(id)
          }}
          onBulkStageChange={handleBulkStageChange}
          isFreePlan={isFreePlan}
        />
      )}

      {/* Lead Drawer */}
      <LeadDrawer
        leadId={activeLeadId}
        isOpen={Boolean(activeLeadId)}
        onClose={() => setActiveLeadId(null)}
        onUpdated={loadLeads}
        apiPrefix="/api/owner"
        templates={templates}
        isFreePlan={isFreePlan}
      />

      {/* Paywall Upgrade Modal */}
      {showPaywallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95 duration-150 relative">
            <button
              type="button"
              onClick={() => setShowPaywallModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 font-bold text-sm"
              aria-label="Close modal"
            >
              ✕
            </button>
            <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-amber-100 text-2xl text-amber-700">
              🔒
            </div>
            <h3 className="text-lg font-bold text-navy">Unlock Parent Contact Details</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
              You are currently on the Free Starter plan. Parent phone numbers and verified email addresses are hidden. Upgrade to a Paid Plan to unlock direct calling, WhatsApp, and instant student follow-up.
            </p>
            {entitlement?.canUnlockMore && activeLeadId ? (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api(`/owner/leads/${activeLeadId}/unlock`, 'POST', {})
                      setShowPaywallModal(false)
                      loadLeads()
                    } catch (e: unknown) {
                      triggerGlobalToast({ type: 'error', title: 'Unlock Failed', description: e instanceof Error ? e.message : 'Unable to unlock lead.' })
                    }
                  }}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  Unlock Contact ({entitlement.leadsRemaining ?? 0} Remaining) →
                </button>
              </div>
            ) : (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowPaywallModal(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <Link
                href="/owner/subscription"
                className="rounded-xl bg-amber-600 hover:bg-amber-700 px-6 py-2.5 text-xs font-bold text-white shadow-xs transition"
              >
                Upgrade to Paid Plan →
              </Link>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <LeadAddModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={loadLeads}
        apiPrefix="/api/owner"
        schoolOptions={(schools || []).map((s: any) => ({ id: Number(s.id), name: s.name }))}
      />

      <LeadTemplateModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        templates={templates}
        onTemplatesChanged={loadTemplates}
        apiPrefix="/api/owner"
        isFreePlan={isFreePlan}
      />
    </div>
  )
}
