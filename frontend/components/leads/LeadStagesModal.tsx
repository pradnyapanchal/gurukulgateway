'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/admin-api'

interface LeadStagesModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
}

export default function LeadStagesModal({
  isOpen,
  onClose,
  onSaved,
}: Readonly<LeadStagesModalProps>) {
  const [stages, setStages] = useState<Array<{ key: string; label: string; meaning: string; parentLabel: string }>>([])
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    api<{ data: { stages: Array<{ key: string; label: string; meaning: string; parentLabel: string }> } }>('/super-admin/leads/stages')
      .then((res) => setStages(res.data.stages))
      .catch(() => null)
  }, [isOpen])

  if (!isOpen) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrorMsg(null)
    try {
      const stageMap: Record<string, string> = {}
      for (const s of stages) {
        stageMap[s.key] = s.label
      }
      await api('/super-admin/leads/stages', 'PUT', { stages: stageMap })
      onSaved()
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update stages')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-slate-900">Rename Stage Names</h3>
            <p className="text-xs text-slate-500">
              Renaming a stage updates the admin & school view everywhere. Parent-facing labels stay plain and unaffected.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{errorMsg}</p>
        )}

        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {stages.map((st, i) => (
              <div key={st.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Stage Key: {st.key}</span>
                  <span className="text-[11px] text-slate-500">Parent sees: &ldquo;{st.parentLabel}&rdquo;</span>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Display Label</label>
                  <input
                    type="text"
                    required
                    value={st.label}
                    onChange={(e) => {
                      const val = e.target.value
                      setStages((prev) =>
                        prev.map((item, idx) => (idx === i ? { ...item, label: val } : item))
                      )
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
            >
              {busy ? 'Saving...' : 'Save Stage Names'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
