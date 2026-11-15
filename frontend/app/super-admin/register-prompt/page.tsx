'use client'

import { useState, useEffect } from 'react'
import { Card, PageHeader } from '@/components/admin/ui'
import {
  getRegisterPromptConfig,
  saveRegisterPromptConfig,
  type RegisterPromptConfig,
} from '@/lib/site-settings-store'

export default function SuperAdminRegisterPrompt() {
  const [config, setConfig] = useState<RegisterPromptConfig>(getRegisterPromptConfig())
  const [msg, setMsg] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    setConfig(getRegisterPromptConfig())
  }, [])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 3500)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveRegisterPromptConfig(config)
    notify('Visitor counselling prompt settings saved successfully!')
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Visitor Counselling Prompt Settings (Part 6)"
          subtitle="Configure the non-intrusive, dismissible prompt that invites visitors to register for free counselling."
        />
        <button
          type="button"
          onClick={() => setPreviewOpen(!previewOpen)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          {previewOpen ? 'Hide Preview' : '👁️ Preview Prompt'}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          ✓ {msg}
        </div>
      )}

      {/* Live Preview Box */}
      {previewOpen && (
        <div className="rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 p-6 flex justify-center">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 shadow-xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[10px] font-bold">
                🎯 Free Academic Guidance
              </span>
              <span className="text-slate-400 hover:text-slate-600 cursor-pointer">✕</span>
            </div>
            <h4 className="font-bold text-slate-900 text-sm leading-snug">{config.heading}</h4>
            <p className="text-slate-600 leading-relaxed text-[11px]">{config.subheading}</p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                className="flex-1 rounded-xl bg-blue-600 py-2 font-bold text-white text-center"
              >
                {config.primaryBtnText}
              </button>
              <button
                type="button"
                className="rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-600"
              >
                {config.secondaryBtnText}
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 text-xs">
        <Card title="Prompt Behavior & Content">
          <div className="space-y-4 mt-2">
            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="rounded"
              />
              <div>
                <span className="font-bold text-slate-900 block">Enable Visitor Prompt on Public Pages</span>
                <span className="text-[11px] text-slate-500">
                  Shows non-intrusively in the bottom corner of desktop and bottom sheet of mobile devices.
                </span>
              </div>
            </label>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Heading *</label>
              <input
                type="text"
                required
                value={config.heading}
                onChange={(e) => setConfig({ ...config, heading: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Subheading / Description *</label>
              <textarea
                rows={2}
                required
                value={config.subheading}
                onChange={(e) => setConfig({ ...config, subheading: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none leading-relaxed text-slate-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Display Delay (Seconds)</label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={config.delaySeconds}
                  onChange={(e) => setConfig({ ...config, delaySeconds: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Primary Button Label</label>
                <input
                  type="text"
                  value={config.primaryBtnText}
                  onChange={(e) => setConfig({ ...config, primaryBtnText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Secondary Button Label</label>
                <input
                  type="text"
                  value={config.secondaryBtnText}
                  onChange={(e) => setConfig({ ...config, secondaryBtnText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs"
              >
                Save Prompt Settings
              </button>
            </div>
          </div>
        </Card>
      </form>
    </div>
  )
}
