import Link from 'next/link'

export default function About() {
  const PILLARS = [
    {
      icon: '🛡️',
      title: 'Institutional Verification',
      desc: 'Every school profile undergoes documentary audit: UDISE codes, board affiliations (CBSE, ICSE, IB, Cambridge), fee disclosures, and genuine campus photography.',
      href: '/about/verification',
      linkText: 'How We Verify Schools →',
    },
    {
      icon: '📊',
      title: 'Transparent Rankings',
      desc: 'Rankings are computed systematically from profile completeness, verified parent feedback, academic infrastructure, and student-teacher ratio. Never bought or sponsored.',
      href: '/about/rankings',
      linkText: 'Our Ranking Methodology →',
    },
    {
      icon: '👨‍🏫',
      title: 'Expert Educational Guidance',
      desc: 'Our academic counsellors provide objective, child-centric advice tailored to boarding preferences, learning needs, safety, and family budgets.',
      href: '/counselling',
      linkText: 'Book Free Counselling →',
    },
    {
      icon: '🤝',
      title: 'Direct Institution Connect',
      desc: 'We cut out middlemen. Parents can call or message admissions desks directly, or request direct callbacks through transparent audit tracking.',
      href: '/explore-schools',
      linkText: 'Explore All Schools →',
    },
  ]

  const STATS = [
    { value: '1,440+', label: 'Verified Schools', note: 'Across Boarding, Day & Play' },
    { value: '28', label: 'Indian States Covered', note: 'From Dehradun to Ooty' },
    { value: '50,000+', label: 'Families Guided', note: 'Zero-pressure counselling' },
    { value: '100%', label: 'Objective Rankings', note: 'Neutral scoring system' },
  ]

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 w-full">
      {/* Hero Header */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#0e1f4d] via-[#10275c] to-[#0a1638] py-20 text-white md:py-28 w-full">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3441d6_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-300">
            <span>🎓</span>
            Empowering Families Nationwide
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl text-white">
            Your Trusted Path to the <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-amber-300 via-emerald-300 to-blue-300">
              Right School Education
            </span>
          </h1>
          <p className="mt-6 max-w-4xl text-lg sm:text-xl text-slate-200 leading-relaxed">
            GurukulGateway was founded with one clear mission: to replace confusing school marketing with verified facts, honest fee structures, and transparent rankings for boarding, day, and play schools across India.
          </p>
        </div>
      </section>

      {/* Stats Counter Bar - Full Width Edge-to-Edge Without Side Gaps */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 -mt-10 relative z-20">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl sm:grid-cols-4 md:p-8 w-full">
          {STATS.map((s) => (
            <div key={s.label} className="border-r border-slate-100 last:border-0 pr-4">
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0e1f4d]">{s.value}</p>
              <p className="mt-1 text-xs sm:text-sm font-bold text-slate-700">{s.label}</p>
              <p className="mt-0.5 text-[0.72rem] text-slate-400">{s.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Narrative - Full Width */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 mt-16 space-y-12">
        <div className="grid gap-8 lg:grid-cols-2 items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">Our Story</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0e1f4d]">
              Choosing a school shouldn&apos;t feel like a leap in the dark.
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600">
              Every parent wants the very best environment for their child&apos;s character, academic growth, and safety. Yet, evaluating schools has historically meant navigating ambiguous brochures, undisclosed hidden fees, and aggressive sales pitches.
            </p>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
              GurukulGateway eliminates that uncertainty. We bring audited annual fee breakdowns, real teacher-student ratios, actual campus photographs, verified alumni outcomes, and admissions deadlines into one unified, neutral platform.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-linear-to-br from-blue-50/50 to-indigo-50/40 p-8">
            <h3 className="text-lg font-bold text-[#0e1f4d]">Our Core Promises to Parents</h3>
            <ul className="mt-5 space-y-3.5 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">✓</span>
                <span><strong>No Hidden Fees:</strong> Complete fee clarity including tuition, boarding, one-time admissions, and deposits.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">✓</span>
                <span><strong>Unbiased School Rankings:</strong> We never alter ranking scores for sponsorship fees.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">✓</span>
                <span><strong>Zero Spam &amp; Telemarketing:</strong> Your phone number is never auctioned to commercial call centers.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Pillars Grid */}
        <div>
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">The Gurukul Standard</span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0e1f4d]">
              How GurukulGateway Sets Itself Apart
            </h2>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {PILLARS.map((p) => (
              <div
                key={p.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
              >
                <div>
                  <span className="text-3xl">{p.icon}</span>
                  <h3 className="mt-4 text-lg font-bold text-[#0e1f4d]">{p.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{p.desc}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <Link href={p.href} className="text-xs font-bold text-[#3441d6] hover:underline">
                    {p.linkText}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subpages Quick Bar */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <h3 className="text-base font-bold text-[#0e1f4d]">Explore More About GurukulGateway</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Link
              href="/about/team"
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
            >
              <p className="text-sm font-bold text-[#0e1f4d]">Leadership &amp; Team</p>
              <p className="mt-1 text-xs text-slate-500">Meet the educators, technologists, and advisors behind our mission.</p>
            </Link>
            <Link
              href="/about/verification"
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
            >
              <p className="text-sm font-bold text-[#0e1f4d]">Verification Process</p>
              <p className="mt-1 text-xs text-slate-500">How our 5-stage documentary verification audits each campus.</p>
            </Link>
            <Link
              href="/careers"
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
            >
              <p className="text-sm font-bold text-[#0e1f4d]">Join Our Team</p>
              <p className="mt-1 text-xs text-slate-500">Help shape the future of Indian education discovery.</p>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
