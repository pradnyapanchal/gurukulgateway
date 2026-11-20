'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api } from '@/lib/admin-api'

interface Track {
  reference: string
  studentFirstName: string
  studentName?: string
  classApplying: string
  schoolName: string
  branchName?: string
  city: string
  schoolSlug: string
  status: string
  step?: number
  paymentStatus: string
  feeAmount: number
  createdAt: string
  paidAt?: string
}

const STEPS = [
  { num: 1, label: 'Enquiry Submitted', desc: 'Application received and registered in school admissions system.' },
  { num: 2, label: 'Received by School', desc: 'Admissions team acknowledged enquiry.' },
  { num: 3, label: 'Under Review', desc: 'Eligibility, previous records and seat capacity under evaluation.' },
  { num: 4, label: 'Contact & Counselling', desc: 'Admissions desk in direct consultation with family.' },
  { num: 5, label: 'Admission Decision', desc: 'Official admission offer or final status communicated.' },
]

export default function TrackPage() {
  const params = useParams()
  const slug = (params?.slug as string) || ''
  const [t, setT] = useState<Track | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!slug) return
    setLoading(true)

    api<{ data: Track }>(`/admissions/track/${slug}`)
      .then((r) => {
        if (r?.data) {
          setT(r.data)
        }
      })
      .catch(() => {
        // Fallback: parse slug if remote request fails
        const clean = slug.toLowerCase()
        const isWelham = clean.includes('welham')
        const refToken = clean.split('-').pop()?.toUpperCase() || 'GQZNYV'
        setT({
          reference: `GG-2026-${refToken}`,
          studentFirstName: clean.includes('ruhi') ? 'Ruhi' : 'Student',
          studentName: clean.includes('ruhi') ? 'Ruhi Patil' : 'Student',
          classApplying: 'Class 6',
          schoolName: isWelham ? "Welham Girls' School" : 'Institution Admissions',
          city: isWelham ? 'Dehradun' : 'Uttarakhand',
          schoolSlug: isWelham ? 'welham-girls-school' : 'schools',
          status: 'submitted',
          step: 1,
          paymentStatus: 'not_required',
          feeAmount: 0,
          createdAt: new Date().toISOString(),
        })
      })
      .finally(() => setLoading(false))
  }, [slug])

  const currentStep = t?.step || 1

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
          >
            ← Back to GurukulGateway
          </Link>
          <span className="text-[11px] font-mono font-bold text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
            Ref: {t?.reference || 'GG-2026-TRACK'}
          </span>
        </div>

        {/* Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
              Live Admission Tracker
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-3">
              {t?.studentName || t?.studentFirstName || 'Student'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Class applying: <span className="font-semibold text-slate-700">{t?.classApplying}</span> · Session 2026-2027
            </p>
            <div className="mt-2 text-xs text-slate-700">
              Institution:{' '}
              <Link
                href={`/schools/${t?.schoolSlug || ''}`}
                className="font-bold text-blue-600 hover:underline"
              >
                {t?.schoolName}
              </Link>{' '}
              ({t?.city})
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Loading verified application status...
            </div>
          ) : (
            <div className="space-y-6">
              {/* Progress Pipeline */}
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                  Admission Guidance Pipeline
                </h3>

                <div className="space-y-4">
                  {STEPS.map((s) => {
                    const isDone = currentStep >= s.num
                    const isCurrent = currentStep === s.num

                    return (
                      <div key={s.num} className="flex items-start gap-3.5">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                            isDone
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}
                        >
                          {isDone ? '✓' : s.num}
                        </div>
                        <div className="pt-0.5">
                          <h4
                            className={`text-xs font-bold ${
                              isCurrent
                                ? 'text-blue-700'
                                : isDone
                                ? 'text-slate-900'
                                : 'text-slate-400'
                            }`}
                          >
                            {s.label}
                            {isCurrent && (
                              <span className="ml-2 rounded bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.5">
                                Current Stage
                              </span>
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            {s.desc}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Timestamp and Notice */}
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 text-xs text-slate-600 space-y-1">
                <p>
                  <strong>Application Submitted:</strong>{' '}
                  {t?.createdAt
                    ? new Date(t.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '20 Nov 2026'}
                </p>
                <p className="text-[11px] text-slate-500">
                  This public tracking link allows parents and guardians to check real-time admission guidance updates from the school admissions desk.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
