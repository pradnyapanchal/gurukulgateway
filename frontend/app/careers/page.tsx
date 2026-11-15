import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Careers at GuruKul Gateway | Join Our Education Mission',
  description: 'Join our team of admissions advisors, educational researchers, and engineers building India’s premier school discovery platform.',
}

export default function CareersPage() {
  const openings = [
    {
      title: 'Senior School Admissions Counselor',
      dept: 'Advisory & Counselling',
      loc: 'Pune / Bangalore / Remote',
      type: 'Full-time',
      desc: 'Conduct 1-on-1 parent guidance calls, evaluate curriculum compatibility, explain boarding logistics, and facilitate verified campus visits.',
    },
    {
      title: 'Institutional Data & Verification Analyst',
      dept: 'Quality & Accreditation',
      loc: 'Pune HQ',
      type: 'Full-time',
      desc: 'Audit school affiliation certificates, inspect campus photography and fee disclosures, and maintain verified institutional benchmarks.',
    },
    {
      title: 'Full-Stack Software Engineer (Next.js & Django)',
      dept: 'Engineering',
      loc: 'Pune / Remote',
      type: 'Full-time',
      desc: 'Build high-performance, mobile-first search experiences, lead management workflows, and real-time school directory systems.',
    },
    {
      title: 'Education Desk Content Specialist',
      dept: 'Editorial',
      loc: 'Remote',
      type: 'Full-time',
      desc: 'Author in-depth guides on board curricula, hostel life, admission timelines, and parenting strategies across Indian education.',
    },
  ]

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16">
      <div className="container-x max-w-4xl">
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/home" className="font-semibold text-brand hover:underline">
            ← Home
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-800">Careers</span>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Work With Us
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Build the Future of School Admissions
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            We are empowering millions of Indian parents to make confident, unbiased educational decisions for their children.
          </p>

          <div className="mt-10 space-y-5">
            {openings.map((job) => (
              <div
                key={job.title}
                className="rounded-2xl border border-slate-200/80 p-6 bg-slate-50/40 transition hover:border-slate-300 hover:shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0e1f4d]">{job.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{job.dept} • {job.loc}</p>
                  </div>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-brand w-fit">
                    {job.type}
                  </span>
                </div>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">{job.desc}</p>
                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Competitive package + Health benefits</span>
                  <a
                    href="mailto:support@gurukulgateway.com?subject=Job%20Application:%20"
                    className="text-xs font-bold text-brand hover:underline"
                  >
                    Apply via Email →
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-slate-900 p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-base font-bold">Don&apos;t see your profile listed?</h4>
              <p className="text-xs text-slate-300">Send your resume to support@gurukulgateway.com for future openings.</p>
            </div>
            <a
              href="mailto:support@gurukulgateway.com"
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
            >
              Send Resume
            </a>
          </div>
        </div>
      </div>
    </main>
  )
}
