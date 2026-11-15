import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'How We Verify Schools | GuruKul Gateway',
  description: 'Learn our rigorous 5-step verification process for accrediting boarding and day school profiles on GuruKul Gateway.',
}

export default function VerificationPage() {
  const pillars = [
    {
      title: 'Affiliation & Board Registration Check',
      desc: 'We cross-verify CBSE, ICSE, Cambridge (CAIE), and International Baccalaureate (IB) affiliation numbers with official registry databases.',
    },
    {
      title: 'Physical Infrastructure & Campus Audit',
      desc: 'Campuses submit geo-tagged campus photography and video walk-throughs covering boarding hostels, medical infirmaries, fire safety, and science laboratories.',
    },
    {
      title: 'Fee Transparency & Breakdown',
      desc: 'Tuition, boarding, dining, uniform, and activity fees are itemized to ensure parents face no hidden surcharges or surprise deposits upon arrival.',
    },
    {
      title: 'Direct Parent Reviews & Testimonials',
      desc: 'Only parents with verified application trails or authenticated mobile IDs can submit school experience ratings.',
    },
  ]

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16 w-full">
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/home" className="font-semibold text-brand hover:underline">
            ← Home
          </Link>
          <span>/</span>
          <Link href="/about" className="hover:underline">
            About Us
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-800">How We Verify</span>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Trust & Transparency
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            How We Verify Schools
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            GuruKul Gateway enforces strict data validation standards before awarding verified badges to schools.
          </p>

          <div className="mt-10 space-y-6">
            {pillars.map((p, i) => (
              <div key={p.title} className="rounded-2xl border border-slate-200/80 p-6 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="text-base font-bold text-[#0e1f4d]">{p.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 pl-11">{p.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-slate-50 p-6 border border-slate-200/60 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#0e1f4d]">Are you a school administrator?</h4>
              <p className="text-xs text-slate-500">Submit your verification documents to claim your school profile.</p>
            </div>
            <Link
              href="/school/register"
              className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand/90 transition"
            >
              List Your School →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
