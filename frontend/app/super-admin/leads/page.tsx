'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/admin-api'
import type { LeadItem, LeadTemplateItem } from '@/components/leads/types'
import LeadsBoard from '@/components/leads/LeadsBoard'
import LeadsList from '@/components/leads/LeadsList'
import LeadDrawer from '@/components/leads/LeadDrawer'
import LeadReports from '@/components/leads/LeadReports'
import LeadAddModal from '@/components/leads/LeadAddModal'
import LeadTemplateModal from '@/components/leads/LeadTemplateModal'
import LeadStagesModal from '@/components/leads/LeadStagesModal'

export default function SuperAdminLeadsPage() {
  const [view, setView] = useState<'board' | 'list' | 'callQueue' | 'waiting' | 'today' | 'reports'>('board')
  const [leads, setLeads] = useState<LeadItem[]>([])
  const [templates, setTemplates] = useState<LeadTemplateItem[]>([])
  const [schools, setSchools] = useState<Array<{ id: number; name: string }>>([])
  const [loading, setLoading] = useState(false)

  // Filters
  const [q, setQ] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [schoolFilter, setSchoolFilter] = useState('')
  const [noReplyOnly, setNoReplyOnly] = useState(false)

  // Drawer & Modals
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showTemplatesModal, setShowTemplatesModal] = useState(false)
  const [showStagesModal, setShowStagesModal] = useState(false)

  const loadTemplates = useCallback(() => {
    api<any>('/super-admin/leads/templates')
      .then((res) => {
        const raw = res?.data?.templates || res?.templates || res?.data || []
        setTemplates(Array.isArray(raw) ? raw : [])
      })
      .catch(() => setTemplates([]))
  }, [])

  const loadSchools = useCallback(() => {
    api<any>('/super-admin/schools')
      .then((res) => {
        const raw = res?.data?.schools || res?.data || res?.schools || res || []
        setSchools(Array.isArray(raw) ? raw : [])
      })
      .catch(() => setSchools([]))
  }, [])

  const loadLeads = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (stageFilter) params.set('stage', stageFilter)
    if (sourceFilter) params.set('source', sourceFilter)
    if (schoolFilter) params.set('schoolId', schoolFilter)
    if (noReplyOnly) params.set('noreply', '1')
    if (view === 'today') params.set('followup', 'today')

    api<{ data: { leads?: LeadItem[]; items?: LeadItem[] } }>(`/super-admin/leads?${params.toString()}`)
      .then((res) => {
        const list = res?.data?.leads || res?.data?.items || []
        setLeads(Array.isArray(list) ? list : [])
      })
      .catch(() => setLeads([]))
      .finally(() => setLoading(false))
  }, [q, stageFilter, sourceFilter, schoolFilter, noReplyOnly, view])

  useEffect(() => {
    loadTemplates()
    loadSchools()
  }, [loadTemplates, loadSchools])

  useEffect(() => {
    loadLeads()
  }, [loadLeads])

  // Move stage quick handler
  const handleMoveStage = async (id: string, stage: string) => {
    if (stage === 'lost') {
      setActiveLeadId(id)
      return
    }
    try {
      await api(`/super-admin/leads/${id}`, 'PATCH', { stage })
      loadLeads()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Stage change failed')
    }
  }

  // Bulk stage change handler
  const handleBulkStageChange = async (ids: string[], stage: string) => {
    try {
      await api('/super-admin/leads/bulk', 'POST', { ids, stage })
      loadLeads()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Bulk change failed')
    }
  }

  // CSV Export handler
  const handleExportCsv = () => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (stageFilter) params.set('stage', stageFilter)
    if (sourceFilter) params.set('source', sourceFilter)
    if (schoolFilter) params.set('schoolId', schoolFilter)
    if (noReplyOnly) params.set('noreply', '1')
    params.set('format', 'csv')
    window.location.href = `/api/super-admin/leads?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      {/* Top Header & View Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-(--ad-ink)">
            Unified Admission Leads
          </h1>
          <p className="text-xs text-slate-500">
            Centrally manage and monitor every family enquiry, application, campus visit, and counselling referral.
          </p>
        </div>

        {/* Action Buttons */}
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
            Templates
          </button>
          <button
            type="button"
            onClick={() => setShowStagesModal(true)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            Stage Names
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-slate-200 text-xs font-semibold no-scrollbar">
        {(
          [
            ['board', 'Kanban Board'],
            ['list', 'All Leads Table'],
            ['callQueue', '📞 Call Queue (My Calls)'],
            ['waiting', '⏳ Waiting for Decision'],
            ['today', '🔔 Follow-ups (Today / Overdue)'],
            ['reports', '📊 Conversion Reports'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setView(key)}
            className={`border-b-2 px-3.5 py-2.5 whitespace-nowrap transition cursor-pointer ${
              view === key
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filter Bar (for board, list, and today views) */}
      {view !== 'reports' && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
          <input
            type="text"
            placeholder="Search parent, child, phone..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
          />

          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-700 outline-none"
          >
            <option value="">All Schools</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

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
        <LeadReports apiPrefix="/api/super-admin" isAdmin />
      ) : loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading leads...</div>
      ) : view === 'board' ? (
        <LeadsBoard
          leads={leads}
          onSelectLead={(id) => setActiveLeadId(id)}
          onMoveStage={handleMoveStage}
          isAdmin
        />
      ) : view === 'callQueue' ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                Direct Counselor Call Queue (My Calls)
              </h3>
              <p className="text-[11px] text-blue-800">
                New enquiries not called yet, scheduled follow-up retries, and overdue parent decisions.
              </p>
            </div>
            <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white shadow-2xs">
              {leads.filter((l) => l.stage === 'new' || l.isOverdue || l.isDueToday).length} to Call
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {leads
              .filter((l) => l.stage === 'new' || l.isOverdue || l.isDueToday)
              .map((l) => (
                <div
                  key={l.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-md transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{l.parentName}</h4>
                      <p className="text-xs text-slate-500 font-medium">
                        Student: {l.childName || 'Applicant'} • {l.classApplying || 'Class pending'}
                      </p>
                    </div>
                    {l.stage === 'new' ? (
                      <span className="rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                        New / Not Called
                      </span>
                    ) : l.isOverdue ? (
                      <span className="rounded-lg bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5">
                        ⚠️ Overdue
                      </span>
                    ) : (
                      <span className="rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5">
                        🔔 Due Today
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 p-2.5 text-xs space-y-1">
                    <p className="text-slate-700">
                      <strong>School:</strong> {l.schoolName} ({l.schoolCity})
                    </p>
                    <p className="text-slate-700 font-mono">
                      <strong>Phone:</strong> {l.phone || '—'}
                    </p>
                    {l.followUpDate && (
                      <p className="text-amber-800 font-medium">
                        <strong>Due Date:</strong> {l.followUpDate}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <a
                      href={`tel:${l.phone}`}
                      className="flex-1 rounded-xl bg-white border border-slate-300 py-2 text-center text-xs font-semibold text-slate-700 hover:border-emerald-600 hover:text-emerald-700 transition"
                    >
                      📞 Dial Parent
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveLeadId(l.id)}
                      className="flex-1 rounded-xl bg-[#2563eb] py-2 text-center text-xs font-bold text-white hover:bg-blue-700 shadow-2xs transition cursor-pointer"
                    >
                      Log Result →
                    </button>
                  </div>
                </div>
              ))}
          </div>

          {leads.filter((l) => l.stage === 'new' || l.isOverdue || l.isDueToday).length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-500">
              <span className="text-2xl block mb-2">🎉</span>
              <p className="font-semibold text-sm">Call Queue is All Caught Up!</p>
              <p className="text-xs text-slate-400 mt-1">No pending new enquiries or overdue decision follow-ups.</p>
            </div>
          )}
        </div>
      ) : view === 'waiting' ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                Waiting for Parent Decision (Pitched, Thinking)
              </h3>
              <p className="text-[11px] text-amber-900">
                Parents who said they will inform after a few days, sorted by promised decision due date.
              </p>
            </div>
            <span className="rounded-full bg-amber-600 px-3 py-1 text-xs font-bold text-white shadow-2xs">
              {leads.filter((l) => l.followUpDate).length} In Waiting
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {leads
              .filter((l) => l.followUpDate)
              .sort((a, b) => String(a.followUpDate).localeCompare(String(b.followUpDate)))
              .map((l) => (
                <div
                  key={l.id}
                  className="rounded-2xl border border-amber-200/90 bg-white p-4 shadow-2xs hover:shadow-md transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{l.parentName}</h4>
                      <p className="text-xs text-slate-500 font-medium">
                        Student: {l.childName || 'Applicant'} • {l.schoolName}
                      </p>
                    </div>
                    <span className="rounded-lg bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-1">
                      Due: {l.followUpDate}
                    </span>
                  </div>

                  <div className="rounded-xl bg-amber-50/50 border border-amber-100 p-2.5 text-xs text-amber-950 space-y-1">
                    <p>
                      <strong>Status:</strong> {l.stageDisplay} ({l.parentLabel})
                    </p>
                    <p className="font-mono">
                      <strong>Contact:</strong> {l.phone || l.email || '—'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveLeadId(l.id)}
                    className="w-full rounded-xl bg-amber-600 py-2 text-center text-xs font-bold text-white hover:bg-amber-700 shadow-2xs transition cursor-pointer"
                  >
                    📞 Follow-up Call &amp; Log Result →
                  </button>
                </div>
              ))}
          </div>

          {leads.filter((l) => l.followUpDate).length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-500">
              <span className="text-2xl block mb-2">⏳</span>
              <p className="font-semibold text-sm">No Leads in &quot;Waiting for Decision&quot;</p>
              <p className="text-xs text-slate-400 mt-1">When counselors log &quot;Will inform later&quot;, leads appear here automatically.</p>
            </div>
          )}
        </div>
      ) : (
        <LeadsList
          leads={leads}
          onSelectLead={(id) => setActiveLeadId(id)}
          onBulkStageChange={handleBulkStageChange}
          isAdmin
        />
      )}

      {/* Lead Drawer */}
      <LeadDrawer
        leadId={activeLeadId}
        isOpen={Boolean(activeLeadId)}
        onClose={() => setActiveLeadId(null)}
        onUpdated={loadLeads}
        apiPrefix="/api/super-admin"
        templates={templates}
        isAdmin
      />

      {/* Modals */}
      <LeadAddModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={loadLeads}
        apiPrefix="/api/super-admin"
        schoolOptions={schools}
      />

      <LeadTemplateModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        templates={templates}
        onTemplatesChanged={loadTemplates}
        apiPrefix="/api/super-admin"
      />

      <LeadStagesModal
        isOpen={showStagesModal}
        onClose={() => setShowStagesModal(false)}
        onSaved={loadLeads}
      />
    </div>
  )
}
