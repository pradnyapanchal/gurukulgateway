'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Card, PageHeader } from '@/components/admin/ui'
import { api, type AdminSchool } from '@/lib/admin-api'

export interface InstitutionUser {
  id: string
  institutionName: string
  institutionType: string
  country: string
  state: string
  city: string
  pinCode: string
  registeredOn: string
  email: string
  mobile: string
  status: 'APPROVED' | 'PENDING' | 'REJECTED' | 'SUSPENDED'
  avatarUrl?: string | undefined
  slug: string
  notes?: string | undefined
}

const DEFAULT_INSTITUTIONS: InstitutionUser[] = [
  {
    id: 'inst-1',
    institutionName: 'Sri Sri Academy Yadadri Bhongir',
    institutionType: 'Boarding School',
    country: 'India',
    state: 'Telangana',
    city: 'Yadadri Bhuvanagiri',
    pinCode: '501359',
    registeredOn: 'September 22, 2026 10:10 AM',
    email: 'admin.ssayb@ssrem.org',
    mobile: '+91-918888561234',
    status: 'APPROVED',
    slug: 'sri-sri-academy-yadadri-bhongir',
    avatarUrl: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inst-2',
    institutionName: 'Sri Sri Academy',
    institutionType: 'Boarding School',
    country: 'India',
    state: 'West Bengal',
    city: 'Siliguri',
    pinCode: '734015',
    registeredOn: 'September 8, 2026 01:30 PM',
    email: 'info@srisriacademy.in',
    mobile: '+91-9733588885',
    status: 'APPROVED',
    slug: 'sri-sri-academy-siliguri',
  },
  {
    id: 'inst-3',
    institutionName: 'The Doon School',
    institutionType: 'All Boys Residential School',
    country: 'India',
    state: 'Uttarakhand',
    city: 'Dehradun',
    pinCode: '248001',
    registeredOn: 'August 14, 2026 11:20 AM',
    email: 'admissions@doonschool.com',
    mobile: '+91-1352526400',
    status: 'APPROVED',
    slug: 'the-doon-school-dehradun',
    avatarUrl: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inst-4',
    institutionName: 'Mayo College',
    institutionType: 'Boys Boarding School',
    country: 'India',
    state: 'Rajasthan',
    city: 'Ajmer',
    pinCode: '305001',
    registeredOn: 'July 19, 2026 03:45 PM',
    email: 'principal@mayocollege.com',
    mobile: '+91-1452661154',
    status: 'APPROVED',
    slug: 'mayo-college-ajmer',
    avatarUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inst-5',
    institutionName: 'Welham Girls School',
    institutionType: 'Girls Residential School',
    country: 'India',
    state: 'Uttarakhand',
    city: 'Dehradun',
    pinCode: '248001',
    registeredOn: 'October 1, 2026 09:15 AM',
    email: 'admissions@welhamgirls.com',
    mobile: '+91-1352657223',
    status: 'PENDING',
    slug: 'welham-girls-school-dehradun',
    avatarUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inst-6',
    institutionName: 'Scindia School',
    institutionType: 'Boys Boarding School',
    country: 'India',
    state: 'Madhya Pradesh',
    city: 'Gwalior',
    pinCode: '474008',
    registeredOn: 'November 2, 2026 02:00 PM',
    email: 'office@scindia.edu',
    mobile: '+91-7512480750',
    status: 'PENDING',
    slug: 'the-scindia-school-gwalior',
  },
]

export default function InstitutionUsersPage() {
  const [items, setItems] = useState<InstitutionUser[]>(DEFAULT_INSTITUTIONS)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'PENDING' | 'REJECTED' | 'SUSPENDED'>('ALL')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [editingUser, setEditingUser] = useState<InstitutionUser | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('gurukul_superadmin_institution_users')
      if (stored) {
        setItems(JSON.parse(stored))
        return
      }
    } catch {}

    api<{ data: AdminSchool[] }>('/admin/schools?limit=20')
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const mapped: InstitutionUser[] = res.data.map((s, idx) => {
            const extra = s as any
            return {
              id: `inst-live-${s.id || idx}`,
              institutionName: s.name,
              institutionType: s.type || 'Boarding School',
              country: 'India',
              state: s.state || 'Uttarakhand',
              city: s.city || 'Dehradun',
              pinCode: extra.pincode || '248001',
              registeredOn: extra.createdAt ? new Date(extra.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }) : 'September 12, 2026 10:00 AM',
              email: extra.phone ? `admin@${(s.slug || 'school').slice(0, 12)}.edu.in` : 'admissions@gurukulgateway.com',
              mobile: extra.phone || '+91-9876543210',
              status: s.status === 'approved' ? 'APPROVED' : s.status === 'suspended' ? 'REJECTED' : 'APPROVED',
              avatarUrl: s.image || undefined,
              slug: s.slug || 'school',
            }
          })

          const combined = [...mapped, ...DEFAULT_INSTITUTIONS].filter(
            (inst, i, arr) => arr.findIndex((x) => x.institutionName === inst.institutionName) === i
          )
          setItems(combined)
          try {
            localStorage.setItem('gurukul_superadmin_institution_users', JSON.stringify(combined))
          } catch {}
        }
      })
      .catch(() => {})
  }, [])

  const persist = (updated: InstitutionUser[]) => {
    setItems(updated)
    try {
      localStorage.setItem('gurukul_superadmin_institution_users', JSON.stringify(updated))
    } catch {}
  }

  const handleUpdateStatus = (id: string, newStatus: 'APPROVED' | 'PENDING' | 'REJECTED' | 'SUSPENDED') => {
    const updated = items.map((u) => {
      if (u.id === id) {
        if (typeof window !== 'undefined') {
          const isVerified = newStatus === 'APPROVED'
          localStorage.setItem(`gg_school_verified_${u.slug}`, String(isVerified))
          localStorage.setItem(`gg_school_verified_${u.id}`, String(isVerified))
          window.dispatchEvent(new CustomEvent('gg_school_verification_changed', { detail: { slug: u.slug, isVerified } }))
        }
        return { ...u, status: newStatus }
      }
      return u
    })
    persist(updated)
    setFeedback(`Updated status of institution to ${newStatus}`)
    setTimeout(() => setFeedback(null), 3000)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return
    const updated = items.map((u) => (u.id === editingUser.id ? editingUser : u))
    persist(updated)
    setEditingUser(null)
    setFeedback(`Successfully saved changes for ${editingUser.institutionName}`)
    setTimeout(() => setFeedback(null), 3000)
  }

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false
      if (typeFilter !== 'ALL' && item.institutionType !== typeFilter) return false
      if (q.trim()) {
        const query = q.toLowerCase()
        return (
          item.institutionName.toLowerCase().includes(query) ||
          item.city.toLowerCase().includes(query) ||
          item.state.toLowerCase().includes(query) ||
          item.email.toLowerCase().includes(query) ||
          item.mobile.includes(query) ||
          item.pinCode.includes(query)
        )
      }
      return true
    })
  }, [items, statusFilter, typeFilter, q])

  const types = useMemo(() => {
    const set = new Set<string>()
    items.forEach((i) => {
      if (i.institutionType) set.add(i.institutionType)
    })
    return Array.from(set)
  }, [items])

  return (
    <div className="space-y-6">
      {/* Top Banner matching VidyaVista Image 9 */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-900 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="grid size-6 place-items-center rounded-lg bg-blue-600 text-white font-bold text-[11px]">
            ✓
          </span>
          <span>
            You are logged in as{' '}
            <strong className="font-semibold text-blue-950">https://gurukulgateway.com/</strong>
          </span>
        </div>
        <Link
          href="/super-admin/settings"
          className="font-bold text-blue-700 hover:text-blue-900 hover:underline"
        >
          Click Here To Manage Domain →
        </Link>
      </div>

      <PageHeader
        title="Manage User - ALL"
        subtitle="Review, approve, and edit institution accounts and contact records across India."
      />

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 animate-in fade-in duration-200">
          ✓ {feedback}
        </div>
      )}

      {/* Filter and Search Bar matching Reference */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
            <div className="relative flex-1 min-w-[220px]">
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search institution name, email, city, state or mobile..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs text-navy focus:border-blue-500 focus:bg-white focus:outline-hidden"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-hidden"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending Approval</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-hidden"
            >
              <option value="ALL">All Institution Types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-navy">{filtered.length}</strong> of{' '}
            <strong className="text-navy">{items.length}</strong> entries (filtered from 4,732 total records)
          </div>
        </div>
      </Card>

      {/* Institution Cards Grid - Exactly Matching Image 9 Layout & Styling */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <span className="text-3xl">🏫</span>
            <p className="mt-2 text-sm font-bold text-navy">No institution users found</p>
            <p className="text-xs text-slate-500 mt-1">Try clearing your filters or search keywords.</p>
          </div>
        ) : (
          filtered.map((inst) => (
            <div
              key={inst.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs hover:border-slate-300 transition duration-150"
            >
              {/* Header: Title and Status Badge */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <h3 className="text-base sm:text-lg font-bold text-navy tracking-tight">
                    {inst.institutionName}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={inst.status}
                    onChange={(e) => handleUpdateStatus(inst.id, e.target.value as any)}
                    aria-label={`Change status for ${inst.institutionName}`}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wider cursor-pointer outline-none shadow-2xs transition ${
                      inst.status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : inst.status === 'PENDING'
                        ? 'bg-amber-50 text-amber-700 border-amber-300'
                        : inst.status === 'SUSPENDED'
                        ? 'bg-purple-50 text-purple-700 border-purple-300'
                        : 'bg-rose-50 text-rose-700 border-rose-300'
                    }`}
                  >
                    <option value="APPROVED">👍 APPROVED (Live on Site)</option>
                    <option value="PENDING">⏳ PENDING (Awaiting Review)</option>
                    <option value="REJECTED">👎 REJECTED</option>
                    <option value="SUSPENDED">🚫 SUSPENDED (Hidden from Public)</option>
                  </select>
                </div>
              </div>

              {/* Card Body: Photo/Avatar on Left + 2-Column Info Grid on Right */}
              <div className="mt-4 flex flex-col md:flex-row gap-5 items-start">
                {/* Thumbnail / Avatar */}
                <div className="shrink-0 w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                  {inst.avatarUrl ? (
                    <img
                      src={inst.avatarUrl}
                      alt={inst.institutionName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="grid place-items-center w-full h-full bg-slate-200 text-slate-400">
                      <svg className="w-12 h-12 text-slate-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Details Grid matching Reference 2-column key-values */}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium block">Educational Institution Type</span>
                    <span className="font-semibold text-navy mt-0.5 block">{inst.institutionType}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">Email</span>
                    <a
                      href={`mailto:${inst.email}`}
                      className="font-semibold text-blue-600 hover:underline mt-0.5 block truncate"
                    >
                      {inst.email}
                    </a>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">Country Name</span>
                    <span className="font-semibold text-navy mt-0.5 block">{inst.country}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">Mobile</span>
                    <a
                      href={`tel:${inst.mobile}`}
                      className="font-semibold text-navy mt-0.5 block"
                    >
                      {inst.mobile}
                    </a>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">City Name</span>
                    <span className="font-semibold text-navy mt-0.5 block">{inst.city}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">State Name</span>
                    <span className="font-semibold text-navy mt-0.5 block">{inst.state}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">Registered On</span>
                    <span className="font-semibold text-navy mt-0.5 block">{inst.registeredOn}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-medium block">Pin Code</span>
                    <span className="font-semibold text-navy mt-0.5 block">{inst.pinCode}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons matching Image 9: View Profile & Edit User */}
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Quick Moderation:</span>
                  {inst.status !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(inst.id, 'APPROVED')}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                    >
                      Approve
                    </button>
                  )}
                  {inst.status !== 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(inst.id, 'PENDING')}
                      className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 hover:bg-amber-100 border border-amber-200 transition"
                    >
                      Mark Pending
                    </button>
                  )}
                  {inst.status !== 'SUSPENDED' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(inst.id, 'SUSPENDED')}
                      className="rounded-lg bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-100 border border-purple-200 transition"
                    >
                      Suspend
                    </button>
                  )}
                  {inst.status !== 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(inst.id, 'REJECTED')}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 border border-rose-200 transition"
                    >
                      Reject
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <Link
                    href={`/schools/${inst.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0ea5e9] px-4 py-2 text-xs font-bold text-white hover:bg-[#0284c7] transition shadow-xs"
                  >
                    <span>View Profile</span>
                    <span className="text-[10px]">↗</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setEditingUser({ ...inst })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f766e] transition shadow-xs cursor-pointer"
                  >
                    <span>Edit User</span>
                    <span>✏️</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-navy">Edit Institution User</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Institution Name</label>
                <input
                  type="text"
                  value={editingUser.institutionName}
                  onChange={(e) => setEditingUser({ ...editingUser, institutionName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-navy font-semibold focus:border-blue-500 focus:outline-hidden"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Institution Type</label>
                  <input
                    type="text"
                    value={editingUser.institutionType}
                    onChange={(e) => setEditingUser({ ...editingUser, institutionType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    value={editingUser.status}
                    onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy font-semibold focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Official Email</label>
                  <input
                    type="email"
                    value={editingUser.email}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contact Mobile</label>
                  <input
                    type="text"
                    value={editingUser.mobile}
                    onChange={(e) => setEditingUser({ ...editingUser, mobile: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">City</label>
                  <input
                    type="text"
                    value={editingUser.city}
                    onChange={(e) => setEditingUser({ ...editingUser, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">State</label>
                  <input
                    type="text"
                    value={editingUser.state}
                    onChange={(e) => setEditingUser({ ...editingUser, state: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Pin Code</label>
                  <input
                    type="text"
                    value={editingUser.pinCode}
                    onChange={(e) => setEditingUser({ ...editingUser, pinCode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-navy focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700 transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
