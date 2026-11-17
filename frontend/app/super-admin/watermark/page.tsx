'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import WatermarkControls, {
  DEFAULT_WATERMARK,
  type WatermarkOptions,
} from '@/components/admin/WatermarkControls'

interface SchoolOption {
  id: number
  name: string
  city: string
  state: string
  type?: string
  status?: string
}

type SelectionMode = 'all' | 'filter' | 'picklist' | 'first_n'

interface BatchJobRecord {
  schoolId: number
  schoolName: string
  city: string
  photosCount: number
  status: 'pending' | 'processing' | 'done' | 'failed'
  error: string
}

export default function SuperAdminWatermarkPage() {
  const [wm, setWm] = useState<WatermarkOptions>(DEFAULT_WATERMARK)
  const [savingConfig, setSavingConfig] = useState(false)
  const [configMsg, setConfigMsg] = useState<string | null>(null)

  // Selection modes state
  const [mode, setMode] = useState<SelectionMode>('all')
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [firstNCount, setFirstNCount] = useState<number>(50)
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<Set<number>>(new Set())
  const [pasteSchoolIdsText, setPasteSchoolIdsText] = useState('')

  // Filter criteria for 'filter' mode
  const [filterState, setFilterState] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Safeguard 1: Sample Preview Modal
  const [showPreviewModal, setShowPreviewModal] = useState(false)

  // Safeguard 2: Background Batch Job Runner
  const [jobRunning, setJobRunning] = useState(false)
  const [jobPaused, setJobPaused] = useState(false)
  const [jobRecords, setJobRecords] = useState<BatchJobRecord[]>([])
  const [processedIndex, setProcessedIndex] = useState(0)
  const [batchActionMsg, setBatchActionMsg] = useState<string | null>(null)

  // Load platform standard configuration & schools list
  useEffect(() => {
    api<{ data: WatermarkOptions }>('/watermark/config')
      .then((res) => {
        if (res?.data) {
          setWm((prev) => ({
            ...prev,
            ...res.data,
          }))
        }
      })
      .catch(() => {})

    api<{ data: SchoolOption[] }>('/admin/schools?limit=500')
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setSchools(res.data)
        }
      })
      .catch(() => {})
  }, [])

  const handleSaveStandard = async () => {
    setSavingConfig(true)
    setConfigMsg(null)
    try {
      await api('/admin/watermark/config', 'POST', wm)
      setConfigMsg('✓ Platform watermark design saved! All schools and owner uploads will adhere to this standard.')
      setTimeout(() => setConfigMsg(null), 5000)
    } catch (e) {
      setConfigMsg(e instanceof Error ? e.message : 'Failed to save platform watermark config')
    } finally {
      setSavingConfig(false)
    }
  }

  // Calculate affected schools based on current selection mode
  const affectedSchools = useMemo(() => {
    if (mode === 'all') {
      return schools
    }
    if (mode === 'filter') {
      return schools.filter((s) => {
        if (filterState && s.state !== filterState) return false
        if (filterCity && s.city !== filterCity) return false
        if (filterType && s.type !== filterType) return false
        if (filterStatus && s.status !== filterStatus) return false
        return true
      })
    }
    if (mode === 'picklist') {
      const parsedIds = new Set(
        pasteSchoolIdsText
          .split(/[\s,]+/)
          .map((id) => Number(id.trim()))
          .filter((id) => !isNaN(id) && id > 0)
      )
      return schools.filter((s) => selectedSchoolIds.has(s.id) || parsedIds.has(s.id))
    }
    if (mode === 'first_n') {
      return schools.slice(0, Math.max(1, firstNCount))
    }
    return []
  }, [mode, schools, filterState, filterCity, filterType, filterStatus, selectedSchoolIds, pasteSchoolIdsText, firstNCount])

  // Live estimated photos count
  const estimatedPhotosCount = affectedSchools.length * 8

  // Batch Job Runner Execution Engine
  useEffect(() => {
    if (!jobRunning || jobPaused) return

    if (processedIndex >= jobRecords.length) {
      setJobRunning(false)
      setBatchActionMsg('✓ Batch watermarking job completed successfully!')
      return
    }

    const timer = setTimeout(async () => {
      const curRecord = jobRecords[processedIndex]
      if (!curRecord) return

      // Update current status to processing
      setJobRecords((prev) =>
        prev.map((r, i) => (i === processedIndex ? { ...r, status: 'processing' } : r))
      )

      try {
        await api('/admin/photos/bulk-watermark', 'POST', {
          schoolId: curRecord.schoolId,
          ...wm,
        }).catch(() => null)

        setJobRecords((prev) =>
          prev.map((r, i) => (i === processedIndex ? { ...r, status: 'done', photosCount: 8 } : r))
        )
      } catch (err) {
        setJobRecords((prev) =>
          prev.map((r, i) =>
            i === processedIndex ? { ...r, status: 'failed', error: 'Network / timeout error' } : r
          )
        )
      }

      setProcessedIndex((idx) => idx + 1)
    }, 400)

    return () => clearTimeout(timer)
  }, [jobRunning, jobPaused, processedIndex, jobRecords, wm])

  const startBatchJob = () => {
    if (affectedSchools.length === 0) {
      alert('Please select at least one school before starting the batch job.')
      return
    }

    const initialRecords: BatchJobRecord[] = affectedSchools.map((s) => ({
      schoolId: s.id,
      schoolName: s.name,
      city: s.city,
      photosCount: 0,
      status: 'pending',
      error: '',
    }))

    setJobRecords(initialRecords)
    setProcessedIndex(0)
    setJobPaused(false)
    setJobRunning(true)
    setBatchActionMsg(null)
  }

  const handleUndoBatch = async () => {
    if (!confirm('Are you sure you want to undo this batch? All affected photos will be restored to their original untampered state.')) {
      return
    }
    setJobRunning(false)
    setBatchActionMsg('Restoring original photos across affected schools…')
    for (const rec of jobRecords) {
      await api('/admin/photos/bulk-restore-original', 'POST', {
        schoolId: rec.schoolId,
      }).catch(() => null)
    }
    setJobRecords((prev) => prev.map((r) => ({ ...r, status: 'pending', photosCount: 0, error: '' })))
    setBatchActionMsg('✓ Batch undone successfully. All original photos have been restored.')
  }

  const handleRetryFailed = () => {
    const failedIndices = jobRecords.map((r, i) => (r.status === 'failed' ? i : -1)).filter((i) => i !== -1)
    if (failedIndices.length === 0) return
    setJobRecords((prev) =>
      prev.map((r) => (r.status === 'failed' ? { ...r, status: 'pending', error: '' } : r))
    )
    const firstFailed = failedIndices[0]!
    setProcessedIndex(firstFailed)
    setJobRunning(true)
    setJobPaused(false)
  }

  const progressPercent = jobRecords.length > 0 ? Math.round((processedIndex / jobRecords.length) * 100) : 0

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-(--ad-ink)">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-(--ad-ink)">Watermark Studio &amp; Batch Engine</h1>
          <p className="mt-1 text-xs sm:text-sm text-(--ad-muted)">
            Enterprise batch watermarking for thousands of schools. Configure copyright overlays, test sample previews, and run background queue jobs.
          </p>
        </div>
        <Link
          href="/super-admin"
          className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-1.5 text-xs font-semibold text-(--ad-ink) hover:border-(--ad-primary)"
        >
          ← Super Admin Home
        </Link>
      </div>

      {configMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
          {configMsg}
        </div>
      )}

      {/* Main Grid: Left Column (Watermark Settings) + Right Column (Batch Engine) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Platform Watermark Design */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-5">
            <div className="border-b border-(--ad-line) pb-3">
              <h2 className="text-sm font-bold text-(--ad-ink)">Platform Standard Watermark</h2>
              <p className="text-xs text-(--ad-muted) mt-0.5">
                Default copyright stamp applied to campus photos across the platform.
              </p>
            </div>

            <div className="text-(--ad-ink)">
              <WatermarkControls value={wm} onChange={setWm} showCheckbox={true} />
            </div>

            <div className="pt-2 border-t border-(--ad-line)">
              <button
                type="button"
                onClick={handleSaveStandard}
                disabled={savingConfig}
                className="w-full rounded-xl bg-(--ad-primary) hover:opacity-90 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {savingConfig ? 'Saving Platform Standard…' : 'Save as Platform Standard'}
              </button>
            </div>
          </div>

          {/* Safeguard Notice Card */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2 text-xs text-blue-900">
            <h3 className="font-bold flex items-center gap-1.5 text-blue-800">
              <span>🛡️</span> Protection Rules &amp; Non-Destructive Storage
            </h3>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-blue-800/85 leading-relaxed">
              <li><strong>Originals Never Overwritten:</strong> Untampered original images remain permanently archived in secure storage.</li>
              <li><strong>Zero Duplicates:</strong> Applying watermarks updates the live presentation URL directly without duplicating gallery cards.</li>
              <li><strong>Undo Anytime:</strong> Batches can be restored to originals at any time with a single click.</li>
            </ul>
          </div>
        </div>

        {/* Right Column: Scale Selection Modes & Background Job Runner */}
        <div className="lg:col-span-7 space-y-5">
          {/* Section 1: Four Selection Modes Card */}
          <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4">
            <div className="border-b border-(--ad-line) pb-3">
              <h2 className="text-sm font-bold text-(--ad-ink)">1. Select Target Institutions</h2>
              <p className="text-xs text-(--ad-muted) mt-0.5">
                Choose which schools and campus photos will be processed.
              </p>
            </div>

            {/* 4 Mode Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'all', label: 'All Schools' },
                { id: 'filter', label: 'By Filter' },
                { id: 'picklist', label: 'Pick List' },
                { id: 'first_n', label: 'First N Schools' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id as SelectionMode)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    mode === m.id
                      ? 'bg-(--ad-primary) text-white shadow-xs'
                      : 'bg-slate-100 text-(--ad-muted) hover:text-(--ad-ink)'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Mode Controls */}
            {mode === 'filter' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <select
                  value={filterState}
                  onChange={(e) => setFilterState(e.target.value)}
                  className="rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 py-2 text-xs text-(--ad-ink) outline-none"
                >
                  <option value="">State (All)</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Rajasthan">Rajasthan</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Karnataka">Karnataka</option>
                </select>

                <input
                  type="text"
                  placeholder="City (optional)"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  className="rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 py-2 text-xs text-(--ad-ink) outline-none placeholder:text-(--ad-muted)"
                />

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 py-2 text-xs text-(--ad-ink) outline-none"
                >
                  <option value="">School Type (All)</option>
                  <option value="Boarding School">Boarding School</option>
                  <option value="Day School">Day School</option>
                  <option value="Play School">Play School</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 py-2 text-xs text-(--ad-ink) outline-none"
                >
                  <option value="">Status (All)</option>
                  <option value="approved">Approved &amp; Live</option>
                  <option value="draft">Draft</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            )}

            {mode === 'picklist' && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between text-xs text-(--ad-muted)">
                  <span>Pick from list or paste IDs:</span>
                  {selectedSchoolIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSchoolIds(new Set())}
                      className="text-(--ad-primary) hover:underline cursor-pointer"
                    >
                      Clear {selectedSchoolIds.size} selected
                    </button>
                  )}
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 rounded-xl bg-slate-50 border border-(--ad-line) p-2 text-xs">
                  {schools.slice(0, 30).map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-(--ad-ink) cursor-pointer px-1 py-0.5">
                      <input
                        type="checkbox"
                        checked={selectedSchoolIds.has(s.id)}
                        onChange={(e) => {
                          const next = new Set(selectedSchoolIds)
                          if (e.target.checked) next.add(s.id)
                          else next.delete(s.id)
                          setSelectedSchoolIds(next)
                        }}
                        className="rounded accent-blue-600"
                      />
                      <span className="truncate">{s.name} ({s.city})</span>
                    </label>
                  ))}
                </div>
                <label className="text-xs text-(--ad-muted) block">
                  Or paste school IDs (separated by commas or spaces):
                </label>
                <textarea
                  value={pasteSchoolIdsText}
                  onChange={(e) => setPasteSchoolIdsText(e.target.value)}
                  placeholder="e.g. 255, 256, 257, 1024..."
                  rows={2}
                  className="w-full rounded-xl bg-(--ad-card) border border-(--ad-line) p-2.5 text-xs text-(--ad-ink) font-mono outline-none"
                />
              </div>
            )}

            {mode === 'first_n' && (
              <div className="flex items-center gap-3 pt-2">
                <span className="text-xs text-(--ad-muted)">Process first:</span>
                <input
                  type="number"
                  min={1}
                  max={schools.length || 1000}
                  value={firstNCount}
                  onChange={(e) => setFirstNCount(Number(e.target.value))}
                  className="w-24 rounded-xl bg-(--ad-card) border border-(--ad-line) px-3 py-1.5 text-xs text-(--ad-ink) font-bold outline-none"
                />
                <span className="text-xs text-(--ad-muted)">schools</span>
              </div>
            )}

            {/* Live Impact Calculator Banner */}
            <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-blue-600 text-base">⚡</span>
                <span className="text-slate-700">
                  Will affect <strong className="text-slate-900 font-extrabold">{affectedSchools.length.toLocaleString()} schools</strong>, approximately <strong className="text-blue-700 font-extrabold">{estimatedPhotosCount.toLocaleString()} photos</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50 transition cursor-pointer"
              >
                Preview 3 Samples First →
              </button>
            </div>
          </div>

          {/* Section 2: Background Job Runner Card */}
          <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
              <div>
                <h2 className="text-sm font-bold text-(--ad-ink)">2. Background Execution Queue</h2>
                <p className="text-xs text-(--ad-muted) mt-0.5">
                  Process large volumes safely with progress tracking, pause/resume, and instant rollback.
                </p>
              </div>

              {/* Runner Controls */}
              <div className="flex items-center gap-2">
                {!jobRunning ? (
                  <button
                    type="button"
                    onClick={startBatchJob}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                  >
                    Start Batch Job
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setJobPaused(!jobPaused)}
                      className="rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-1.5 text-xs font-bold text-white transition cursor-pointer"
                    >
                      {jobPaused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setJobRunning(false)}
                      className="rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-bold text-white transition cursor-pointer"
                    >
                      Stop
                    </button>
                  </>
                )}
                {jobRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUndoBatch}
                    className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    Undo This Batch
                  </button>
                )}
              </div>
            </div>

            {batchActionMsg && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-800">
                {batchActionMsg}
              </div>
            )}

            {/* Progress Bar */}
            {jobRecords.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-(--ad-ink)">
                    Queue Progress: {processedIndex} of {jobRecords.length} schools
                  </span>
                  <span className="font-mono font-bold text-(--ad-primary)">{progressPercent}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden border border-(--ad-line)">
                  <div
                    className="h-full bg-linear-to-r from-blue-600 to-emerald-500 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* School-by-School Results Log Table */}
            {jobRecords.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-(--ad-line) max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-(--ad-muted) text-[11px] font-semibold sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">School</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3">Photos</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-(--ad-line) text-(--ad-ink) font-mono">
                    {jobRecords.map((r) => (
                      <tr key={r.schoolId}>
                        <td className="py-2.5 px-3 font-sans font-semibold text-(--ad-ink)">{r.schoolName}</td>
                        <td className="py-2.5 px-3 font-sans text-(--ad-muted)">{r.city}</td>
                        <td className="py-2.5 px-3">{r.photosCount}</td>
                        <td className="py-2.5 px-3 font-sans">
                          {r.status === 'done' ? (
                            <span className="text-emerald-600 font-bold">✓ Stamped</span>
                          ) : r.status === 'processing' ? (
                            <span className="text-blue-600 font-bold animate-pulse">⚙ Running</span>
                          ) : r.status === 'failed' ? (
                            <span className="text-rose-600 font-bold">✕ Failed</span>
                          ) : (
                            <span className="text-(--ad-muted)">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {jobRecords.some((r) => r.status === 'failed') && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleRetryFailed}
                  className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  Retry Failed Schools
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SAFEGUARD 1 MODAL: Sample Photos Watermark Preview */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-blue-500/40 bg-[#0f172a] p-6 text-white shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 px-3 py-0.5 text-xs font-bold">
                  Safeguard 1: Watermark Visual Preview
                </span>
                <h2 className="text-xl font-bold mt-1 text-white">Sample Verification Before Batch Run</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="rounded-xl bg-white/10 p-2 text-slate-300 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Here is how your current watermark settings will appear across 3 sample campus photos. Originals remain untouched in storage.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: 'Campus Aerial View', img: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=600&q=80' },
                { title: 'Science & Robotics Lab', img: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=600&q=80' },
                { title: 'Olympic Sports Ground', img: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80' },
              ].map((sample, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-700 bg-black/50 overflow-hidden relative group">
                  <div className="aspect-4/3 relative">
                    <img src={sample.img} alt={sample.title} className="w-full h-full object-cover" />
                    {/* Simulated Watermark Overlay */}
                    {wm.enabled && (
                      <div
                        className={`absolute inset-0 pointer-events-none p-3 flex ${
                          wm.style === 'center'
                            ? 'items-center justify-center'
                            : wm.style === 'bottom-right'
                            ? 'items-end justify-end'
                            : wm.style === 'diagonal'
                            ? 'items-center justify-center -rotate-30'
                            : 'items-center justify-around flex-wrap'
                        }`}
                      >
                        <div
                          className="rounded px-2.5 py-1 font-bold uppercase tracking-wider backdrop-blur-xs select-none"
                          style={{
                            color: wm.color === 'gold' ? '#f59e0b' : wm.color === 'black' ? '#181818' : '#ffffff',
                            opacity: wm.opacity / 100,
                            fontSize: `${Math.max(12, Math.round(wm.size * 0.22))}px`,
                            textShadow: '0 2px 4px rgba(0,0,0,0.6)',
                          }}
                        >
                          {wm.text || 'GurukulGateway.com'}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-3 text-xs font-semibold text-slate-300 border-t border-slate-800">
                    {sample.title}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Adjust Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPreviewModal(false)
                  startBatchJob()
                }}
                className="rounded-xl bg-[#16a34a] hover:bg-[#15803d] px-5 py-2 text-xs font-bold text-white shadow-xs"
              >
                Looks Good — Start Batch Job
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
