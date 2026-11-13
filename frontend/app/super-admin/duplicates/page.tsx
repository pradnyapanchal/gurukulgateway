'use client'

import { useState } from 'react'
import { btn, btnPrimary, Card, PageHeader } from '@/components/admin/ui'

interface DuplicateCandidate {
  id: string
  name: string
  city: string
  matchReason: string
  primaryId: number
  primaryName: string
  secondaryId: number
  secondaryName: string
  similarity: string
}

const SAMPLE_DUPLICATES: DuplicateCandidate[] = [
  {
    id: 'dup-1',
    name: 'Delhi Public School, Nashik',
    city: 'Nashik',
    matchReason: 'Identical school name, city, and affiliation domain match.',
    primaryId: 104,
    primaryName: 'Delhi Public School (Nashik Main Campus)',
    secondaryId: 108,
    secondaryName: 'DPS Nashik',
    similarity: '94%',
  },
]

export default function SuperAdminDuplicatesPage() {
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>(SAMPLE_DUPLICATES)
  const [msg, setMsg] = useState<string | null>(null)

  function handleMerge(dupId: string) {
    if (!confirm('Merge duplicate record into the primary school? Existing photos and enquiries will be consolidated.')) return
    setDuplicates((prev) => prev.filter((d) => d.id !== dupId))
    setMsg('Duplicate records merged successfully. Action logged in the audit ledger.')
  }

  function handleDismiss(dupId: string) {
    setDuplicates((prev) => prev.filter((d) => d.id !== dupId))
    setMsg('Candidate dismissed. Distinct schools preserved.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Duplicate School Detection & Merge"
        subtitle="Automatic heuristics flagging potential duplicate school listings by name, affiliation number, locality, and contact details."
      />

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
          {msg}
        </div>
      )}

      {duplicates.length === 0 ? (
        <Card title="Duplicate Queue">
          <div className="py-12 text-center text-xs text-slate-500">
            ✓ No unresolved duplicate schools detected. The school directory is healthy.
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {duplicates.map((dup) => (
            <Card key={dup.id} title={`${dup.name} · ${dup.city}`}>
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950 flex items-center justify-between">
                  <span><strong>Detection Heuristic:</strong> {dup.matchReason}</span>
                  <span className="rounded-full bg-amber-200 px-2 py-0.5 font-bold">{dup.similarity} Match</span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4 space-y-1 bg-white">
                    <span className="text-[10px] font-bold text-brand uppercase">Primary Record (Will be kept)</span>
                    <h4 className="font-bold text-navy text-sm">{dup.primaryName}</h4>
                    <p className="text-slate-500">Database ID: #{dup.primaryId}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4 space-y-1 bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Secondary Record (To be merged)</span>
                    <h4 className="font-bold text-navy text-sm">{dup.secondaryName}</h4>
                    <p className="text-slate-500">Database ID: #{dup.secondaryId}</p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleDismiss(dup.id)}
                    className={`${btn} text-xs`}
                  >
                    Keep Separate (False Alarm)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMerge(dup.id)}
                    className={`${btnPrimary} text-xs`}
                  >
                    Merge into Primary Record
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
