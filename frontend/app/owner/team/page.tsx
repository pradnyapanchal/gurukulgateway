'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconCheck } from '@/components/admin/icons'
import { api } from '@/lib/admin-api'

interface TeamMember {
  id: string
  name: string
  email: string
  phone: string
  role: 'Admissions Head' | 'Counselor' | 'Coordinator'
  assignedLeads: number
  status: 'active' | 'pending'
  joinedAt: string
}

export default function OwnerTeamPage() {
  const router = useRouter()
  const [team, setTeam] = useState<TeamMember[]>([])
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePhone, setInvitePhone] = useState('')
  const [invitePassword, setInvitePassword] = useState('')
  const [inviteRole, setInviteRole] = useState<TeamMember['role']>('Counselor')
  const [toast, setToast] = useState<string | null>(null)
  const [autoAssign, setAutoAssign] = useState(true)

  useEffect(() => {
    api<{ data: Array<{ id: string; name: string; email: string; phone?: string; role?: string; active?: boolean; addedAt?: string }> }>('/owner/team')
      .then((res) => {
        const rows = Array.isArray(res?.data) ? res.data : []
        setTeam(
          rows.map((r) => ({
            id: String(r.id),
            name: r.name,
            email: r.email,
            phone: r.phone || '',
            role: (r.role === 'admin' ? 'Admissions Head' : r.role === 'viewer' ? 'Coordinator' : 'Counselor') as TeamMember['role'],
            assignedLeads: 0,
            status: r.active === false ? 'pending' : 'active',
            joinedAt: r.addedAt ? r.addedAt.slice(0, 10) : 'Active',
          }))
        )
      })
      .catch(() => setTeam([]))
  }, [])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteName.trim() || !inviteEmail.trim()) return

    const apiRole = inviteRole === 'Admissions Head' ? 'admin' : inviteRole === 'Coordinator' ? 'viewer' : 'counsellor'
    try {
      const res = await api<{ data: { id: string; name: string; email: string; addedAt?: string } }>('/owner/team', 'POST', {
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        phone: invitePhone.trim(),
        password: invitePassword.trim() || undefined,
        role: apiRole,
      })
      const newMember: TeamMember = {
        id: String(res.data?.id || `team-${Date.now()}`),
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        phone: invitePhone.trim() || '',
        role: inviteRole,
        assignedLeads: 0,
        status: 'active',
        joinedAt: res.data?.addedAt ? res.data.addedAt.slice(0, 10) : 'Added just now',
      }
      setTeam([newMember, ...team])
      setShowInviteModal(false)
      setInviteName('')
      setInviteEmail('')
      setInvitePhone('')
      setInvitePassword('')
      showToast(`Added ${newMember.name} (${newMember.email}) to team.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add team member')
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Banner with Gurukul Inspiration Vibe & Back Button */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/40 p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(14,31,77,0.08),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-32 w-32 rounded-full bg-amber-400/10 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              >
                <span>← Back</span>
              </button>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-xs font-bold text-[#2563eb] shadow-2xs">
                <span className="size-2 rounded-full bg-[#2563eb] animate-pulse" />
                <span>Admissions Team &amp; Delegation</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              Staff &amp; Lead Assignment
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Invite admissions counselors, assign parent leads, and manage staff follow-up notifications.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] transition cursor-pointer"
            >
              + Invite Staff Member
            </button>
          </div>
        </div>

        {toast && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 animate-in fade-in">
            <IconCheck className="size-4 text-emerald-600 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
      </div>

      {/* Auto-assignment & Metrics Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Active Counselors</span>
          <p className="mt-1 text-2xl font-bold text-[#0e1f4d]">{team.filter((t) => t.status === 'active').length}</p>
          <span className="text-[11px] text-emerald-600">Handling campus admissions</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Pending Invitations</span>
          <p className="mt-1 text-2xl font-bold text-amber-600">{team.filter((t) => t.status === 'pending').length}</p>
          <span className="text-[11px] text-slate-400">Awaiting acceptance</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">Round-Robin Lead Assignment</span>
            <p className="mt-0.5 text-xs font-bold text-[#0e1f4d]">{autoAssign ? 'Enabled (Even Split)' : 'Manual Assignment'}</p>
            <span className="text-[10px] text-slate-400">Routes new leads automatically</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setAutoAssign(!autoAssign)
              showToast(autoAssign ? 'Switched to Manual Lead Assignment' : 'Round-Robin Lead Assignment Enabled')
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
              autoAssign ? 'bg-[#2563eb]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                autoAssign ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Team Roster Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0e1f4d]">Staff &amp; Counselors Directory</h2>
            <p className="text-xs text-slate-500">Staff members receiving lead follow-ups and parent notifications</p>
          </div>
          <span className="text-xs font-semibold text-slate-400">{team.length} Members</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5">Staff Member</th>
                <th>Role</th>
                <th>Assigned Leads</th>
                <th>Status</th>
                <th>Joined</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {team.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3">
                    <b className="font-bold text-[#0e1f4d] block text-xs">{m.name}</b>
                    <span className="text-slate-400 text-[11px] block">{m.email}</span>
                    <a href={`tel:${m.phone}`} className="text-blue-600 text-[10px] font-mono hover:underline">
                      {m.phone}
                    </a>
                  </td>
                  <td>
                    <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                      {m.role}
                    </span>
                  </td>
                  <td>
                    <span className="font-bold text-[#0e1f4d] text-xs">{m.assignedLeads}</span>
                    <span className="text-slate-400 text-[10px] block">leads in progress</span>
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        m.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {m.status === 'active' ? '● Active' : '⏱ Pending Invite'}
                    </span>
                  </td>
                  <td className="text-slate-500 text-[11px]">{m.joinedAt}</td>
                  <td className="text-right">
                    <Link
                      href={`/owner/leads?counselor=${encodeURIComponent(m.name)}`}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition inline-block"
                    >
                      View Leads →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0e1f4d]">Invite Admissions Staff</h3>
                <p className="text-xs text-slate-500">Send an invitation link to join your school lead workspace</p>
              </div>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="size-7 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInvite} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarti Joshi"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. aarti.j@school.edu.in"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Mobile Phone (Direct Call)</label>
                <input
                  type="tel"
                  placeholder="+91 98000 00000"
                  value={invitePhone}
                  onChange={(e) => setInvitePhone(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Initial Login Password (optional — OTP always works)</label>
                <input
                  type="password"
                  placeholder="Min 8 chars (or leave blank for email OTP login)"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  className="w-full h-8.5 rounded-xl border border-slate-200 px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Staff Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as TeamMember['role'])}
                  className="w-full h-8.5 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                >
                  <option value="Counselor">Admissions Counselor</option>
                  <option value="Admissions Head">Admissions Head</option>
                  <option value="Coordinator">Admissions Coordinator</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8] shadow-2xs"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
