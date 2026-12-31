'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'
import {
  getAdmissionProcessContent,
  fetchPortalStore,
  type AdmissionProcessContent,
  DEFAULT_ADMISSION_PROCESS,
} from '@/lib/site-settings-store'

export default function AdmissionProcessPage() {
  const [data, setData] = useState<AdmissionProcessContent>(DEFAULT_ADMISSION_PROCESS)

  const sync = () => setData(getAdmissionProcessContent())

  useEffect(() => {
    sync()
    fetchPortalStore('admission_process', DEFAULT_ADMISSION_PROCESS).then((remote) => setData(remote)).catch(() => {})
    window.addEventListener('gg-admission-process-updated', sync)
    return () => window.removeEventListener('gg-admission-process-updated', sync)
  }, [])

  const { eyebrow, title, subtitle, steps } = data

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SmartBackButton variant="light" fallbackHref="/admissions" />
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Link href="/admissions" className="hover:underline">
                Admissions
              </Link>
              <span>/</span>
              <span className="font-medium text-slate-800">Admission Process</span>
            </div>
          </div>

          <Link
            href="/top-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            Top Ranked Schools →
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            {eyebrow || 'Admissions Roadmap'}
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            {title || 'Step-by-Step School Admission Process'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            {subtitle || 'A comprehensive, transparent roadmap guiding parents from school discovery through final seat confirmation across India.'}
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((s, idx) => (
              <div
                key={s.step || idx}
                className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition hover:border-blue-300 hover:bg-white hover:shadow-md"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1d4ed8] to-[#0e1f4d] text-lg font-black text-white shadow-md shadow-blue-900/20">
                    {s.step || String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xl">{s.icon || '🎯'}</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0e1f4d]">{s.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-base font-bold">Need personalized assistance with admissions?</h4>
              <p className="mt-0.5 text-xs text-white/80">Speak directly with an admission advisor free of charge.</p>
            </div>
            <Link
              href="/counselling"
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
            >
              Book Free Call →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
