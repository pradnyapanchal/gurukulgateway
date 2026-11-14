'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import OwnerSignupForm from '@/components/owner/OwnerSignupForm'
import { Building } from '@/components/auth/AuthShell'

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
        <header className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between px-4 sm:px-6 pt-2.5 sm:pt-3 pb-1">
          <Link href="/home" aria-label="Gurukul Gateway home">
            <Image src="/gurukullogo.png" alt="Gurukul Gateway" width={130} height={38} priority style={{ width: 'auto', height: 'auto' }} className="h-auto w-[110px] sm:w-[125px]" />
          </Link>
          <Link href="/home" className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1 text-xs font-semibold text-[#0e1f4d] shadow-2xs backdrop-blur-md transition hover:bg-white">
            <span aria-hidden>←</span> Back to home
          </Link>
        </header>

        <main className="relative z-10 mx-auto grid min-h-[calc(100vh-6.5rem)] max-w-lg place-items-center px-4 py-8">
          <div className="w-full rounded-2xl sm:rounded-3xl border border-white/90 bg-white/95 p-6 sm:p-8 text-center shadow-[0_24px_60px_-18px_rgba(14,31,77,0.22)] backdrop-blur-md">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-amber-50 text-2xl shadow-inner ring-6 ring-amber-50/70" aria-hidden="true">
              ⏳
            </div>
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#0e1f4d]">Your request is pending</h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Thank you! Our verification team will review your school credentials. You will be notified via email as soon as it is approved.
            </p>
            <ol className="mx-auto mt-4 max-w-xs space-y-2 text-left text-xs sm:text-sm">
              {['Request received', 'Admin review (in progress)', 'Approval email, then sign in'].map((t, i) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.68rem] font-bold ${i === 0 ? 'bg-emerald-600 text-white' : i === 1 ? 'bg-amber-400 text-[#0e1f4d]' : 'bg-slate-200 text-slate-500'}`}>
                    {i === 0 ? '✓' : i + 1}
                  </span>
                  <span className={i === 2 ? 'text-slate-500' : 'font-medium text-slate-800'}>{t}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[0.72rem] text-slate-500">
              Until it is approved you will not be able to sign in. A confirmation was sent to your email.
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
        </main>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[linear-gradient(135deg,#fcfdff_0%,#f0f5ff_50%,#e1ecfb_100%)] font-sans selection:bg-blue-600 selection:text-white flex flex-col justify-between">
      <SilkBackground />
      <Building />

      {/* Top Header - Compact & Adjustable across all screen sizes */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1240px] items-center justify-between px-3 sm:px-6 pt-2 sm:pt-2.5 pb-1 md:px-8">
        <Link href="/home" aria-label="Gurukul Gateway home" className="group flex items-center transition">
          <Image
            src="/gurukullogo.png"
            alt="Gurukul Gateway"
            width={130}
            height={38}
            priority
            style={{ width: 'auto', height: 'auto' }}
            className="h-auto w-[105px] sm:w-[125px] object-contain transition group-hover:opacity-90"
          />
        </Link>
        <div className="flex items-center gap-2 sm:gap-2.5">
          <Link
            href="/owner/login"
            className="inline-flex items-center rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[0.72rem] sm:text-xs font-semibold text-[#0e1f4d] shadow-2xs backdrop-blur-md transition hover:bg-white hover:border-blue-400"
          >
            Owner sign in
          </Link>
          <Link
            href="/home"
            className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/75 px-2.5 py-1 text-[0.72rem] sm:text-xs font-semibold text-[#0e1f4d] shadow-2xs backdrop-blur-md transition hover:bg-white"
          >
            <span aria-hidden className="text-xs">←</span>
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      {/* Main Form Container - Centered, Responsive & Space-Optimized */}
      <main className="relative z-10 mx-auto w-full max-w-[760px] px-3 sm:px-5 py-1.5 sm:py-3 my-auto pb-16 sm:pb-24">
        <section className="w-full rounded-2xl sm:rounded-3xl border border-white/90 bg-white/95 p-3.5 sm:p-5 md:p-6 shadow-[0_16px_45px_-15px_rgba(14,31,77,0.18)] backdrop-blur-md transition-all">
          <div className="mb-3 sm:mb-4 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f3d48a] bg-[#fdf1d2] px-2.5 py-0.5 text-[0.66rem] sm:text-xs font-semibold text-[#8a5a05] shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
              Admissions 2027–28 • School Partner Portal
            </div>
            <h1 className="mt-1 font-serif text-[1.35rem] sm:text-[1.65rem] md:text-[1.85rem] font-bold text-[#0e1f4d]">
              Register your school
            </h1>
            <p className="mt-0.5 text-[0.72rem] sm:text-xs text-slate-500">
              Create your verified school admin account. Already registered?{' '}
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
