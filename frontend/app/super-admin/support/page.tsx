'use client'

import { useEffect, useState, useCallback } from 'react'
import { api } from '@/lib/admin-api'
import PageLoader from '@/components/ui/Loading'
import DataActionsBar from '@/components/ui/DataActionsBar'

interface ReplyItem {
  id: string
  author: string
  authorEmail?: string
  message: string
  createdAt: string
}

interface SupportTicket {
  id: string
  userId: string
  userName: string
  userEmail: string
  userRole?: string
  subject: string
  category: string
  message: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  createdAt: string
  updatedAt: string
  replies?: ReplyItem[]
  lastReply?: string
}

export default function SuperAdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('active')
  const [stateFilter, setStateFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null)
  const [replyText, setReplyText] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const loadTickets = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set('q', searchQuery.trim())

    api<{ data: SupportTicket[] }>(`/super-admin/support/tickets?${params.toString()}`)
      .then((res) => {
        setTickets(res.data || [])
      })
      .catch(() => {
        setTickets([])
      })
      .finally(() => setLoading(false))
  }, [searchQuery])

  useEffect(() => {
    loadTickets()
  }, [loadTickets])

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    setUpdatingStatus(true)
    try {
      const res = await api<{ data: SupportTicket }>('/super-admin/support/tickets', 'POST', {
        action: 'status',
        ticketId,
        status: newStatus,
      })
      if (res?.data) {
        setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.data : t)))
        if (activeTicket?.id === ticketId) {
          setActiveTicket(res.data)
        }
      }
      setNotice(`Ticket status updated to ${newStatus}`)
      setTimeout(() => setNotice(null), 3000)
    } catch {
      alert('Failed to update ticket status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTicket || !replyText.trim()) return

    setSubmittingReply(true)
    try {
      const res = await api<{ data: SupportTicket }>('/super-admin/support/tickets', 'POST', {
        action: 'reply',
        ticketId: activeTicket.id,
        reply: replyText.trim(),
      })
      if (res?.data) {
        setTickets((prev) => prev.map((t) => (t.id === activeTicket.id ? res.data : t)))
        setActiveTicket(res.data)
      }
      setReplyText('')
      setNotice('Reply delivered and ticket author notified.')
      setTimeout(() => setNotice(null), 3000)
    } catch {
      alert('Failed to send reply')
    } finally {
      setSubmittingReply(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <span className="rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[11px] font-bold">Open</span>
      case 'in_progress':
        return <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-bold">In Progress</span>
      case 'resolved':
        return <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">Resolved</span>
      case 'closed':
        return <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[11px] font-bold">Closed</span>
      default:
        return <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[11px] font-bold">{status}</span>
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Support Tickets</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review and respond to support enquiries raised by school owners and institution administrators.
          </p>
        </div>
        <DataActionsBar rows={tickets.filter((t) => {
          const isHist = t.status === 'resolved' || t.status === 'closed'
          if (filterStatus === 'active' && isHist) return false
          if (filterStatus === 'history' && !isHist) return false
          if (filterStatus !== 'all' && filterStatus !== 'active' && filterStatus !== 'history' && t.status !== filterStatus) return false
          return true
        })} filename="gurukul_support_tickets" title="Support Tickets" onRefresh={loadTickets} />
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
          {notice}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search by ticket ID, subject, owner email, state, city..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-10 flex-1 min-w-[220px] rounded-xl border border-slate-300 bg-white px-3.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-600 focus:outline-hidden"
        />
        <input value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} placeholder="State filter..." className="h-10 w-36 rounded-xl border border-slate-300 bg-white px-3 text-xs" />
        <input value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} placeholder="City filter..." className="h-10 w-36 rounded-xl border border-slate-300 bg-white px-3 text-xs" />
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {([
            ['active', 'Active'],
            ['open', 'Open'],
            ['in_progress', 'In Progress'],
            ['history', 'History (Closed/Solved)'],
            ['all', 'All'],
          ] as const).map(([st, lbl]) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                filterStatus === st
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={tickets.length > 0 && tickets.every((t) => selectedIds.includes(t.id))}
            onChange={(e) => setSelectedIds(e.target.checked ? tickets.map((t) => t.id) : [])}
          />
          Select All ({selectedIds.length})
        </label>
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={async () => { for (const id of selectedIds) await handleStatusChange(id, 'resolved'); setSelectedIds([]) }} className="rounded bg-emerald-600 px-2.5 py-1 font-semibold text-white cursor-pointer">Mark Resolved</button>
            <button type="button" onClick={async () => { for (const id of selectedIds) await handleStatusChange(id, 'closed'); setSelectedIds([]) }} className="rounded bg-slate-700 px-2.5 py-1 font-semibold text-white cursor-pointer">Close (History)</button>
            <button type="button" onClick={async () => { for (const id of selectedIds) await handleStatusChange(id, 'open'); setSelectedIds([]) }} className="rounded bg-blue-600 px-2.5 py-1 font-semibold text-white cursor-pointer">Reopen</button>
          </div>
        )}
      </div>

      {/* Tickets Table / List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <PageLoader label="Loading tickets..." />
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-sm font-semibold">No support tickets found</p>
            <p className="text-xs text-slate-400 mt-1">
              {filterStatus !== 'all' || searchQuery
                ? 'Try clearing your search or status filter.'
                : 'Tickets submitted by school owners will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5 w-8">Select</th>
                  <th className="p-3.5">Ticket ID</th>
                  <th className="p-3.5">Owner / User</th>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets
                  .filter((t) => {
                    const isHist = t.status === 'resolved' || t.status === 'closed'
                    if (filterStatus === 'active' && isHist) return false
                    if (filterStatus === 'history' && !isHist) return false
                    if (filterStatus !== 'all' && filterStatus !== 'active' && filterStatus !== 'history' && t.status !== filterStatus) return false
                    const hay = `${t.subject} ${t.message} ${t.userName} ${t.userEmail}`.toLowerCase()
                    if (stateFilter.trim() && !hay.includes(stateFilter.trim().toLowerCase())) return false
                    if (cityFilter.trim() && !hay.includes(cityFilter.trim().toLowerCase())) return false
                    return true
                  })
                  .map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setActiveTicket(t)}
                    className="hover:bg-slate-50/80 transition cursor-pointer"
                  >
                    <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(t.id)}
                        onChange={(e) => setSelectedIds((prev) => e.target.checked ? [...prev, t.id] : prev.filter((x) => x !== t.id))}
                      />
                    </td>
                    <td className="p-3.5 font-mono font-bold text-blue-600">
                      {t.id}
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">{t.userName}</div>
                      <div className="text-[11px] text-slate-500">{t.userEmail}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-medium text-slate-900 line-clamp-1">{t.subject}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{t.message}</div>
                    </td>
                    <td className="p-3.5">
                      {getStatusBadge(t.status)}
                    </td>
                    <td className="p-3.5 text-slate-500 whitespace-nowrap">
                      {t.createdAt}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveTicket(t)
                        }}
                        className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition"
                      >
                        Inspect &amp; Reply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ticket Details & Reply Modal */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-blue-600 text-sm">{activeTicket.id}</span>
                  {getStatusBadge(activeTicket.status)}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">{activeTicket.subject}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* Requester Info */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-slate-500">Author:</span>{' '}
                  <strong className="text-slate-900">{activeTicket.userName}</strong> ({activeTicket.userEmail})
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Status:</span>
                  <select
                    disabled={updatingStatus}
                    value={activeTicket.status}
                    onChange={(e) => handleStatusChange(activeTicket.id, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Initial Message */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Original Query</span>
                <div className="rounded-xl bg-blue-50/60 border border-blue-200/80 p-4 text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {activeTicket.message}
                </div>
                <span className="text-[10px] text-slate-400 block text-right">{activeTicket.createdAt}</span>
              </div>

              {/* Replies Thread */}
              {activeTicket.replies && activeTicket.replies.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Responses</span>
                  {activeTicket.replies.map((r) => (
                    <div key={r.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-blue-700">{r.author}</span>
                        <span className="text-slate-400">{r.createdAt}</span>
                      </div>
                      <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">{r.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="space-y-3 pt-3 border-t border-slate-200">
                <label className="block font-bold text-slate-700">Reply to User</label>
                <textarea
                  required
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your official response to this school owner..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-slate-800 placeholder-slate-400 focus:border-blue-600 focus:outline-hidden text-xs"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="submit"
                    disabled={submittingReply || !replyText.trim()}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {submittingReply ? 'Sending...' : 'Send Reply'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
