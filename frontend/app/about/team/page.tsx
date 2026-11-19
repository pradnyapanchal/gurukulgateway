import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { SmartBackButton } from '@/components/ui/SmartBackButton'

export const metadata: Metadata = {
  title: 'Our Team & Leadership | GuruKul Gateway',
  description: 'Meet the education analysts, former headmasters, and technical team guiding families to the right schools across India.',
}

export default function TeamPage() {
  const leadership = [
    {
      name: 'Vikramaditya Singhania',
      role: 'Chief Executive Officer & Founder',
      bio: 'Former residential boarding school alumnus and education technologist with 14+ years championing institutional transparency and admissions access in India.',
      photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Dr. Meenakshi Sundaram',
      role: 'Head of Institutional Accreditation & Audits',
      bio: 'Former principal and CBSE/ICSE accreditation inspector with over two decades overseeing school governance, teacher-student ratios, and campus safety standards.',
      photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Arjun K. Verma',
      role: 'Director of Parent Counselling & Advisory',
      bio: 'Leads our team of 25+ senior education counselors, offering parents objective, pressure-free evaluation of boarding environments and curriculum compatibility.',
      photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Pooja Nair',
      role: 'Head of Product & Data Verification',
      bio: 'Engineered GuruKul Gateway fee transparency algorithms and real-time admission circular tracking systems.',
      photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    },
  ]

  return (
    <main className="min-h-screen bg-[#f8fafc] py-12 md:py-16 w-full">
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
        <div className="mb-6 flex items-center gap-3">
          <SmartBackButton variant="light" fallbackHref="/about" />
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link href="/about" className="hover:underline">
              About Us
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-800">Our Team</span>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-[0_4px_24px_rgba(14,34,80,.04)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand">
            Leadership & Advisors
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0e1f4d]">
            Meet the GuruKul Gateway Team
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            Passionate educators, school administrators, and technologists committed to building India&apos;s most reliable school directory.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {leadership.map((member) => (
              <div
                key={member.name}
                className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-5 rounded-2xl border border-slate-200/70 bg-slate-50/50 transition hover:shadow-sm"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <Image
                    src={member.photo}
                    alt={member.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <h3 className="text-base font-bold text-[#0e1f4d]">{member.name}</h3>
                  <p className="text-xs font-semibold text-brand mt-0.5">{member.role}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-base font-bold">Want to join our mission?</h4>
              <p className="text-xs text-white/80">Explore open counselor, analyst and developer positions.</p>
            </div>
            <Link
              href="/careers"
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0e1f4d] hover:bg-amber-300 transition text-center shrink-0"
            >
              View Careers →
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
