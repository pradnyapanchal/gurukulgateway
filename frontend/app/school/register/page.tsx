'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import OwnerSignupForm from '@/components/owner/OwnerSignupForm'
import { Building } from '@/components/auth/AuthShell'

const STEPS: readonly (readonly [string, string])[] = [
  ['Register school', 'Fill in your details and school information.'],
  ['Verify email', 'Enter the 6-digit code sent to your inbox.'],
  ['Admin review', 'Our verification team reviews and approves your listing.'],
  ['Open panel', 'Sign in to manage admissions, enquiries and leads.'],
]

function Sparkle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={`pointer-events-none absolute text-white/90 drop-shadow-[0_0_10px_rgba(255,255,255,0.95)] ${className ?? ''}`} style={style} fill="currentColor" aria-hidden>
      <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
    </svg>
  )
}

function SilkBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <svg className="absolute inset-0 h-full w-full object-cover opacity-60" viewBox="0 0 1920 1080" fill="none" preserveAspectRatio="none">
        <defs>
          <linearGradient id="schoolSilk1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
            <stop offset="35%" stopColor="#e8effc" stopOpacity="0.5" />
            <stop offset="70%" stopColor="#d5e3fc" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f3f6ff" stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <path d="M-100 0 C400 300 300 700 -50 1080 L1920 1080 L1920 0 Z" fill="url(#schoolSilk1)" />
      </svg>
      <div className="absolute -right-20 -top-20 h-[38rem] w-[38rem] rounded-full bg-[#bfdbfe]/50 blur-3xl" />
      <div className="absolute -bottom-16 left-0 h-80 w-80 rounded-full bg-[#fef3c7]/75 blur-3xl" />
      <Sparkle className="h-6 w-6 top-[8%] left-[28%]" />
      <Sparkle className="h-5 w-5 top-[38%] right-[8%]" />
      <Sparkle className="h-4 w-4 top-[84%] right-[22%]" />
    </div>
  )
}

export default function SchoolRegister() {
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <div className="relative min-h-screen overflow-x-hidden bg-[linear-gradient(135deg,#fcfdff_0%,#f0f5ff_50%,#e1ecfb_100%)] font-sans">
        <SilkBackground />
        <header className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between px-4 sm:px-6 pt-6 sm:pt-8">
          <Link href="/home" aria-label="Gurukul Gateway home">
            <Image src="/gurukullogo.png" alt="Gurukul Gateway" width={145} height={44} priority style={{ width: 'auto', height: 'auto' }} className="h-auto w-[130px]" />
          </Link>
          <Link href="/home" className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0e1f4d] shadow-sm backdrop-blur-md transition hover:bg-white">
            <span aria-hidden>←</span> Back to home
          </Link>
        </header>

        <main className="relative z-10 mx-auto grid min-h-[calc(100vh-6.5rem)] max-w-lg place-items-center px-4 py-12">
          <div className="w-full rounded-[28px] border border-white/90 bg-white/95 p-7 sm:p-10 text-center shadow-[0_24px_60px_-18px_rgba(14,31,77,0.22)] backdrop-blur-md">
            <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-amber-50 text-3xl shadow-inner ring-8 ring-amber-50/70" aria-hidden="true">
              ⏳
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0e1f4d]">Your request is pending</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Thank you! Our verification team will review your school credentials. You will be notified via email as soon as it is approved.
            </p>
            <ol className="mx-auto mt-6 max-w-sm space-y-3 text-left text-sm">
              {['Request received', 'Admin review (in progress)', 'Approval email, then sign in'].map((t, i) => (
                <li key={t} className="flex items-center gap-3">
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i === 0 ? 'bg-emerald-600 text-white' : i === 1 ? 'bg-amber-400 text-[#0e1f4d]' : 'bg-slate-200 text-slate-500'}`}>
                    {i === 0 ? '✓' : i + 1}
                  </span>
                  <span className={i === 2 ? 'text-slate-500' : 'font-medium text-slate-800'}>{t}</span>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-xs text-slate-500">
              Until it is approved you will not be able to sign in. A confirmation was sent to your email.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/home" className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-[#1d4ed8]">
                Back to home
              </Link>
              <Link href="/owner/login" className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0e1f4d] shadow-2xs transition hover:border-[#2563eb] hover:bg-[#f5f8ff]">
                Owner sign in
              </Link>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[linear-gradient(135deg,#fcfdff_0%,#f0f5ff_50%,#e1ecfb_100%)] font-sans selection:bg-blue-600 selection:text-white">
      <SilkBackground />
      <Building />

      {/* Top Header */}
      <header className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between px-4 sm:px-6 pt-6 sm:pt-8 md:px-8">
        <Link href="/home" aria-label="Gurukul Gateway home" className="group flex items-center transition">
          <Image
            src="/gurukullogo.png"
            alt="Gurukul Gateway"
            width={150}
            height={46}
            priority
            style={{ width: 'auto', height: 'auto' }}
            className="h-auto w-[125px] sm:w-[145px] object-contain transition group-hover:opacity-90"
          />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/owner/login"
            className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0e1f4d] shadow-2xs backdrop-blur-md transition hover:bg-white hover:border-blue-400"
          >
            Owner sign in
          </Link>
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-[#0e1f4d] shadow-sm backdrop-blur-md transition hover:bg-white hover:shadow-md"
          >
            <span aria-hidden className="text-sm">←</span>
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      {/* Main Grid */}
      <main className="relative z-10 mx-auto grid max-w-[1240px] gap-8 px-4 sm:px-6 py-8 sm:py-10 md:px-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-10 pb-20">
        {/* Left Informational Aside */}
        <aside className="self-start rounded-[28px] border border-white/90 bg-linear-to-br from-[#0e1f4d] via-[#16296b] to-[#1e3a8a] p-6 text-white shadow-[0_24px_60px_-15px_rgba(14,31,77,0.35)] backdrop-blur-md sm:p-8 lg:sticky lg:top-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#f3d48a]/30 bg-[#fdf1d2]/15 px-3 py-1 text-xs font-semibold text-[#fde68a]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
            Admissions 2027–28
          </div>
          <h1 className="mt-4 font-serif text-2xl sm:text-3xl font-bold leading-tight text-white">
            List your school on GurukulGateway
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-blue-100/80 leading-relaxed">
            Reach thousands of verified parents searching for quality schools. Partner. Promote. Prosper.
          </p>

          <ol className="mt-6 space-y-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold ring-1 ring-white/30 text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{t}</p>
                  <p className="text-xs leading-relaxed text-blue-200/80">{d}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 border-t border-white/15 pt-5 text-xs text-blue-100/80">
            Already registered?{' '}
            <Link href="/owner/login" className="font-semibold text-[#fde68a] hover:underline">
              Sign in to your owner panel →
            </Link>
          </div>
        </aside>

        {/* Right Form Card */}
        <section className="rounded-[28px] border border-white/90 bg-white/95 p-5 sm:p-7 lg:p-9 shadow-[0_24px_60px_-18px_rgba(14,31,77,0.20)] backdrop-blur-md">
          <div className="mb-6 sm:mb-7 text-center">
            <h2 className="font-serif text-2xl sm:text-[1.85rem] font-bold text-[#0e1f4d]">
              Register your school
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Create your authorized institution admin account. Already registered?{' '}
              <Link href="/owner/login" className="font-semibold text-[#2563eb] hover:underline">
                Sign in to owner panel
              </Link>
            </p>
          </div>

          <OwnerSignupForm
            onDone={() => {
              setDone(true)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </section>
      </main>
    </div>
  )
}
