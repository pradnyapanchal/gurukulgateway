import type { Metadata } from 'next'
import Link from 'next/link'
import { SmartBackButton } from '@/components/ui/SmartBackButton'

export const metadata: Metadata = {
  title: 'Documents Required for School Admissions | GuruKul Gateway',
  description: 'Checklist of mandatory certificates, academic transcripts, medical forms, and address proofs required for boarding and day school admissions.',
}

export default function AdmissionDocumentsPage() {
  const categories = [
    {
      title: 'Mandatory Student Documents',
      items: [
        'Official Birth Certificate issued by Municipal Corporation / Panchayat (Original & Attested Copies)',
        'Recent Passport-Sized Photographs of the Student (6 to 8 copies with white background)',
        'Aadhaar Card or Valid Passport copy of the student',
        'Transfer Certificate (Original TC countersigned by the competent educational authority e.g. CBSE/ICSE/State Board)',
        'Previous Academic Year Marksheets / Report Cards (Last 2 to 3 years)',
        'Character / Conduct Certificate from the last attended institution',
      ],
    },
    {
      title: 'Parent & Guardian Documents',
      items: [
        'Aadhaar Card, Passport, or Voter ID of both parents / primary legal guardian',
        'Recent Passport-Sized Photographs of both parents',
        'Permanent Address Proof (Utility bill, registered rent agreement, or bank statement)',
        'Income proof / Employment certificate (required for fee concession or specific scholarship applications)',
      ],
    },
    {
      title: 'Medical & Boarding-Specific Records',
      items: [
        'Comprehensive Medical Fitness Certificate signed by a registered MBBS physician',
        'Immunization / Vaccination Record Card (including Tetanus, MMR, Hepatitis, etc.)',
        'Blood Group & RH Factor Certificate',
        'Allergy & Dietary Disclosure Form (essential for residential dining halls)',
        'Emergency Medical Authorization & Local Guardian Undertaking (for outstation boarding students)',
      ],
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
              <span className="font-medium text-slate-800">Required Documents</span>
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
            Checklist & Guidelines
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Documents Required for School Admissions
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            Keep these original documents and photocopies ready to prevent delays during application verification and campus enrollment across CBSE, ICSE and IB schools.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {categories.map((cat, idx) => (
              <div key={cat.title} className="rounded-2xl border border-slate-200/80 p-6 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-md transition">
                <h3 className="text-base font-bold text-[#0e1f4d] flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{cat.title}</span>
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {cat.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                      <span className="text-emerald-600 font-bold shrink-0 mt-0.5">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-amber-50 p-6 border border-amber-200/70 text-amber-900">
            <h4 className="text-sm font-bold">Important Notice on Transfer Certificates (TC)</h4>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              For interstate admissions into CBSE or ICSE schools, the Transfer Certificate must be counter-signed by the District Education Officer (DEO) or Regional Board Officer if migrating from a state board.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
