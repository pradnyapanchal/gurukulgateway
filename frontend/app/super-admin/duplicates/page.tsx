'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'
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

export default function SuperAdminDuplicatesPage() {
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api<{ data?: { duplicates?: DuplicateCandidate[] } }>('/super-admin/duplicates')
      setDuplicates(res?.data?.duplicates || [])
    } catch {
      setDuplicates([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleMerge(dup: DuplicateCandidate) {
    if (!confirm('Merge duplicate record into the primary school? Photos, leads, enquiries and reviews will be consolidated.')) return
    setBusyId(dup.id)
    setMsg(null)
    try {
      await api('/super-admin/duplicates', 'POST', {
        action: 'merge',
        primaryId: dup.primaryId,
        secondaryId: dup.secondaryId,
      })
      setDuplicates((prev) => prev.filter((d) => d.id !== dup.id))
      setMsg(`Merged #${dup.secondaryId} into #${dup.primaryId} in PostgreSQL and logged in audit history.`)
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : 'Could not merge duplicate school.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDismiss(dup: DuplicateCandidate) {
    setBusyId(dup.id)
    setMsg(null)
    try {
      await api('/super-admin/duplicates', 'POST', {
        action: 'dismiss',
        primaryId: dup.primaryId,
        secondaryId: dup.secondaryId,
      })
      setDuplicates((prev) => prev.filter((d) => d.id !== dup.id))
      setMsg('Candidate dismissed in database. Distinct schools preserved.')
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : 'Could not dismiss candidate.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Duplicate School Detection & Merge"
        subtitle="Live database scan flagging potential duplicate school listings by normalized name and city."
      />

      {msg && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900">
          {msg}
        </div>
      )}

      {loading ? (
        <Card title="Scanning School Directory">
          <div className="py-10 text-center text-xs text-slate-500">Scanning database records for duplicate candidates…</div>
        </Card>
      ) : duplicates.length === 0 ? (
        <Card title="Duplicate Queue">
          <div className="py-12 text-center text-xs text-slate-500">
            ✓ No unresolved duplicate schools detected in the database.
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
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Secondary Record (To be archived)</span>
                    <h4 className="font-bold text-navy text-sm">{dup.secondaryName}</h4>
                    <p className="text-slate-500">Database ID: #{dup.secondaryId}</p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={busyId === dup.id}
                    onClick={() => handleDismiss(dup)}
                    className={`${btn} text-xs disabled:opacity-50`}
                  >
                    Keep Separate (False Alarm)
                  </button>
                  <button
                    type="button"
                    disabled={busyId === dup.id}
                    onClick={() => handleMerge(dup)}
                    className={`${btnPrimary} text-xs disabled:opacity-50`}
                  >
                    {busyId === dup.id ? 'Processing…' : 'Merge into Primary Record'}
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
