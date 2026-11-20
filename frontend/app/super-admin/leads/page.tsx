'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { api } from '@/lib/admin-api'
import type { LeadItem, LeadTemplateItem } from '@/components/leads/types'
import LeadDrawer from '@/components/leads/LeadDrawer'
import LeadAddModal from '@/components/leads/LeadAddModal'
import LeadTemplateModal from '@/components/leads/LeadTemplateModal'
import { getSchoolClaimState } from '@/lib/claim-state'
import { triggerGlobalToast } from '@/components/common/GlobalToast'

type LeadTab = 'unclaimed' | 'claimed_free' | 'claimed_paid' | 'all'

interface SchoolPlanData {
  plan: 'free' | 'paid'
  isPaid: boolean
  label: string
  startDate?: string | null
  endDate?: string | null
}

function getSchoolPlanInfo(schoolId: string | number): SchoolPlanData {
  if (typeof window === 'undefined') return { plan: 'free', isPaid: false, label: 'Free Plan' }
  const raw = localStorage.getItem(`gg_school_plan_${schoolId}`)
  if (raw) {
    try {
      const p = JSON.parse(raw)
      return {
        plan: p.plan || 'free',
        isPaid: p.plan === 'paid',
        label: p.plan === 'paid' ? 'Paid Plan' : 'Free Plan',
        startDate: p.startDate || '01 Nov 2026',
        endDate: p.endDate || '31 Oct 2027',
      }
    } catch {
      if (raw === 'paid') return { plan: 'paid', isPaid: true, label: 'Paid Plan', startDate: '01 Nov 2026', endDate: '31 Oct 2027' }
    }
  }
  // Known sample schools
  const sId = String(schoolId)
  if (sId === '255' || sId === '1' || sId.includes('welham')) {
    return { plan: 'paid', isPaid: true, label: 'Paid Plan', startDate: '01 Nov 2026', endDate: '31 Oct 2027' }
  }
  return { plan: 'free', isPaid: false, label: 'Free Plan', startDate: null, endDate: null }
}

function setSchoolPlan(schoolId: string | number, schoolName: string, plan: 'free' | 'paid', actor: string = 'Super Admin') {
  if (typeof window === 'undefined') return
  const data: SchoolPlanData = {
    plan,
    isPaid: plan === 'paid',
    label: plan === 'paid' ? 'Paid Plan' : 'Free Plan',
    startDate: plan === 'paid' ? '01 Nov 2026' : null,
    endDate: plan === 'paid' ? '31 Oct 2027' : null,
  }
  localStorage.setItem(`gg_school_plan_${schoolId}`, JSON.stringify(data))

  // Audit Log
  try {
    const auditLogs = JSON.parse(localStorage.getItem('gurukul_audit_history_v2') || '[]')
    auditLogs.unshift({
      id: `audit-plan-${Date.now()}`,
      action: `PLAN_CHANGED_${plan.toUpperCase()}`,
      schoolId: String(schoolId),
      schoolName,
      details: `${actor} manually updated plan of "${schoolName}" to ${plan === 'paid' ? 'Paid Plan (Active till Oct 2027)' : 'Free Plan'}.`,
      actor,
      timestamp: new Date().toISOString(),
    })
    localStorage.setItem('gurukul_audit_history_v2', JSON.stringify(auditLogs.slice(0, 100)))
  } catch {}

  window.dispatchEvent(new CustomEvent('gg_school_plan_changed', { detail: { schoolId, plan } }))
}

// Fallback high-quality mock leads for demo and instant inspection
const SEED_LEADS: LeadItem[] = [
  {
    id: 'lead-sa-1',
    schoolId: 255,
    schoolName: "Welham Girls' School",
    schoolCity: 'Dehradun',
    source: 'enquiry',
    parentName: 'Pradnya Panchal',
    phone: '+91 8291692317',
    email: 'pradnya@example.com',
    childName: 'Ruhi Patil',
    classApplying: 'Class 6',
    session: '2027-2028',
    message: 'Seeking residential boarding admission details and fee structure.',
    stage: 'new',
    stageLabel: 'New',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    noReply48h: false,
    city: 'Dehradun',
    country: 'India',
  },
  {
    id: 'lead-sa-2',
    schoolId: 101,
    schoolName: 'The Doon School',
    schoolCity: 'Dehradun',
    source: 'application',
    parentName: 'Vikramaditya Rao',
    phone: '+91 9820011223',
    email: 'vikram.rao@enterprise.com',
    childName: 'Aryan Rao',
    classApplying: 'Class 7',
    session: '2027-2028',
    message: 'Submitted registration form for entrance examination.',
    stage: 'contacted',
    stageLabel: 'Contacted',
    createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    lastActivityAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    noReply48h: false,
    city: 'Dehradun',
    country: 'India',
  },
  {
    id: 'lead-sa-3',
    schoolId: 202,
    schoolName: 'Don Bosco Academy',
    schoolCity: 'Ranchi',
    source: 'enquiry',
    parentName: 'Ananya Deshmukh',
    phone: '+91 9845012345',
    email: 'ananya.desh@gmail.com',
    childName: 'Kabir Deshmukh',
    classApplying: 'Class 5',
    session: '2027-2028',
    message: 'Requesting prospectus and fee schedule for upcoming session.',
    stage: 'new',
    stageLabel: 'New',
    createdAt: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    lastActivityAt: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    noReply48h: false,
    city: 'Ranchi',
    country: 'India',
  },
  {
    id: 'lead-sa-4',
    schoolId: 303,
    schoolName: 'Rashtriya Military School',
    schoolCity: 'Ajmer',
    source: 'callback',
    parentName: 'Sanjay Rawat',
    phone: '+91 9411122233',
    email: 'sanjay.rawat@defense.gov.in',
    childName: 'Aarav Rawat',
    classApplying: 'Class 6',
    session: '2027-2028',
    message: 'Wants admission counselor call regarding hostel facilities.',
    stage: 'new',
    stageLabel: 'New',
    createdAt: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
    lastActivityAt: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
    noReply48h: true,
    city: 'Ajmer',
    country: 'India',
  },
  {
    id: 'lead-sa-5',
    schoolId: 404,
    schoolName: 'Akash International School',
    schoolCity: 'Bangalore',
    source: 'enquiry',
    parentName: 'Meenakshi Sundaram',
    phone: '+91 9880199887',
    email: 'meenakshi.s@techcorp.in',
    childName: 'Diya Sundaram',
    classApplying: 'Class 8',
    session: '2027-2028',
    message: 'Interested in ICSE curriculum and weekly boarding.',
    stage: 'visit_planned',
    stageLabel: 'Visit Planned',
    createdAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    lastActivityAt: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    noReply48h: false,
    city: 'Bangalore',
    country: 'India',
  },
  {
    id: 'lead-sa-6',
    schoolId: 202,
    schoolName: 'Don Bosco Academy',
    schoolCity: 'Ranchi',
    source: 'visit',
    parentName: 'Rajesh Verma',
    phone: '+91 9771123456',
    email: 'rajesh.verma@ranchi.co.in',
    childName: 'Priya Verma',
    classApplying: 'Class 9',
    session: '2027-2028',
    message: 'Scheduled weekend campus tour.',
    stage: 'new',
    stageLabel: 'New',
    createdAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    lastActivityAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    noReply48h: false,
    city: 'Ranchi',
    country: 'India',
  },
]

export default function SuperAdminLeadsPage() {
  const [activeTab, setActiveTab] = useState<LeadTab>('all')
  const [leads, setLeads] = useState<LeadItem[]>([])
  const [loading, setLoading] = useState(false)
  const [templates] = useState<LeadTemplateItem[]>([])

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all')
  const [planFilter, setPlanFilter] = useState<'all' | 'free' | 'paid'>('all')

  // Modals & Drawer
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showTemplatesModal, setShowTemplatesModal] = useState(false)
  const [planChangeSchool, setPlanChangeSchool] = useState<{ id: number; name: string; current: 'free' | 'paid' } | null>(null)

  const loadLeads = useCallback(() => {
    setLoading(true)
    api<{ data: { leads?: LeadItem[]; items?: LeadItem[] } }>('/super-admin/leads')
      .then((res) => {
        const fetched = res?.data?.leads || res?.data?.items || []
        if (fetched.length > 0) {
          setLeads(fetched)
        } else {
          // If server database has no records yet, use seed leads for immediate viewing
          setLeads(SEED_LEADS)
        }
      })
      .catch(() => {
        setLeads(SEED_LEADS)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadLeads()
  }, [loadLeads])

  // Enhance lead with current Claim & Plan status
  const enhancedLeads = useMemo(() => {
    return leads.map((l) => {
      const claimState = getSchoolClaimState({
        id: l.schoolId,
        name: l.schoolName,
      })
      const planInfo = getSchoolPlanInfo(l.schoolId)
      return {
        ...l,
        claimState,
        planInfo,
      }
    })
  }, [leads])

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return enhancedLeads.filter((l) => {
      // Tab filter
      if (activeTab === 'unclaimed' && l.claimState !== 'unclaimed') return false
      if (activeTab === 'claimed_free' && (l.claimState !== 'claimed' || l.planInfo.isPaid)) return false
      if (activeTab === 'claimed_paid' && (l.claimState !== 'claimed' || !l.planInfo.isPaid)) return false

      // City filter
      if (cityFilter && !l.schoolCity.toLowerCase().includes(cityFilter.toLowerCase())) return false

      // State / Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const match =
          l.schoolName.toLowerCase().includes(q) ||
          l.parentName.toLowerCase().includes(q) ||
          l.childName.toLowerCase().includes(q) ||
          l.phone.includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.schoolCity.toLowerCase().includes(q)
        if (!match) return false
      }

      // Plan filter
      if (planFilter === 'free' && l.planInfo.isPaid) return false
      if (planFilter === 'paid' && !l.planInfo.isPaid) return false

      // Date filter
      if (dateFilter !== 'all') {
        const leadDate = new Date(l.createdAt).getTime()
        const now = Date.now()
        if (dateFilter === 'today' && now - leadDate > 24 * 3600 * 1000) return false
        if (dateFilter === '7d' && now - leadDate > 7 * 24 * 3600 * 1000) return false
        if (dateFilter === '30d' && now - leadDate > 30 * 24 * 3600 * 1000) return false
      }

      return true
    })
  }, [enhancedLeads, activeTab, cityFilter, searchQuery, planFilter, dateFilter])

  // Unclaimed Leads Grouped by School
  const unclaimedGrouped = useMemo(() => {
    const map = new Map<string, { schoolId: number; schoolName: string; city: string; leads: typeof enhancedLeads }>()
    const unclaimedList = enhancedLeads.filter((l) => l.claimState === 'unclaimed')

    for (const l of unclaimedList) {
      const key = `${l.schoolName}__${l.schoolCity}`
      if (!map.has(key)) {
        map.set(key, {
          schoolId: l.schoolId,
          schoolName: l.schoolName,
          city: l.schoolCity,
          leads: [],
        })
      }
      map.get(key)!.leads.push(l)
    }

    return Array.from(map.values())
  }, [enhancedLeads])

  // Counts for tabs
  const unclaimedCount = enhancedLeads.filter((l) => l.claimState === 'unclaimed').length
  const claimedFreeCount = enhancedLeads.filter((l) => l.claimState === 'claimed' && !l.planInfo.isPaid).length
  const claimedPaidCount = enhancedLeads.filter((l) => l.claimState === 'claimed' && l.planInfo.isPaid).length
  const allCount = enhancedLeads.length

  const handlePlanToggle = (schoolId: number, schoolName: string, current: 'free' | 'paid') => {
    const nextPlan: 'free' | 'paid' = current === 'paid' ? 'free' : 'paid'
    setSchoolPlan(schoolId, schoolName, nextPlan, 'Super Admin')
    triggerGlobalToast({
      type: 'success',
      title: 'PLAN UPDATED SUCCESSFULLY',
      description: `"${schoolName}" switched to ${nextPlan === 'paid' ? 'Paid Plan' : 'Free Plan'}. All earlier leads are now ${
        nextPlan === 'paid' ? 'fully unlocked' : 'under free plan masking'
      }.`,
    })
    setPlanChangeSchool(null)
    loadLeads()
  }

  const handleInviteSchool = (schoolName: string, _schoolCity: string, count: number) => {
    const subject = encodeURIComponent(`Invitation to claim your official profile on GurukulGateway: ${schoolName}`)
    const body = encodeURIComponent(
      `Dear Admissions Team at ${schoolName},\n\nYou have ${count} prospective parent enquiries and admission leads waiting on GurukulGateway.\n\nPlease claim your verified institution profile to unlock and respond to these families directly:\nhttps://gurukulgateway.com/school/register?claim=1\n\nWarm regards,\nGurukulGateway Admissions Desk`
    )
    window.open(`mailto:admissions@${schoolName.toLowerCase().replace(/[^a-z0-9]/g, '')}.edu.in?subject=${subject}&body=${body}`, '_blank')
    triggerGlobalToast({
      type: 'info',
      title: 'CLAIM INVITATION DRAFTED',
      description: `Drafted claim invitation email for ${schoolName} with ${count} waiting lead(s).`,
    })
  }

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0e1f4d]">
            Unified Parent Leads
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time enquiries, application basket submissions, and callbacks categorized by institutional claim &amp; plan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-[#2563eb] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
          >
            + Add Lead
          </button>
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            Templates
          </button>
        </div>
      </div>

      {/* 4 Simple Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('unclaimed')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition cursor-pointer ${
            activeTab === 'unclaimed'
              ? 'border-blue-600 text-blue-600 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Unclaimed</span>
          <span className="rounded-full bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-bold">
            {unclaimedCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('claimed_free')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition cursor-pointer ${
            activeTab === 'claimed_free'
              ? 'border-blue-600 text-blue-600 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Claimed – Free plan</span>
          <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">
            {claimedFreeCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('claimed_paid')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition cursor-pointer ${
            activeTab === 'claimed_paid'
              ? 'border-blue-600 text-blue-600 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Claimed – Paid plan</span>
          <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
            {claimedPaidCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition cursor-pointer ${
            activeTab === 'all'
              ? 'border-blue-600 text-blue-600 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>All</span>
          <span className="rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold">
            {allCount}
          </span>
        </button>
      </div>

      {/* Filter Toolbar: City, State, Date, Plan */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <input
            type="text"
            placeholder="Search school, parent, phone, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 min-w-[220px] rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
          />

          <input
            type="text"
            placeholder="Filter by city..."
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="h-9 w-36 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
          />

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as any)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">Date: All time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>

          {activeTab === 'all' && (
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as any)}
              className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Plan: All</option>
              <option value="free">Free Plan</option>
              <option value="paid">Paid Plan</option>
            </select>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing {filteredLeads.length} lead{filteredLeads.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Unclaimed Category: Grouped by School with Lead Counts */}
      {activeTab === 'unclaimed' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
            <h3 className="text-sm font-bold text-[#0e1f4d]">
              Unclaimed School Leads — Outreach &amp; Profile Claims
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              These institutions have not registered an owner yet. Leads are grouped by institution so you can reach out to admissions directors, share lead counts, and invite them to claim their profile.
            </p>
          </div>

          {unclaimedGrouped.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
              No unclaimed schools with pending leads.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {unclaimedGrouped.map((grp) => (
                <div
                  key={`${grp.schoolName}_${grp.city}`}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-sm transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border border-slate-200">
                        Unclaimed
                      </span>
                      <span className="rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-xs font-bold">
                        {grp.leads.length} Lead{grp.leads.length > 1 ? 's' : ''}
                      </span>
                    </div>

                    <h4 className="font-bold text-[#0e1f4d] text-base mt-2.5 leading-snug">
                      Leads from {grp.schoolName}, {grp.city}
                    </h4>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <p>
                        <strong>Latest Enquiry:</strong> {grp.leads[0]?.parentName} ({grp.leads[0]?.classApplying || 'Class 6'})
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        Phone: {grp.leads[0]?.phone}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleInviteSchool(grp.schoolName, grp.city, grp.leads.length)}
                      className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 py-2 text-center text-xs font-bold text-white transition shadow-2xs cursor-pointer"
                    >
                      Invite School to Claim →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLeadId(grp.leads[0]?.id || null)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tables with Max 5 Clear Columns: School, Plan, Date, Parent/Lead Details, Status/Actions */}
      {activeTab !== 'unclaimed' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">School</th>
                  <th className="p-3.5">Plan</th>
                  <th className="p-3.5">Parent &amp; Lead Details</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Status &amp; Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-400 italic">
                      Loading leads...
                    </td>
                  </tr>
                ) : filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-400 italic">
                      No leads found matching current tab and filters.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const isClaimed = lead.claimState === 'claimed'
                    const isPaid = lead.planInfo.isPaid

                    return (
                      <tr
                        key={lead.id}
                        onClick={() => setActiveLeadId(lead.id)}
                        className="hover:bg-slate-50/70 transition cursor-pointer"
                      >
                        {/* Col 1: School Name + Tag */}
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900 text-sm">
                            {lead.schoolName}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            {isClaimed ? (
                              <span className="rounded bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">
                                CLAIMED
                              </span>
                            ) : (
                              <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                Unclaimed
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500 font-medium">
                              {lead.schoolCity}
                            </span>
                          </div>
                        </td>

                        {/* Col 2: Plan & Switcher */}
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                isPaid
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {lead.planInfo.label}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {lead.planInfo.endDate ? `Expires: ${lead.planInfo.endDate}` : 'Starter rules'}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setPlanChangeSchool({
                                id: lead.schoolId,
                                name: lead.schoolName,
                                current: isPaid ? 'paid' : 'free',
                              })
                            }}
                            className="text-[10px] text-blue-600 hover:text-blue-800 hover:underline mt-1 font-semibold block"
                          >
                            Switch to {isPaid ? 'Free' : 'Paid'} →
                          </button>
                        </td>

                        {/* Col 3: Parent & Lead Details (Super Admin always sees full unmasked details) */}
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900">
                            {lead.parentName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 space-x-2">
                            {lead.childName && <span>Child: <strong>{lead.childName}</strong></span>}
                            {lead.classApplying && <span>Class: <strong>{lead.classApplying}</strong></span>}
                          </div>
                          <div className="text-[11px] font-mono text-slate-700 mt-1 space-x-2">
                            <span>📞 {lead.phone}</span>
                            <span>✉️ {lead.email}</span>
                          </div>
                        </td>

                        {/* Col 4: Date */}
                        <td className="p-3.5 text-slate-600 text-[11px] whitespace-nowrap">
                          {new Date(lead.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                          <span className="block text-[10px] text-slate-400 uppercase mt-0.5">
                            via {lead.source}
                          </span>
                        </td>

                        {/* Col 5: Status & Actions */}
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-bold text-blue-700">
                            {lead.stageLabel || lead.stage}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setActiveLeadId(lead.id)
                            }}
                            className="ml-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs transition"
                          >
                            Details →
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Plan Switch Confirmation Dialog */}
      {planChangeSchool && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-[#0e1f4d]">
              Change Plan for {planChangeSchool.name}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to change this school to{' '}
              <strong>{planChangeSchool.current === 'paid' ? 'Free Plan' : 'Paid Plan'}</strong>?
              {planChangeSchool.current === 'free'
                ? ' Unlocks full lead details (phone, email, message, notes) across all past and future leads.'
                : ' Returns earlier and future leads to Free rules (contact masking on owner panel).'}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlanChangeSchool(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handlePlanToggle(planChangeSchool.id, planChangeSchool.name, planChangeSchool.current)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                Confirm Plan Switch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lead Drawer (Full details view for Super Admin) */}
      <LeadDrawer
        leadId={activeLeadId}
        isOpen={Boolean(activeLeadId)}
        onClose={() => setActiveLeadId(null)}
        onUpdated={() => loadLeads()}
        apiPrefix="/api/super-admin"
        templates={templates}
        isAdmin={true}
        isFreePlan={false}
      />

      {/* Add Lead Modal */}
      {showAddModal && (
        <LeadAddModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onCreated={() => {
            setShowAddModal(false)
            loadLeads()
            triggerGlobalToast({
              type: 'success',
              title: 'LEAD CREATED SUCCESSFULLY',
              description: 'New admission enquiry recorded and assigned.',
            })
          }}
          apiPrefix="/api/super-admin"
          schoolOptions={[]}
        />
      )}

      {/* Templates Modal */}
      {showTemplatesModal && (
        <LeadTemplateModal
          isOpen={showTemplatesModal}
          onClose={() => setShowTemplatesModal(false)}
          templates={templates}
          onTemplatesChanged={() => {
            setShowTemplatesModal(false)
            triggerGlobalToast({
              type: 'success',
              title: 'TEMPLATES UPDATED',
              description: 'Follow-up message templates saved.',
            })
          }}
          apiPrefix="/api/super-admin"
        />
      )}
    </div>
  )
}
