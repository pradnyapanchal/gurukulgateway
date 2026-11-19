import type { Metadata } from 'next'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'

export const metadata: Metadata = {
  title: 'School Scholarships & Fee Concessions | GuruKul Gateway',
  description: 'Guide to merit scholarships, defense personnel concessions, single girl child fee waivers, and sports quotas across top Indian schools.',
}

export default function ScholarshipsPage() {
  const schemes = [
    {
      title: 'Academic Merit Scholarships',
      badge: 'Up to 100% Tuition Waiver',
      desc: 'Awarded to high-achieving students securing 90%+ marks in board examinations or ranking top in school-administered entrance scholarship aptitude tests.',
      criteria: 'Marksheets of previous 2 years + Scholarship Entrance Exam performance.',
    },
    {
      title: 'Sports & Athletic Excellence Quota',
      badge: '25% - 75% Fee Concession',
      desc: 'Dedicated concessions for students who have represented district, state, or national teams in athletics, swimming, shooting, equestrian, football, cricket, or badminton.',
      criteria: 'Official certificates issued by recognized national sports federations or School Games Federation of India (SGFI).',
    },
    {
      title: 'Armed Forces & Defense Personnel Wards',
      badge: '10% - 30% Concession',
      desc: 'Special appreciation discounts provided by legacy institutions and military/boarding foundations for children of serving or retired personnel of Indian Army, Navy, Air Force, and paramilitary forces.',
      criteria: 'Service identity card or discharge certificate copy.',
    },
    {
      title: 'Sibling & Alumni Concessions',
      badge: '10% - 20% Fee Relief',
      desc: 'Automatic fee waivers offered to younger siblings enrolled concurrently, or wards of verified alumni of the institution.',
      criteria: 'Sibling enrollment record or alumni association registration number.',
    },
  ]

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
              <span className="font-medium text-slate-800">Scholarships & Financial Aid</span>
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
            Financial Aid & Grants
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Scholarships & Fee Concessions
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            Explore institutional scholarships, sports quotas, and special fee concession schemes offered by premier Indian boarding and day institutions.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {schemes.map((s) => (
              <div
                key={s.title}
                className="rounded-2xl border border-slate-200/80 p-6 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-md transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <h3 className="text-base font-bold text-[#0e1f4d]">{s.title}</h3>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 w-fit">
                    {s.badge}
                  </span>
                </div>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">{s.desc}</p>
                <div className="mt-4 pt-3 border-t border-slate-200/60 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Eligibility & Proof:</span> {s.criteria}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-base font-bold">Want to find schools with active scholarships in your budget?</h4>
              <p className="mt-0.5 text-xs text-white/80">Our counselors help identify institutions offering fee relief.</p>
            </div>
            <Link
              href="/counselling"
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
            >
              Get Scholarship Assistance →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
