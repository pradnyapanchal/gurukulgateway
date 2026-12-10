'use client'

import { useState, useRef, useEffect } from 'react'

const SHADE_GROUPS: { name: string; shades: string[] }[] = [
  { name: 'Slate / Neutral', shades: ['#ffffff', '#f1f5f9', '#94a3b8', '#475569', '#1e293b', '#0f172a'] },
  { name: 'Navy / Royal', shades: ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a', '#0d2152'] },
  { name: 'Sky / Cyan', shades: ['#e0f2fe', '#7dd3fc', '#38bdf8', '#0284c7', '#0369a1', '#0c4a6e'] },
  { name: 'Teal / Mint', shades: ['#ccfbf1', '#5eead4', '#2dd4bf', '#0d9488', '#0f766e', '#134e4a'] },
  { name: 'Emerald / Green', shades: ['#d1fae5', '#6ee7b7', '#34d399', '#059669', '#047857', '#064e3b'] },
  { name: 'Gold / Amber', shades: ['#fef3c7', '#fde68a', '#f5c542', '#d97706', '#b45309', '#78350f'] },
  { name: 'Orange / Coral', shades: ['#ffedd5', '#fdba74', '#fb923c', '#ea580c', '#c2410c', '#7c2d12'] },
  { name: 'Crimson / Red', shades: ['#ffe4e6', '#fda4af', '#f43f5e', '#dc2626', '#b91c1c', '#7f1d1d'] },
  { name: 'Rose / Pink', shades: ['#fce7f3', '#f9a8d4', '#f472b6', '#db2777', '#be185d', '#831843'] },
  { name: 'Purple / Violet', shades: ['#ede9fe', '#c4b5fd', '#a78bfa', '#7c3aed', '#6d28d9', '#4c1d95'] },
  { name: 'Indigo', shades: ['#e0e7ff', '#a5b4fc', '#818cf8', '#4f46e5', '#4338ca', '#312e81'] },
]

export function ColorPaletteButton({
  value,
  onChange,
  defaultColor = '#0f172a',
  label = 'Pick Color & Shades',
}: {
  value: string
  onChange: (hex: string) => void
  defaultColor?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const popRef = useRef<HTMLDivElement>(null)
  const active = value || defaultColor

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <div className="relative inline-block" ref={popRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer shadow-2xs"
      >
        <span
          className="w-4 h-4 rounded border border-slate-300 shrink-0"
          style={{ backgroundColor: active }}
        />
        <span>{label}</span>
        <span className="font-mono text-[11px] text-slate-500">{active}</span>
        <span className="text-[10px] text-slate-400">▾</span>
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              All Colors &amp; Shades
            </span>
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Reset Default
            </button>
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {SHADE_GROUPS.map((grp) => (
              <div key={grp.name} className="flex items-center gap-1.5">
                <span className="w-24 shrink-0 text-[10px] font-medium text-slate-500 truncate">{grp.name}</span>
                <div className="flex flex-1 gap-1">
                  {grp.shades.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      title={`${grp.name} (${hex})`}
                      onClick={() => {
                        onChange(hex)
                        setOpen(false)
                      }}
                      style={{ backgroundColor: hex }}
                      className={`h-5 flex-1 rounded border cursor-pointer transition-transform hover:scale-110 ${
                        active.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-blue-600 ring-offset-1 border-white'
                          : 'border-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-600 shrink-0">Custom:</label>
            <input
              type="color"
              value={active}
              onChange={(e) => onChange(e.target.value)}
              className="h-7 w-9 rounded border border-slate-300 cursor-pointer shrink-0"
            />
            <input
              type="text"
              value={active}
              onChange={(e) => onChange(e.target.value)}
              placeholder="#0f172a"
              className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 font-mono text-xs"
            />
          </div>
        </div>
      )}
    </div>
  )
}
