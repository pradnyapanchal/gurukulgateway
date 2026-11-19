'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, Table } from '@/components/admin/ui'
import { api } from '@/lib/admin-api'

export interface EnquiryRow {
  id: string
  schoolName: string
  parentName: string
  phone: string
  email?: string
  classApplying?: string
  message?: string
  status: 'new' | 'contacted' | 'counselled' | 'closed'
  source?: string
  createdAt: string
  counsellorNote?: string
}

const DEFAULT_STARTER_ENQUIRIES: EnquiryRow[] = [
  {
    id: 'enq-seed-1',
    schoolName: 'GurukulGateway Admissions Desk',
    parentName: 'Vikramaditya Rathore',
    phone: '+91 98201 54321',
    email: 'vikram.rathore@gmail.com',
    classApplying: 'Class 7 (Grade VII)',
    message: 'Seeking top CBSE boarding school near Dehradun with sports facilities. Annual budget under ₹6 Lakhs.',
    status: 'new',
    source: 'Free Counselling',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: 'enq-seed-2',
    schoolName: 'Welham Girls School',
    parentName: 'Sunita Mehra',
    phone: '+91 98112 34567',
    email: 'sunita.mehra@hotmail.com',
    classApplying: 'Class 6 (Grade VI)',
    message: 'Enquiry for academic session 2027-28 entrance exam syllabus and hostel registration details.',
    status: 'contacted',
    source: 'School Profile Page',
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    counsellorNote: 'Called on WhatsApp. Shared admission brochure.',
  },
  {
    id: 'enq-seed-3',
    schoolName: 'The Doon School',
    parentName: 'Rajesh & Pooja Singhania',
    phone: '+91 99870 12345',
    email: 'rajesh.singhania@corp.in',
    classApplying: 'Class 8 (Grade VIII)',
    message: 'Interested in all-boys residential admissions for 2027-28 session. Need guidance on entrance preparation.',
    status: 'counselled',
    source: 'Free Counselling',
    createdAt: new Date(Date.now() - 3600000 * 36).toISOString(),
    counsellorNote: 'Counselling completed. Recommended 3 matching schools.',
  },
  {
    id: 'enq-seed-4',
    schoolName: 'GurukulGateway Admissions Desk (Pune)',
    parentName: 'Dr. Anand Joshi',
    phone: '+91 97654 32109',
    email: 'dranand.joshi@clinic.org',
    classApplying: 'Class 11 (Grade XI)',
    message: 'Looking for integrated science coaching with CBSE boarding near Pune or Maharashtra.',
    status: 'new',
    source: 'Free Counselling (Homepage)',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
]

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filterSource, setFilterSource] = useState<'all' | 'counselling' | 'school'>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEnquiry, setSelectedEnquiry] = useState<EnquiryRow | null>(null)
  const [counsellorNoteInput, setCounsellorNoteInput] = useState('')

  const loadAllEnquiries = useCallback(async () => {
    setLoading(true)
    let remoteEnquiries: EnquiryRow[] = []

    try {
      const res = await api<{ data: EnquiryRow[] }>('/admin/enquiries?limit=100').catch(() => null)
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
      remoteEnquiries = list as EnquiryRow[]
    } catch {}

    // Load local stored enquiries (e.g. from homepage counselling or counselling page)
    let localEnquiries: EnquiryRow[] = []
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('gg_local_enquiries_v1')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) localEnquiries = parsed
        }
      } catch {}
    }

    // Merge: local newest first, then remote, fallback to default seed
    const combined = [...localEnquiries, ...remoteEnquiries]
    if (combined.length === 0) {
      setEnquiries(DEFAULT_STARTER_ENQUIRIES)
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('gg_local_enquiries_v1', JSON.stringify(DEFAULT_STARTER_ENQUIRIES))
        } catch {}
      }
    } else {
      // Deduplicate by ID
      const seen = new Set<string>()
      const deduped: EnquiryRow[] = []
      for (const item of combined) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          deduped.push(item)
        }
      }
      setEnquiries(deduped)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadAllEnquiries()

    const onNewEnquiry = () => loadAllEnquiries()
    window.addEventListener('gg_new_enquiry', onNewEnquiry)
    window.addEventListener('storage', onNewEnquiry)
    return () => {
      window.removeEventListener('gg_new_enquiry', onNewEnquiry)
      window.removeEventListener('storage', onNewEnquiry)
    }
  }, [loadAllEnquiries])

  // Save status update
  const handleUpdateStatus = (id: string, newStatus: EnquiryRow['status']) => {
    const updated = enquiries.map((e) => (e.id === id ? { ...e, status: newStatus } : e))
    setEnquiries(updated)
    try {
      localStorage.setItem('gg_local_enquiries_v1', JSON.stringify(updated))
    } catch {}
  }

  // Save counsellor note
  const handleSaveNote = (id: string) => {
    const updated = enquiries.map((e) => (e.id === id ? { ...e, counsellorNote: counsellorNoteInput } : e))
    setEnquiries(updated)
    try {
      localStorage.setItem('gg_local_enquiries_v1', JSON.stringify(updated))
    } catch {}
    setSelectedEnquiry(null)
  }

  // Stats calculation
  const totalCount = enquiries.length
  const counsellingLeadsCount = enquiries.filter((e) =>
    e.source?.toLowerCase().includes('counselling') || e.schoolName.toLowerCase().includes('admissions desk')
  ).length
  const pendingCount = enquiries.filter((e) => e.status === 'new').length
  const contactedCount = enquiries.filter((e) => e.status === 'contacted' || e.status === 'counselled').length

  // Filtered list
  const filteredList = useMemo(() => {
    return enquiries.filter((item) => {
      if (filterSource === 'counselling') {
        const isCounselling = item.source?.toLowerCase().includes('counselling') || item.schoolName.toLowerCase().includes('admissions desk')
        if (!isCounselling) return false
      } else if (filterSource === 'school') {
        const isCounselling = item.source?.toLowerCase().includes('counselling') || item.schoolName.toLowerCase().includes('admissions desk')
        if (isCounselling) return false
      }

      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const match =
          item.parentName.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q) ||
          (item.email && item.email.toLowerCase().includes(q)) ||
          item.schoolName.toLowerCase().includes(q) ||
          (item.message && item.message.toLowerCase().includes(q))
        if (!match) return false
      }

      return true
    })
  }, [enquiries, filterSource, statusFilter, searchQuery])

  return (
    <div className="mx-auto w-full space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-blue-100 text-blue-700 font-bold text-sm">
              📬
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Parent Enquiries &amp; Admissions Leads
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Real-time feed of all parent admissions counselling submissions and direct school enquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAllEnquiries}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
        >
          <span>🔄 Refresh Leads</span>
        </button>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Leads</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{totalCount}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">All channels combined</p>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-xs">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Free Counselling</p>
          <p className="mt-1 text-2xl font-extrabold text-blue-900">{counsellingLeadsCount}</p>
          <p className="mt-0.5 text-[11px] text-blue-600">Guidance hotline requests</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Pending Callback</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-900">{pendingCount}</p>
          <p className="mt-0.5 text-[11px] text-amber-600">Requires response</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Contacted / Counseled</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-900">{contactedCount}</p>
          <p className="mt-0.5 text-[11px] text-emerald-600">Processed by team</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        {/* Source Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setFilterSource('all')}
            className={`rounded-xl px-3.5 py-2 transition cursor-pointer ${
              filterSource === 'all'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Enquiries ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterSource('counselling')}
            className={`rounded-xl px-3.5 py-2 transition cursor-pointer ${
              filterSource === 'counselling'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ★ Free Counselling Leads ({counsellingLeadsCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterSource('school')}
            className={`rounded-xl px-3.5 py-2 transition cursor-pointer ${
              filterSource === 'school'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            School Profiles ({totalCount - counsellingLeadsCount})
          </button>
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search parent, phone, school..."
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="new">New / Pending</option>
            <option value="contacted">Contacted</option>
            <option value="counselled">Counselled</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <Card>
        {loading ? (
          <div className="py-12 text-center text-xs font-semibold text-slate-400">Loading parent enquiries and leads…</div>
        ) : (
          <Table head={['Date', 'Channel / School', 'Parent & Contact', 'Phone', 'Class', 'Message & Requirement', 'Status & Action']}>
            {filteredList.map((e) => {
              const isCounselling = e.source?.toLowerCase().includes('counselling') || e.schoolName.toLowerCase().includes('admissions desk')
              const dateStr = new Date(e.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })

              return (
                <tr key={e.id} className="hover:bg-slate-50/80 transition text-xs">
                  {/* Date */}
                  <td className="px-3.5 py-3 text-slate-500 whitespace-nowrap font-medium">
                    {dateStr}
                  </td>

                  {/* Channel / School */}
                  <td className="px-3.5 py-3">
                    <div className="flex flex-col gap-1">
                      <span className="font-bold text-slate-900">{e.schoolName}</span>
                      {isCounselling ? (
                        <span className="inline-flex items-center gap-1 w-max rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                          ★ Free Counselling
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 w-max rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {e.source || 'Direct Enquiry'}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Parent & Contact */}
                  <td className="px-3.5 py-3">
                    <div className="font-semibold text-slate-900">{e.parentName}</div>
                    {e.email && <div className="text-[11px] text-slate-500">{e.email}</div>}
                  </td>

                  {/* Phone */}
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <a href={`tel:${e.phone}`} className="font-bold text-blue-600 hover:underline">
                      {e.phone}
                    </a>
                  </td>

                  {/* Class */}
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                      {e.classApplying || 'Class 6'}
                    </span>
                  </td>

                  {/* Message */}
                  <td className="max-w-xs px-3.5 py-3 text-slate-600">
                    <p className="line-clamp-2 leading-relaxed" title={e.message}>
                      {e.message || 'Admissions consultation request'}
                    </p>
                    {e.counsellorNote && (
                      <div className="mt-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 p-1.5 rounded border border-indigo-100">
                        Note: {e.counsellorNote}
                      </div>
                    )}
                  </td>

                  {/* Status & Actions */}
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <select
                        value={e.status}
                        onChange={(evt) => handleUpdateStatus(e.id, evt.target.value as EnquiryRow['status'])}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition cursor-pointer ${
                          e.status === 'new'
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : e.status === 'contacted'
                            ? 'border-blue-300 bg-blue-50 text-blue-800'
                            : e.status === 'counselled'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-300 bg-slate-50 text-slate-700'
                        }`}
                      >
                        <option value="new">● New (Pending)</option>
                        <option value="contacted">● Contacted</option>
                        <option value="counselled">✓ Counselled</option>
                        <option value="closed">Closed</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEnquiry(e)
                          setCounsellorNoteInput(e.counsellorNote || '')
                        }}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        title="Add Counsellor Note"
                      >
                        📝 Note
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </Table>
        )}
      </Card>

      {/* Counsellor Note Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Add Counsellor Note for {selectedEnquiry.parentName}
            </h3>
            <p className="text-xs text-slate-500">
              Record conversation details, recommended schools, and callback updates.
            </p>

            <textarea
              rows={3}
              value={counsellorNoteInput}
              onChange={(e) => setCounsellorNoteInput(e.target.value)}
              placeholder="e.g. Called parent on phone. Recommended Doon School and Welham. Follow-up tomorrow."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveNote(selectedEnquiry.id)}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
