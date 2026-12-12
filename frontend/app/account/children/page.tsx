'use client'

import { useState } from 'react'
import { useParent } from '@/components/account/ParentShell'
import { parentApi, type Child } from '@/lib/parent-api'

export default function ChildrenPage() {
  const { children, activeChild, switchChild, refreshData } = useParent()
  const [editingChild, setEditingChild] = useState<Child | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)

  // Form fields
  const [name, setName] = useState('')
  const [classApplying, setClassApplying] = useState('Class 6')
  const [gender, setGender] = useState('Boys')
  const [board, setBoard] = useState('CBSE')
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setErrorMsg('Please enter the student full name.')
      return
    }
    setSaving(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      if (editingChild) {
        await parentApi.updateChild(editingChild.id, { name: name.trim(), classApplying, gender, board })
        setSuccessMsg(`Updated profile for ${name.trim()}.`)
      } else {
        await parentApi.createChild({ name: name.trim(), classApplying, gender, board, typePreference: 'boarding' })
        setSuccessMsg(`Added student profile for ${name.trim()}.`)
      }
      await refreshData()
      setShowAddModal(false)
      setEditingChild(null)
      setName('')
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not save student profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, childName: string) => {
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      await parentApi.deleteChild(id)
      setConfirmDeleteId(null)
      setSuccessMsg(`Deleted profile for ${childName}.`)
      await refreshData()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete student profile.')
    }
  }

  const openEdit = (ch: Child) => {
    setEditingChild(ch)
    setName(ch.name)
    setClassApplying(ch.classApplying)
    setGender(ch.gender || 'Boys')
    setBoard(ch.board || 'CBSE')
    setShowAddModal(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">My Children Profiles</h1>
          <p className="text-xs text-slate-500 mt-1">
            Child profiles automatically pre-fill common application forms and configure school eligibility rules.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingChild(null)
            setName('')
            setShowAddModal(true)
          }}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
        >
          + Add Child Profile
        </button>
      </div>

      {successMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {successMsg}
        </div>
      )}
      {errorMsg && !showAddModal && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {children.map((ch) => {
          const isActive = activeChild?.id === ch.id
          return (
            <div
              key={ch.id}
              className={`flex flex-col justify-between rounded-3xl border p-5 transition ${
                isActive ? 'bg-blue-50/50 border-blue-300 ring-2 ring-blue-500/20 shadow-md' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white font-black text-base shadow-sm">
                    {ch.name[0]}
                  </span>
                  {isActive ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                      Active Child
                    </span>
                  ) : (
                    <button
                      onClick={() => switchChild(ch.id)}
                      className="px-2.5 py-0.5 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-[10px] font-semibold"
                    >
                      Set Active
                    </button>
                  )}
                </div>

                <h3 className="mt-3 text-base font-bold text-slate-900">{ch.name}</h3>
                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <p><strong>Class Applying:</strong> {ch.classApplying}</p>
                  <p><strong>Board Preference:</strong> {ch.board || 'Any'}</p>
                  <p><strong>Gender:</strong> {ch.gender || 'Not specified'}</p>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => openEdit(ch)}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Edit Profile
                </button>
                {confirmDeleteId === ch.id ? (
                  <span className="flex items-center gap-2">
                    <button
                      onClick={() => handleDelete(ch.id, ch.name)}
                      className="text-rose-600 font-bold hover:underline"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(ch.id)}
                    className="text-slate-400 hover:text-rose-600 font-medium"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            {errorMsg && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              {editingChild ? 'Edit Child Profile' : 'Add Child Profile'}
            </h2>
            <form onSubmit={handleSave} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class Applying *</label>
                  <select
                    value={classApplying}
                    onChange={(e) => setClassApplying(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    {['Playgroup', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Boys">Boy</option>
                    <option value="Girls">Girl</option>
                    <option value="Co-ed">Co-ed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Board Preference</label>
                <select
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600"
                >
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE">ICSE</option>
                  <option value="IB">IB</option>
                  <option value="Cambridge (IGCSE)">Cambridge</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
