import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'School Admission Process & Step-by-Step Guide | GuruKul Gateway',
  description: 'Complete step-by-step roadmap for boarding and day school admissions across CBSE, ICSE, Cambridge and IB schools in India.',
}

export default function AdmissionProcessPage() {
  const steps = [
    {
      step: '01',
      title: 'Shortlisting & Curriculum Fit',
      desc: 'Evaluate schools based on child learning pace, curriculum goals (CBSE for national entrance, IB/Cambridge for global mobility, ICSE for languages/sciences), boarding vs day preference, and annual fee budgets.',
    },
    {
      step: '02',
      title: 'Direct Counselor Consultation',
      desc: 'Speak directly with admission counselors on GuruKul Gateway to verify real boarding facilities, hostel wardens, security systems, and student-teacher ratios without commercial bias.',
    },
    {
      step: '03',
      title: 'Campus Tour & Interactive Visit',
      desc: 'Schedule a visit to inspect dining facilities, boarding rooms, science laboratories, and sports grounds. Meet the headmaster and housemasters.',
    },
    {
      step: '04',
      title: 'Application Submission & Documentation',
      desc: 'Submit official application forms along with birth certificate, previous report cards, transfer certificate (TC), and immunization records.',
    },
    {
      step: '05',
      title: 'Interaction or Assessment',
      desc: 'Schools conduct age-appropriate readiness evaluations or informal parent-student interactions to understand child interests and behavioral readiness.',
    },
    {
      step: '06',
      title: 'Fee Payment & Admission Confirmation',
      desc: 'Upon receipt of the official offer letter, complete the admission fee deposit directly to the school account to secure the allotted seat.',
    },
  ]

  return (
    <main className="min-h-screen bg-[#f8fafc] py-8 sm:py-12">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/home" className="font-semibold text-brand hover:underline">
              ← Home
            </Link>
            <span>/</span>
            <Link href="/admissions" className="hover:underline">
              Admissions
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-800">Admission Process</span>
          </div>

          <Link
            href="/explore-schools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0e1f4d] shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition"
          >
            ← Back to Schools
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Admissions Roadmap
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Step-by-Step School Admission Process
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            A comprehensive, transparent roadmap guiding parents from school discovery through final seat confirmation across India.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.step}
                className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition hover:border-blue-300 hover:bg-white hover:shadow-md"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand text-lg font-black text-white shadow-md shadow-blue-900/20">
                  {s.step}
                </span>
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
