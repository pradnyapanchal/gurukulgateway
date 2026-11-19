'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, PageHeader } from '@/components/admin/ui'
import {
  getAdmissionProcessContent,
  saveAdmissionProcessContent,
  type AdmissionProcessContent,
  type AdmissionStepItem,
  DEFAULT_ADMISSION_PROCESS,
} from '@/lib/site-settings-store'

const ICON_PRESETS = ['🎯', '💬', '🏫', '📄', '📝', '🎓', '🔍', '📋', '🤝', '🎒', '🏛️', '⭐']

export default function SuperAdminAdmissionProcessPage() {
  const [content, setContent] = useState<AdmissionProcessContent>(DEFAULT_ADMISSION_PROCESS)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setContent(getAdmissionProcessContent())
  }, [])

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 3500)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveAdmissionProcessContent(content)
    notify('✓ Admission process steps saved live to homepage and /admissions/process!')
  }

  const handleUpdateStep = (index: number, field: keyof AdmissionStepItem, value: string) => {
    const nextSteps = [...content.steps]
    const current = nextSteps[index]
    if (!current) return
    nextSteps[index] = { ...current, [field]: value }
    setContent({ ...content, steps: nextSteps })
  }

  const handleAddStep = () => {
    const num = String(content.steps.length + 1).padStart(2, '0')
    const newStep: AdmissionStepItem = {
      step: num,
      title: 'New Admission Step',
      desc: 'Explain the requirements, documentation, or parent guidance for this milestone.',
      icon: '📋',
    }
    setContent({ ...content, steps: [...content.steps, newStep] })
    notify('Added new step. Remember to click Save Changes.')
  }

  const handleRemoveStep = (index: number) => {
    if (!confirm('Are you sure you want to remove this step?')) return
    const nextSteps = content.steps.filter((_, i) => i !== index)
    setContent({ ...content, steps: nextSteps })
    notify('Step removed.')
  }

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= content.steps.length) return
    const nextSteps = [...content.steps]
    const temp = nextSteps[index]
    const target = nextSteps[targetIndex]
    if (!temp || !target) return
    nextSteps[index] = target
    nextSteps[targetIndex] = temp
    setContent({ ...content, steps: nextSteps })
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Step-by-Step Admission Process Manager"
          subtitle="Customize the admission roadmap displayed on the homepage and the /admissions/process guide."
        />
        <div className="flex items-center gap-2">
          <Link
            href="/admissions/process"
            target="_blank"
            className="rounded-xl border border-(--ad-line) bg-(--ad-card) px-3.5 py-2 text-xs font-semibold text-(--ad-ink) hover:bg-slate-50 transition shadow-xs"
          >
            Preview Live Guide ↗
          </Link>
          <a
            href="/home#admission-process"
            target="_blank"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition shadow-xs"
          >
            Preview on Homepage ↗
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 shadow-2xs">
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Main Section Headings */}
        <Card title="Section Headings & Introduction">
          <div className="p-4 sm:p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-bold text-(--ad-ink) mb-1">Eyebrow Badge</label>
                <input
                  type="text"
                  value={content.eyebrow}
                  onChange={(e) => setContent({ ...content, eyebrow: e.target.value })}
                  placeholder="e.g. Admissions Roadmap"
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) p-2.5 outline-none focus:border-(--ad-primary) font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-(--ad-ink) mb-1">Main Heading</label>
                <input
                  type="text"
                  value={content.title}
                  onChange={(e) => setContent({ ...content, title: e.target.value })}
                  placeholder="e.g. Step-by-Step School Admission Process"
                  className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) p-2.5 outline-none focus:border-(--ad-primary) font-bold text-sm text-(--ad-ink)"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-(--ad-ink) mb-1">Subtitle / Overview Description</label>
              <textarea
                rows={2}
                value={content.subtitle}
                onChange={(e) => setContent({ ...content, subtitle: e.target.value })}
                placeholder="Brief summary explaining the admission journey for parents..."
                className="w-full rounded-xl border border-(--ad-line) bg-(--ad-bg) p-2.5 outline-none focus:border-(--ad-primary) leading-relaxed"
              />
            </div>
          </div>
        </Card>

        {/* Steps List */}
        <Card title={`Admission Steps (${content.steps.length} Steps)`}>
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-(--ad-line)">
              <p className="text-(--ad-muted) text-[11px]">
                Each step renders as a distinct card with its number badge, icon, heading, and parent instructions.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Reset to standard 6 default admission steps?')) {
                      setContent(DEFAULT_ADMISSION_PROCESS)
                      saveAdmissionProcessContent(DEFAULT_ADMISSION_PROCESS)
                      notify('Reset to default steps.')
                    }
                  }}
                  className="rounded-xl border border-(--ad-line) px-3 py-1.5 text-xs font-semibold text-(--ad-muted) hover:text-(--ad-ink) transition cursor-pointer"
                >
                  Reset Defaults
                </button>
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition cursor-pointer"
                >
                  + Add Step
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              {content.steps.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-(--ad-line) bg-slate-50/50 p-4 sm:p-5 space-y-3 shadow-2xs hover:border-blue-300 transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/60">
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-600 text-xs font-black text-white shadow-xs">
                        {s.step || idx + 1}
                      </span>
                      <span className="font-bold text-[#0e1f4d] text-sm">{s.title}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMoveStep(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveStep(idx, 1)}
                        disabled={idx === content.steps.length - 1}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(idx)}
                        className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer ml-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-12">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Step Label</label>
                      <input
                        type="text"
                        value={s.step}
                        onChange={(e) => handleUpdateStep(idx, 'step', e.target.value)}
                        placeholder="01"
                        className="w-full rounded-xl border border-slate-200 bg-white p-2 font-mono text-center font-bold text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Icon</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={s.icon || '🎯'}
                          onChange={(e) => handleUpdateStep(idx, 'icon', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2 text-center text-base"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Step Title</label>
                      <input
                        type="text"
                        value={s.title}
                        onChange={(e) => handleUpdateStep(idx, 'title', e.target.value)}
                        placeholder="e.g. Shortlisting & Curriculum Fit"
                        className="w-full rounded-xl border border-slate-200 bg-white p-2 font-bold text-[#0e1f4d]"
                      />
                    </div>
                  </div>

                  {/* Icon presets picker */}
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    <span className="text-[10px] font-semibold text-slate-400 mr-1">Choose Icon:</span>
                    {ICON_PRESETS.map((ico) => (
                      <button
                        key={ico}
                        type="button"
                        onClick={() => handleUpdateStep(idx, 'icon', ico)}
                        className={`h-7 w-7 rounded-lg text-xs flex items-center justify-center transition cursor-pointer ${
                          s.icon === ico ? 'bg-blue-600 text-white font-bold ring-2 ring-blue-300' : 'bg-white border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {ico}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Detailed Step Guidance</label>
                    <textarea
                      rows={2}
                      value={s.desc}
                      onChange={(e) => handleUpdateStep(idx, 'desc', e.target.value)}
                      placeholder="Explain this step in detail for parents..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-700 leading-relaxed outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-8 py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer"
          >
            💾 Save Admission Process Live
          </button>
        </div>
      </form>
    </div>
  )
}
