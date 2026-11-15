import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'How School Rankings Work | GuruKul Gateway',
  description: 'Methodology and mathematical rubric behind GuruKul Gateway transparent school rankings.',
}

export default function RankingsMethodologyPage() {
  const criteria = [
    { name: 'Academic Results & Competency', weight: '30%', desc: 'Board examination averages (Class 10 & 12), Olympiad achievements, and university matriculation rates.' },
    { name: 'Faculty & Teacher-Student Ratio', weight: '20%', desc: 'Ratio of students per teacher (ideal <= 1:12 for residential boarding), teacher tenure, and postgraduate qualification percentages.' },
    { name: 'Infrastructure & Safety Standards', weight: '20%', desc: 'Sports grounds, indoor arenas, STEM labs, automated CCTV perimeter monitoring, and round-the-clock medical infirmary.' },
    { name: 'Parent Satisfaction & Alumni Impact', weight: '15%', desc: 'Verified parent feedback, peer recommendations, and alumni contributions.' },
    { name: 'Co-curricular & Life Skills', weight: '15%', desc: 'Clubs, performing arts, robotics, leadership councils, and community outreach programs.' },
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
          <span className="font-medium text-slate-800">Ranking Methodology</span>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Objective Evaluation
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            How School Rankings Work
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Our rankings rely on verified metrics, not commercial sponsorships. Every school is assessed against 5 transparent pillars.
          </p>

          <div className="mt-8 space-y-4">
            {criteria.map((c) => (
              <div key={c.name} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#0e1f4d]">{c.name}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-lg">{c.desc}</p>
                </div>
                <div className="shrink-0 text-left sm:text-right">
                  <span className="inline-block rounded-xl bg-brand px-3 py-1 text-xs font-bold text-white">
                    Weight: {c.weight}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-slate-900 p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-base font-bold">Explore Verified Rankings</h4>
              <p className="text-xs text-slate-300">View top schools ranked across India by curriculum and boarding type.</p>
            </div>
            <Link
              href="/browse/rankings"
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
            >
              View All Rankings →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
