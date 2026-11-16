'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import type { LeadItem, LeadTemplateItem } from '@/components/leads/types'
import LeadsBoard from '@/components/leads/LeadsBoard'
import LeadsList from '@/components/leads/LeadsList'
import LeadDrawer from '@/components/leads/LeadDrawer'
import LeadReports from '@/components/leads/LeadReports'
import LeadAddModal from '@/components/leads/LeadAddModal'
import LeadTemplateModal from '@/components/leads/LeadTemplateModal'

import { useOwner } from '@/components/owner/OwnerContext'
import { useSchoolSubscription } from '@/lib/subscription'

export default function OwnerLeadsPage() {
  const { primarySchool } = useOwner()
  const sub = useSchoolSubscription(primarySchool?.id)
  const isFreePlan = sub.plan.contactsMasked

  const [view, setView] = useState<'board' | 'list' | 'today' | 'reports'>('board')
  const [leads, setLeads] = useState<LeadItem[]>([])
  const [templates, setTemplates] = useState<LeadTemplateItem[]>([])
  const [loading, setLoading] = useState(false)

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
    if (q) params.set('q', q)
    if (stageFilter) params.set('stage', stageFilter)
    if (sourceFilter) params.set('source', sourceFilter)
    if (noReplyOnly) params.set('noreply', '1')
    if (view === 'today') params.set('followup', 'today')

    api<{ data: { leads?: LeadItem[]; items?: LeadItem[] } }>(`/owner/leads?${params.toString()}`)
      .then((res) => {
        const list = res?.data?.leads || res?.data?.items || []
        setLeads(Array.isArray(list) ? list : [])
      })
      .catch(() => setLeads([]))
      .finally(() => setLoading(false))
  }, [q, stageFilter, sourceFilter, noReplyOnly, view])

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

  const handleExportCsv = () => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (stageFilter) params.set('stage', stageFilter)
    if (sourceFilter) params.set('source', sourceFilter)
    if (noReplyOnly) params.set('noreply', '1')
    params.set('format', 'csv')
    window.location.href = `/api/owner/leads?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      <Link
        href="/owner/dashboard"
        className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
      >
        ← Back to Dashboard
      </Link>
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-(--ad-ink)">
            Admissions Leads Inbox
          </h1>
          <p className="text-xs text-slate-500">
            Work enquiries, applications, and visits through six stages until enrolled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl bg-[#2563eb] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            + Add Lead
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            Reply Templates
          </button>
        </div>
      </div>

      {/* Free Plan Banner matching 6_owner_free_plan.png */}
      {isFreePlan && (
        <div className="relative overflow-hidden rounded-2xl border border-blue-200/90 bg-gradient-to-r from-blue-50 via-indigo-50/60 to-amber-50/40 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800 uppercase tracking-wide">
              <span>Free Starter Plan Active</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-[#0e1f4d]">
              Direct Contact Masking Enforced
            </h3>
            <p className="text-xs text-slate-600 max-w-xl">
              You are viewing the basic 5-field preview (Student, Parent, Country, City, Boarding type). Upgrade to Paid Plan to reveal verified mobile numbers, parent emails, and enable direct calling.
            </p>
          </div>
          <Link
            href="/owner/subscription"
            className="shrink-0 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] transition text-center"
          >
            Upgrade to Paid Plan →
          </Link>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 text-xs font-semibold">
        {(
          [
            ['board', 'Kanban Board'],
            ['list', 'List Table'],
            ['today', 'Follow-ups (Today / Overdue)'],
            ['reports', 'School Reports'],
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
      {view !== 'reports' && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
          <input
            type="text"
            placeholder="Search parent name, student, phone..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
          />

          {view !== 'today' && (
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
          )}

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-700 outline-none"
          >
            <option value="">All Sources</option>
            <option value="enquiry">Enquiry Form</option>
            <option value="application">Online Application</option>
            <option value="visit">Campus Visit</option>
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
      {view === 'reports' ? (
        <LeadReports apiPrefix="/api/owner" />
      ) : loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading your leads...</div>
      ) : view === 'board' ? (
        <LeadsBoard
          leads={leads}
          onSelectLead={(id) => {
            if (isFreePlan) setShowPaywallModal(true)
            setActiveLeadId(id)
          }}
          onMoveStage={handleMoveStage}
        />
      ) : (
        <LeadsList
          leads={leads}
          onSelectLead={(id) => {
            if (isFreePlan) setShowPaywallModal(true)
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

      {/* Paywall Upgrade Modal Matching Reference Images 3 & 4 */}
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
            <h3 className="text-lg font-bold text-navy">Leads Details</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              You have not enough leads remain. Please upgrade your plan to unlock direct parent phone numbers, verified emails, and instant callback options.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/owner/subscription"
                className="rounded-xl bg-[#0ea5e9] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0284c7] transition shadow-xs"
              >
                Extension Plan
              </Link>
              <Link
                href="/owner/subscription"
                className="rounded-xl bg-[#10b981] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#059669] transition shadow-xs"
              >
                Paid Plan →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <LeadAddModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={loadLeads}
        apiPrefix="/api/owner"
      />

      <LeadTemplateModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        templates={templates}
        onTemplatesChanged={loadTemplates}
        apiPrefix="/api/owner"
      />
    </div>
  )
}
