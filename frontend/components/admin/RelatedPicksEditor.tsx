'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

interface PickerSchool {
  id: number
  slug: string
  name: string
  city: string
  state: string
  type: string
  feeLabel: string
}

/**
 * Lightweight Super Admin panel to pin up to 6 "Parents also applied to"
 * and up to 6 "Similar schools" for any individual school profile.
 */
export default function RelatedPicksEditor({
  schoolId,
  schoolName,
}: Readonly<{ schoolId: number; schoolName: string }>) {
  const [alsoIds, setAlsoIds] = useState<number[]>([])
  const [similarIds, setSimilarIds] = useState<number[]>([])
  const [metaById, setMetaById] = useState<Record<number, PickerSchool>>({})
  const [targetSlot, setTargetSlot] = useState<'also' | 'similar'>('also')
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<PickerSchool[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  // Load saved custom picks for this school
  useEffect(() => {
    if (!schoolId) return
    api<{
      data?: {
        alsoAppliedIds?: number[]
        similarIds?: number[]
        alsoApplied?: PickerSchool[]
        similar?: PickerSchool[]
      }
    }>(`/admin/schools/${schoolId}/related-picks`)
      .then((res) => {
        if (!res?.data) return
        setAlsoIds(res.data.alsoAppliedIds ?? [])
        setSimilarIds(res.data.similarIds ?? [])
        const map: Record<number, PickerSchool> = {}
        for (const s of [...(res.data.alsoApplied ?? []), ...(res.data.similar ?? [])]) {
          map[s.id] = s
        }
        setMetaById((prev) => ({ ...prev, ...map }))
      })
      .catch(() => {})
  }, [schoolId])

  // Search schools to pick from
  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true)
      const q = search.trim()
      api<{ data?: PickerSchool[] }>(
        `/admin/landing-pages/schools-picker${q ? `?q=${encodeURIComponent(q)}` : ''}`,
      )
        .then((res) => {
          if (Array.isArray(res?.data)) {
            setResults(res.data.filter((s) => s.id !== schoolId))
            const map: Record<number, PickerSchool> = {}
            for (const s of res.data) map[s.id] = s
            setMetaById((prev) => ({ ...prev, ...map }))
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(t)
  }, [search, schoolId])

  const addToSlot = (s: PickerSchool) => {
    setMetaById((prev) => ({ ...prev, [s.id]: s }))
    if (targetSlot === 'also') {
      if (alsoIds.includes(s.id) || alsoIds.length >= 6) return
      setAlsoIds([...alsoIds, s.id])
    } else {
      if (similarIds.includes(s.id) || similarIds.length >= 6) return
      setSimilarIds([...similarIds, s.id])
    }
  }

  const savePicks = async () => {
    setSaving(true)
    setMsg('')
    try {
      await api(`/admin/schools/${schoolId}/related-picks`, 'POST', {
        alsoAppliedIds: alsoIds,
        similarIds,
      })
      setMsg('✓ Saved custom "Parents also applied to" & "Similar schools" live for this profile!')
      setTimeout(() => setMsg(''), 4500)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to save picks.')
    } finally {
      setSaving(false)
    }
  }

  const renderSlotList = (
    title: string,
    slotKey: 'also' | 'similar',
    ids: number[],
    setIds: (next: number[]) => void,
  ) => (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        targetSlot === slotKey
          ? 'border-[#3441d6] bg-indigo-50/40'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-extrabold text-[#0e1f4d]">
            {title} ({ids.length}/6)
          </h4>
          <p className="text-[11px] text-slate-500">
            Leave empty to auto-match, or pick up to 6 exact schools.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTargetSlot(slotKey)}
          className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
            targetSlot === slotKey
              ? 'bg-[#3441d6] text-white'
              : 'border border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          {targetSlot === slotKey ? 'Adding here ✓' : 'Select slot'}
        </button>
      </div>

      {ids.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 text-center">
          Auto mode active — search below to pin up to 6 specific schools.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {ids.map((id, idx) => {
            const m = metaById[id]
            return (
              <li
                key={id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <span className="truncate font-semibold text-[#0e1f4d]">
                  <span className="mr-2 font-bold text-[#3441d6]">#{idx + 1}</span>
                  {m ? `${m.name} (${m.city})` : `School #${id}`}
                </span>
                <button
                  type="button"
                  onClick={() => setIds(ids.filter((x) => x !== id))}
                  className="font-bold text-rose-600 hover:underline cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#0e1f4d]">
            Custom Related Schools for {schoolName}
          </h3>
          <p className="text-xs text-slate-500">
            Choose up to 6 schools for &ldquo;Parents also applied to&rdquo; and 6 schools for &ldquo;Similar schools&rdquo; on this profile page.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={savePicks}
          className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving…' : '✓ Save Related Schools'}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {renderSlotList('Parents also applied to', 'also', alsoIds, setAlsoIds)}
        {renderSlotList('Similar schools', 'similar', similarIds, setSimilarIds)}
      </div>

      {/* Live School Search Box */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0e1f4d]">
            Search schools to add to:{' '}
            <span className="text-[#3441d6]">
              {targetSlot === 'also' ? 'Parents also applied to' : 'Similar schools'}
            </span>
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search school name, city or state…"
            className="w-full sm:w-72 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>

        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-xs">
          {loading ? (
            <div className="p-4 text-center text-slate-500">Searching…</div>
          ) : results.length === 0 ? (
            <div className="p-4 text-center text-slate-500">No schools matched.</div>
          ) : (
            results.map((s) => {
              const activeList = targetSlot === 'also' ? alsoIds : similarIds
              const added = activeList.includes(s.id)
              const full = activeList.length >= 6 && !added
              return (
                <div key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <div className="font-bold text-[#0e1f4d] truncate">{s.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {s.city}, {s.state} · {s.type} · {s.feeLabel || 'Fee on request'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={added || full}
                    onClick={() => addToSlot(s)}
                    className={`shrink-0 rounded-lg px-3 py-1 font-bold cursor-pointer ${
                      added
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : full
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-[#3441d6] text-white'
                    }`}
                  >
                    {added ? 'Added ✓' : full ? 'Max 6' : '+ Add'}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
