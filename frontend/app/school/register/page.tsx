'use client'
import Link from 'next/link'
import { useState } from 'react'
import OwnerSignupForm from '@/components/owner/OwnerSignupForm'

const STEPS: readonly (readonly [string, string])[] = [
  ['Register', 'Fill in your details and your school information.'],
  ['Verify your email', 'Enter the 6-digit code we send to your inbox.'],
  ['Admin review', 'Our team checks the request and emails you the decision.'],
  ['Open your owner panel', 'Sign in with your email and password to manage your school.'],
]

function TopBar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
        <Link href="/home" className="text-lg font-bold tracking-tight text-navy">Gurukul<span className="text-brand">Gateway</span></Link>
        <nav className="flex items-center gap-2 text-[0.8125rem] font-semibold">
          <Link href="/home" className="hidden rounded-lg px-3 py-2 text-slate-600 hover:text-brand sm:block">Home</Link>
          <Link href="/owner/login" className="rounded-xl border border-slate-300 px-4 py-2 text-slate-700 transition hover:border-brand hover:text-brand">Owner sign in</Link>
        </nav>
      </div>
    </header>
  )
}

export default function SchoolRegister() {
  const [done, setDone] = useState(false)

  if (done) return (
    <div className="bg-(--ad-bg) text-(--ad-ink) min-h-screen">
      <TopBar />
      <main className="grid place-items-center px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-xl shadow-blue-900/5 sm:p-10">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-amber-50 text-3xl ring-8 ring-amber-50/60" aria-hidden="true">⏳</div>
          <h1 className="text-2xl font-bold text-navy">Your request is pending</h1>
          <p className="mt-2 text-slate-600">Thank you! Our admin team will review your school. You will be notified on your email as soon as it is approved.</p>
          <ol className="mx-auto mt-6 max-w-sm space-y-3 text-left text-sm">
            {['Request received', 'Admin review (in progress)', 'Approval email, then sign in'].map((t, i) => (
              <li key={t} className="flex items-center gap-3"><span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i === 0 ? 'bg-emerald-600 text-white' : i === 1 ? 'bg-amber-400 text-navy' : 'bg-slate-200 text-slate-500'}`}>{i === 0 ? '✓' : i + 1}</span><span className={i === 2 ? 'text-slate-500' : 'font-medium text-slate-800'}>{t}</span></li>
            ))}
          </ol>
          <p className="mt-6 text-xs text-slate-500">Until it is approved you will not be able to sign in. A confirmation was sent to your email.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link href="/home" className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800">Back to home</Link>
            <Link href="/owner/login" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand hover:text-brand">Owner sign in</Link>
          </div>
        </div>
      </main>
    </div>
  )

  return (
    <div className="bg-(--ad-bg) text-(--ad-ink) min-h-screen">
      <TopBar />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:py-10 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-8">
        <aside className="self-start overflow-hidden rounded-3xl bg-linear-to-br from-[#2150b8] to-[#0b1f4d] p-6 text-white shadow-xl shadow-blue-900/15 sm:p-8 lg:sticky lg:top-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">For schools</p>
          <h1 className="mt-2 text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-bold leading-tight">List your school on GurukulGateway</h1>
          <p className="mt-2 text-sm text-white/80">Reach parents searching for the right school. Partner. Promote. Prosper.</p>
          <ol className="mt-6 hidden space-y-4 sm:block">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold ring-1 ring-white/30">{i + 1}</span>
                <div><p className="text-sm font-semibold">{t}</p><p className="text-xs leading-relaxed text-white/70">{d}</p></div>
              </li>
            ))}
          </ol>
          <p className="mt-6 hidden border-t border-white/15 pt-4 text-xs text-white/70 sm:block">Already registered? <Link href="/owner/login" className="font-semibold text-gold underline-offset-2 hover:underline">Sign in to your owner panel</Link></p>
        </aside>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-blue-900/5 sm:p-8 lg:p-10">
          <h2 className="text-xl font-bold text-navy sm:text-2xl">Create your school admin account</h2>
          <p className="mb-7 mt-1 text-sm text-slate-500">Fields marked <span className="text-rose-600">*</span> are required. Already registered? <Link href="/owner/login" className="font-semibold text-brand">Sign in</Link></p>
          <OwnerSignupForm onDone={() => { setDone(true); window.scrollTo(0, 0) }} />
        </section>
      </main>
    </div>
  )
}
