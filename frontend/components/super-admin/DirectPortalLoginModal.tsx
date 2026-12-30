'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/admin-api'
import { triggerGlobalToast } from '@/components/common/GlobalToast'

interface DirectPortalLoginModalProps {
  isOpen: boolean
  onClose: () => void
}

interface CandidateOwner {
  id: string
  name: string
  email: string
  schoolName: string
}

interface CandidateParent {
  id: string
  name: string
  email: string
  role: string
}

export default function DirectPortalLoginModal({ isOpen, onClose }: Readonly<DirectPortalLoginModalProps>) {
  const router = useRouter()
  const [portalType, setPortalType] = useState<'owner' | 'parent'>('owner')
  const [owners, setOwners] = useState<CandidateOwner[]>([])
  const [parents, setParents] = useState<CandidateParent[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setLoading(true)
    setErrorMsg('')
    api<{ data: { owners: CandidateOwner[]; parents: CandidateParent[] } }>('/super-admin/impersonate')
      .then((res) => {
        const oList = res?.data?.owners || []
        const pList = res?.data?.parents || []
        setOwners(oList)
        setParents(pList)
        setSelectedId(oList[0]?.id || pList[0]?.id || '')
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load portal accounts')
      })
      .finally(() => setLoading(false))
  }, [isOpen])

  if (!isOpen) return null

  const activeList = (portalType === 'owner' ? owners : parents).filter((item) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      ('schoolName' in item && item.schoolName.toLowerCase().includes(q))
    )
  })

  const effectiveId = activeList.some((x) => x.id === selectedId) ? selectedId : (activeList[0]?.id || '')

  const handleDirectLogin = async () => {
    if (!effectiveId || busy) return
    setBusy(true)
    setErrorMsg('')
    try {
      const res = await api<{
        data: { impersonating: boolean; targetName: string; targetEmail: string; role: string; originalAdminEmail: string }
      }>('/super-admin/impersonate', 'POST', { userId: effectiveId, portal: portalType })

      try {
        sessionStorage.setItem('gg_impersonation', JSON.stringify(res.data))
        localStorage.removeItem('gurukul_owner_active_school_id')
        localStorage.removeItem('gurukul_owner_active_school')
      } catch {}

      triggerGlobalToast({
        type: 'success',
        title: 'PORTAL SESSION ACTIVE',
        description: `Viewing portal as ${res.data.targetName} (${res.data.targetEmail}).`,
      })
      onClose()
      router.push(portalType === 'owner' ? '/owner/dashboard' : '/account')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start portal session')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden text-(--ad-ink)">
        <div className="bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-xl">
              🔑
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">Super Admin Portal Switch</h2>
              <p className="text-xs text-blue-200 mt-0.5">
                Start an audited session as an active School Owner or Parent account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white transition text-xs font-bold cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              1. Portal Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPortalType('owner')
                  setSelectedId(owners[0]?.id || '')
                }}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  portalType === 'owner'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-slate-900">🏫 School Owner</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{owners.length} active owner(s)</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortalType('parent')
                  setSelectedId(parents[0]?.id || '')
                }}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  portalType === 'parent'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-slate-900">👨‍👩‍👧 Parent / Student</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{parents.length} active user(s)</p>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              2. Choose Account
            </label>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, school, or email..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
            />
            {loading ? (
              <p className="text-xs text-slate-400 py-3">Loading live accounts from database...</p>
            ) : activeList.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No matching active accounts found.</p>
            ) : (
              <select
                value={effectiveId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
              >
                {activeList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {'schoolName' in item && item.schoolName ? ` — ${item.schoolName}` : ''} ({item.email})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!effectiveId || busy}
              onClick={() => void handleDirectLogin()}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {busy ? 'Switching Session...' : `Open ${portalType === 'owner' ? 'Owner' : 'Parent'} Portal →`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
