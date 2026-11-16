'use client'

import { useState, useEffect, useCallback } from 'react'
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
}

interface PhotoItem {
  id: number
  url: string
  originalUrl?: string | null
  caption?: string
  role: string
  isWatermarked: boolean
}

export default function SuperAdminWatermarkPage() {
  const [wm, setWm] = useState<WatermarkOptions>(DEFAULT_WATERMARK)
  const [savingConfig, setSavingConfig] = useState(false)
  const [configMsg, setConfigMsg] = useState<string | null>(null)

  // School Photo Watermarking section
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [selectedSchoolId, setSelectedSchoolId] = useState<number | null>(null)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<number>>(new Set())
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [actionMsg, setActionMsg] = useState<string | null>(null)

  // Load platform standard configuration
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

    // Load schools list for photo tool
    api<{ data: SchoolOption[] }>('/admin/schools?limit=200')
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setSchools(res.data)
          const first = res.data[0]
          if (first) {
            setSelectedSchoolId(first.id)
          }
        }
      })
      .catch(() => {})
  }, [])

  // Load photos when selected school changes
  const loadSchoolPhotos = useCallback((schoolId: number) => {
    setLoadingPhotos(true)
    setSelectedPhotoIds(new Set())
    setActionMsg(null)
    api<{ data: PhotoItem[] }>(`/admin/schools/${schoolId}/photos`)
      .then((res) => {
        if (Array.isArray(res?.data)) {
          setPhotos(res.data)
        } else {
          setPhotos([])
        }
      })
      .catch(() => setPhotos([]))
      .finally(() => setLoadingPhotos(false))
  }, [])

  useEffect(() => {
    if (selectedSchoolId) {
      loadSchoolPhotos(selectedSchoolId)
    }
  }, [selectedSchoolId, loadSchoolPhotos])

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

  const toggleSelectPhoto = (id: number) => {
    setSelectedPhotoIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAllPhotos = () => {
    if (selectedPhotoIds.size === photos.length) {
      setSelectedPhotoIds(new Set())
    } else {
      setSelectedPhotoIds(new Set(photos.map((p) => p.id)))
    }
  }

  const handleApplyWatermark = async () => {
    if (selectedPhotoIds.size === 0 && !selectedSchoolId) {
      setActionMsg('Please select at least one photo or school.')
      return
    }
    setProcessing(true)
    setActionMsg(null)
    try {
      const ids = Array.from(selectedPhotoIds)
      const res = await api<{ count: number }>('/admin/photos/bulk-watermark', 'POST', {
        photoIds: ids.length > 0 ? ids : undefined,
        schoolIds: ids.length === 0 && selectedSchoolId ? [selectedSchoolId] : undefined,
        style: wm.style,
        text: wm.text,
        opacity: wm.opacity,
        size: wm.size,
        color: wm.color,
      })
      setActionMsg(`✓ Successfully watermarked ${res.count} photo(s). Clean replacement applied without duplicates!`)
      if (selectedSchoolId) loadSchoolPhotos(selectedSchoolId)
    } catch (e) {
      setActionMsg(e instanceof Error ? e.message : 'Failed to apply watermark')
    } finally {
      setProcessing(false)
    }
  }

  const handleRestoreOriginals = async () => {
    if (selectedPhotoIds.size === 0 && !selectedSchoolId) {
      setActionMsg('Please select photos to restore.')
      return
    }
    if (!confirm('Restore original untouched photos without watermark? Stamped copies will be removed.')) return
    setProcessing(true)
    setActionMsg(null)
    try {
      const ids = Array.from(selectedPhotoIds)
      const res = await api<{ count: number }>('/admin/photos/bulk-restore', 'POST', {
        photoIds: ids.length > 0 ? ids : undefined,
        schoolIds: ids.length === 0 && selectedSchoolId ? [selectedSchoolId] : undefined,
      })
      setActionMsg(`✓ Successfully restored ${res.count} original photo(s).`)
      if (selectedSchoolId) loadSchoolPhotos(selectedSchoolId)
    } catch (e) {
      setActionMsg(e instanceof Error ? e.message : 'Failed to restore original photos')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0e1f4d]">Watermark Studio &amp; Media Branding</h1>
          <p className="text-xs text-slate-500 mt-1">
            Standardize your brand watermark across all school campus galleries, covers, and owner-uploaded media.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/super-admin/schools"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            ← Back to Schools Directory
          </Link>
        </div>
      </div>

      {configMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 shadow-2xs">
          {configMsg}
        </div>
      )}

      {/* Grid: Left Column = Platform Design Controls, Right Column = School Photo Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 5 Cols: Platform Watermark Design Settings */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-[#0e1f4d]">Platform Standard Watermark</h2>
              <p className="text-[11px] text-slate-500">
                These settings define the default copyright overlay applied when schools and owners upload campus photos.
              </p>
            </div>

            <WatermarkControls
              value={wm}
              onChange={setWm}
              showCheckbox={true}
            />

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={handleSaveStandard}
                disabled={savingConfig}
                className="w-full rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#1d4ed8] disabled:opacity-50 cursor-pointer"
              >
                {savingConfig ? 'Saving Platform Standard…' : 'Save as Platform Standard'}
              </button>
            </div>
          </div>

          {/* Guidelines Card */}
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 space-y-2 text-xs text-blue-950">
            <h3 className="font-bold flex items-center gap-1.5 text-blue-900">
              <span>🛡️</span> Protection Rules &amp; Quality Guarantee
            </h3>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-blue-900/80 leading-relaxed">
              <li><strong>Originals Never Lost:</strong> Pristine original images are permanently saved in the database before stamping.</li>
              <li><strong>No Quality Degradation:</strong> Re-applying watermarks always re-renders from the high-res original, preventing stacked or blurry marks.</li>
              <li><strong>Zero Duplicates:</strong> Applying a watermark replaces the live public image URL cleanly so duplicate gallery entries never occur.</li>
            </ul>
          </div>
        </div>

        {/* Right 7 Cols: Bulk Watermark Tool for School Photos */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#0e1f4d]">Apply Watermark by School</h2>
                <p className="text-[11px] text-slate-500">Select an institution to inspect photos, apply current watermark, or restore originals.</p>
              </div>

              {/* School Picker */}
              <div className="w-full sm:w-auto">
                <select
                  value={selectedSchoolId ?? ''}
                  onChange={(e) => setSelectedSchoolId(Number(e.target.value))}
                  className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={photos.length > 0 && selectedPhotoIds.size === photos.length}
                  onChange={toggleSelectAllPhotos}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Select All ({selectedPhotoIds.size}/{photos.length})</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyWatermark}
                  disabled={processing || photos.length === 0}
                  className="rounded-xl bg-[#0e1f4d] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#1d4ed8] disabled:opacity-50 cursor-pointer"
                >
                  {processing ? 'Processing…' : 'Stamp Selected'}
                </button>
                <button
                  type="button"
                  onClick={handleRestoreOriginals}
                  disabled={processing || photos.length === 0}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Restore Originals
                </button>
              </div>
            </div>

            {actionMsg && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-900">
                {actionMsg}
              </div>
            )}

            {/* Photos Grid */}
            {loadingPhotos ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading school photos…</div>
            ) : photos.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No photos found for this school. Upload photos via the Schools directory or Owner portal.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto p-1">
                {photos.map((p) => {
                  const isSelected = selectedPhotoIds.has(p.id)
                  return (
                    <div
                      key={p.id}
                      onClick={() => toggleSelectPhoto(p.id)}
                      className={`group relative rounded-xl overflow-hidden border-2 cursor-pointer transition ${
                        isSelected
                          ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-4/3 w-full bg-slate-100 overflow-hidden">
                        <img
                          src={p.url}
                          alt={p.caption || 'School photo'}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                      </div>

                      {/* Overlay Badges */}
                      <div className="absolute top-2 left-2 flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="rounded border-white/80 bg-white/90 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="rounded-md bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider backdrop-blur-xs">
                          {p.role}
                        </span>
                      </div>

                      <div className="absolute bottom-2 right-2">
                        {p.isWatermarked ? (
                          <span className="rounded-md bg-emerald-600/90 text-white px-1.5 py-0.5 text-[9px] font-bold shadow-2xs">
                            ✓ Watermarked
                          </span>
                        ) : (
                          <span className="rounded-md bg-slate-800/80 text-white/90 px-1.5 py-0.5 text-[9px] font-medium shadow-2xs">
                            Original
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
