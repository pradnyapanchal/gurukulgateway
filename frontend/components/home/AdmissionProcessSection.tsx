'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import SectionHeading from './SectionHeading'
import {
  getAdmissionProcessContent,
  fetchPortalStore,
  type AdmissionProcessContent,
  DEFAULT_ADMISSION_PROCESS,
} from '@/lib/site-settings-store'

export default function AdmissionProcessSection() {
  const [data, setData] = useState<AdmissionProcessContent>(DEFAULT_ADMISSION_PROCESS)

  const sync = () => setData(getAdmissionProcessContent())

  useEffect(() => {
    sync()
    fetchPortalStore('admission_process', DEFAULT_ADMISSION_PROCESS).then((remote) => setData(remote)).catch(() => {})
    window.addEventListener('gg-admission-process-updated', sync)
    return () => window.removeEventListener('gg-admission-process-updated', sync)
  }, [])

  const { eyebrow, title, subtitle, steps } = data

  if (!steps || steps.length === 0) return null

  return (
    <section id="admission-process" className="bg-white py-16 md:py-24 border-t border-slate-100">
      <div className="container-x">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <SectionHeading eyebrow={eyebrow || 'Admissions Roadmap'} title={title || 'Step-by-Step School Admission Process'} />
            <p className="mt-3 text-lead text-slate-500 max-w-3xl leading-relaxed">
              {subtitle || 'A comprehensive, transparent roadmap guiding parents from school discovery through final seat confirmation across India.'}
            </p>
          </div>

          <Link
            href="/admissions/process"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8] hover:underline transition self-start sm:self-auto shrink-0"
          >
            <span>Complete Roadmap Guide</span>
            <span>→</span>
          </Link>
        </div>

        {/* Steps Grid */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((s, idx) => (
            <div
              key={s.step || idx}
              className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/40 p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/80 hover:bg-white hover:shadow-[0_12px_32px_rgba(14,31,77,.08)]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#1d4ed8] to-[#0e1f4d] text-base font-black text-white shadow-md shadow-blue-900/20">
                    {s.step || String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-base shadow-2xs">
                    {s.icon || '🎯'}
                  </span>
                </div>

                <h3 className="mt-5 text-base sm:text-lg font-bold tracking-tight text-[#0e1f4d] group-hover:text-blue-700 transition-colors">
                  {s.title}
                </h3>
                <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-600 font-medium">
                  {s.desc}
                </p>
              </div>

              <div className="mt-6 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-bold text-slate-400">
                <span>Stage {idx + 1} of {steps.length}</span>
                <span className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">Learn more →</span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Banner */}
        <div className="mt-12 rounded-2xl bg-gradient-to-r from-[#0e1f4d] via-[#122b68] to-[#1e3a8a] p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h4 className="text-base sm:text-lg font-bold">Have questions about age cut-offs, fee structures, or documents?</h4>
            <p className="mt-1 text-xs sm:text-sm text-slate-200">
              Speak directly with an admission advisor free of charge for personalized assistance.
            </p>
          </div>
          <Link
            href="/counselling"
            className="rounded-xl bg-amber-400 px-6 py-2.5 text-xs sm:text-sm font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0 shadow-xs"
          >
            Get Free Guidance →
          </Link>
        </div>
      </div>
    </section>
  )
}
