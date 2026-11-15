'use client'

import Link from 'next/link'
import { useState } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import OwnerSignupForm from '@/components/owner/OwnerSignupForm'

export default function SchoolRegister() {
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <AuthShell
        lead="Registration submitted."
        accent="Under admin review."
        badgeText="School Partner Portal"
        points={[
          'Our verification team reviews your school credentials',
          'Approval confirmation sent to your official email',
          'Instant access to leads, admissions and parent enquiries',
        ]}
      >
        <div className="text-center py-2">
          <div className="mx-auto mb-3.5 grid size-14 place-items-center rounded-2xl bg-amber-50 text-2xl shadow-inner ring-6 ring-amber-50/70" aria-hidden="true">
            ⏳
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0e1f4d]">
            Your request is pending
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
            Thank you! Our verification team will review your school credentials. You will be notified via email as soon as it is approved.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link href="/home" className="rounded-xl bg-[#2563eb] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-[#1d4ed8]">
              Back to home
            </Link>
            <Link href="/owner/login" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#0e1f4d] shadow-2xs transition hover:border-[#2563eb] hover:bg-[#f5f8ff]">
              Owner sign in
            </Link>
          </div>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      wide
      lead="Grow your school."
      accent="Admissions simplified."
      badgeText="School Partner Portal"
      description="Join India's premier school discovery portal. Showcase your institution to thousands of verified parents searching for top schools."
      points={[
        'Verified admission leads delivered directly to your panel',
        'Showcase fee structure, facilities, achievements & faculty',
        'Direct parent communication with real-time enquiry alerts',
        'Priority search ranking and verified school trust badge',
      ]}
    >
      <div className="mb-2 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50/90 px-2.5 py-0.5 border border-blue-200/70 mb-1 text-[0.62rem] sm:text-[0.65rem] font-semibold tracking-wider text-blue-700 uppercase shadow-2xs">
          <span className="size-1.5 rounded-full bg-blue-600 animate-pulse" />
          <span>Institution Partner Portal</span>
        </div>
        <h2 className="font-serif text-[1.25rem] sm:text-[1.35rem] font-bold tracking-tight text-[#0e1f4d]">
          Register your school
        </h2>
        <p className="text-[0.68rem] sm:text-[0.72rem] text-slate-500 font-medium">
          Official institution verification & admissions onboarding
        </p>
        <div className="mx-auto mt-1.5 h-px w-20 bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
      </div>

      <OwnerSignupForm
        onDone={() => {
          setDone(true)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
    </AuthShell>
  )
}
