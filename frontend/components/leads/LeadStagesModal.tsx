'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/admin-api'

interface LeadStagesModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
}

interface StageItem {
  key: string
  label: string
  meaning: string
  parentLabel: string
}

const DEFAULT_STAGE_LIST: StageItem[] = [
  { key: 'new', label: 'New', meaning: 'New lead received', parentLabel: 'Enquiry sent' },
  { key: 'contacted', label: 'Contacted', meaning: 'School has made contact', parentLabel: 'School has replied' },
  { key: 'in_discussion', label: 'In discussion', meaning: 'Active discussion / visit planned', parentLabel: 'School is in touch' },
  { key: 'applied', label: 'Applied', meaning: 'Application submitted', parentLabel: 'Application received' },
  { key: 'admitted', label: 'Admitted', meaning: 'Admission granted & fee paid', parentLabel: 'Admission confirmed' },
  { key: 'lost', label: 'Lost', meaning: 'Lead decided elsewhere / closed', parentLabel: 'Closed' },
]

export default function LeadStagesModal({
  isOpen,
  onClose,
  onSaved,
}: Readonly<LeadStagesModalProps>) {
  const [stages, setStages] = useState<StageItem[]>(DEFAULT_STAGE_LIST)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let active = true

    api<any>('/super-admin/leads/stages')
      .then((res) => {
        if (!active) return
        let rawList: any[] = []
        if (Array.isArray(res)) {
          rawList = res
        } else if (Array.isArray(res?.data)) {
          rawList = res.data
        } else if (Array.isArray(res?.data?.stages)) {
          rawList = res.data.stages
        } else if (Array.isArray(res?.stages)) {
          rawList = res.stages
        }

        if (rawList.length > 0) {
          const mapped = rawList
            .map((item) => ({
              key: String(item.stageKey || item.key || ''),
              label: String(item.displayName || item.label || item.key || ''),
              meaning: String(item.meaning || ''),
              parentLabel: String(item.parentLabel || item.parent_label || ''),
            }))
            .filter((s) => s.key)
          setStages(mapped)
        } else {
          setStages(DEFAULT_STAGE_LIST)
        }
      })
      .catch(() => {
        if (active) {
          setStages((prev) => (prev && prev.length > 0 ? prev : DEFAULT_STAGE_LIST))
        }
      })

    return () => {
      active = false
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErrorMsg(null)
    try {
      const payloadStages = (stages || []).map((s) => ({
        stageKey: s.key,
        displayName: s.label,
        parentLabel: s.parentLabel,
      }))
      await api('/super-admin/leads/stages', 'PUT', { stages: payloadStages })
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
            {(stages ?? []).map((st, i) => (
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
                        (prev ?? []).map((item, idx) => (idx === i ? { ...item, label: val } : item))
                      )
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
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
              className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Save Stage Names'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
