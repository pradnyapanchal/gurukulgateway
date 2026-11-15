'use client'

import Link from 'next/link'

export default function About() {
  const PILLARS = [
    {
      icon: '🛡️',
      title: 'Institutional Documentary Verification',
      desc: 'Every school profile undergoes a strict 5-stage documentary audit: verified UDISE registration, state and central board affiliations (CBSE, ICSE, IB, Cambridge), itemized fee disclosures, and genuine on-campus photography.',
      href: '/about/verification',
      linkText: 'How We Verify Schools →',
    },
    {
      icon: '📊',
      title: 'Transparent 100% Objective Rankings',
      desc: 'Rankings are computed mathematically from 6 neutral parameters: profile completeness, pastoral safety, verified parent reviews, board pass rate, and teacher-student ratio. No institution can buy rank or pay for promotion.',
      href: '/about/rankings',
      linkText: 'Our Ranking Methodology →',
    },
    {
      icon: '👨‍🏫',
      title: 'Zero-Pressure Academic Counselling',
      desc: 'Our academic counsellors provide objective, child-centric advice tailored to boarding preferences, individual learning styles, pastoral safety, and realistic family budgets. Never driven by school commissions.',
      href: '/counselling',
      linkText: 'Book Free Counselling →',
    },
    {
      icon: '🤝',
      title: 'Direct Institution Admissions Connect',
      desc: 'We cut out middlemen and call center brokers. Parents can call or message official admissions desks directly, schedule verified campus visits, and track their application progress with zero hidden fees.',
      href: '/explore-schools',
      linkText: 'Explore Verified Schools →',
    },
  ]

  const STATS = [
    { value: '1,440+', label: 'Verified Campuses', note: 'Across Boarding, Day & Play' },
    { value: '28', label: 'Indian States Covered', note: 'From Dehradun to Ooty' },
    { value: '50,000+', label: 'Families Guided', note: 'Objective parent advisory' },
    { value: '100%', label: 'Neutral Scoring', note: 'Strict anti-sponsorship policy' },
  ]

  const COMPARISONS = [
    {
      feature: 'School Ranking Policy',
      traditional: 'Rankings often altered by sponsorship fees and promotional packages.',
      gurukul: '100% algorithmic and documentary scoring. Sponsoring rank is strictly prohibited.',
    },
    {
      feature: 'Fee Structure Transparency',
      traditional: 'Vague tuition brackets; boarding, uniforms, and activity fees hidden until visit.',
      gurukul: 'Itemized fee disclosures covering tuition, residential hostel, mess, and one-time deposits.',
    },
    {
      feature: 'Parent Privacy & Phone Numbers',
      traditional: 'Contact details auctioned to third-party telemarketers and lead brokers.',
      gurukul: 'Zero telemarketing. Contact details shared only with the specific schools you choose.',
    },
    {
      feature: 'Campus Photography',
      traditional: 'Stock imagery and 3D architectural renders that disguise real facilities.',
      gurukul: 'Audited campus photographs with verified timestamps and real infrastructure shots.',
    },
  ]

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24 w-full">
      {/* Hero Header - High-Fidelity Deep Sapphire with Ambient Glow */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#0b1f4d] via-[#102a6b] to-[#0a183d] py-20 text-white md:py-28 w-full">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-4 py-1.5 text-xs font-semibold text-blue-200 backdrop-blur-xs">
            <span className="text-amber-400">★</span>
            Empowering Families &amp; Institutions Across India
          </div>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl md:text-6xl text-white leading-tight">
            Your Trusted Path to the <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-amber-300 via-emerald-300 to-sky-300">
              Right School Education
            </span>
          </h1>
          <p className="mt-6 max-w-4xl text-base sm:text-lg text-slate-200 leading-relaxed font-normal">
            GurukulGateway was founded with a single mission: to replace confusing school marketing with verified facts, honest fee structures, and transparent rankings for boarding, day, and play schools across India.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/top-schools"
              className="btn-shine rounded-xl bg-amber-400 px-6 py-3 text-xs sm:text-sm font-bold text-[#0e1f4d] shadow-lg transition duration-200 hover:-translate-y-0.5 hover:bg-amber-300"
            >
              Explore Top 20 School Rankings →
            </Link>
            <Link
              href="/about/verification"
              className="btn-shine btn-shine-light rounded-xl border border-white/60 bg-white/10 px-6 py-3 text-xs sm:text-sm font-semibold text-white backdrop-blur-xs transition duration-200 hover:bg-white hover:text-[#0e1f4d]"
            >
              How We Verify Schools
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Counter Bar - Edge-to-Edge Responsive Grid */}
      <section className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 -mt-10 relative z-20">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xl sm:grid-cols-4 md:p-8 w-full">
          {STATS.map((s) => (
            <div key={s.label} className="border-r border-slate-100 last:border-0 pr-4 sm:pr-6">
              <p className="text-2xl sm:text-4xl font-extrabold text-[#0e1f4d]">{s.value}</p>
              <p className="mt-1 text-xs sm:text-sm font-bold text-slate-800">{s.label}</p>
              <p className="mt-0.5 text-[0.74rem] text-slate-500 font-medium">{s.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Narrative & Principles */}
      <section className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mt-14 space-y-16">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#3441d6]">
              Our Founding Story
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0e1f4d] tracking-tight">
              Choosing a school shouldn&apos;t feel like a leap in the dark.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Every parent wants the very best environment for their child&apos;s character, intellectual development, and safety. Yet, evaluating schools has historically meant navigating ambiguous marketing brochures, undisclosed hidden fees, and aggressive sales pitches.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              GurukulGateway eliminates that uncertainty. We bring audited annual fee breakdowns, real teacher-student ratios, actual campus photographs, verified academic outcomes, and admissions deadlines into one unified, neutral platform.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-blue-100 bg-linear-to-br from-blue-50/70 via-indigo-50/40 to-white p-6 sm:p-8 shadow-xs">
            <h3 className="text-base font-bold text-[#0e1f4d]">The 3 Gurukul Commitments</h3>
            <ul className="mt-5 space-y-3.5 text-xs sm:text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">✓</span>
                <span><strong>No Hidden Expenses:</strong> Complete fee disclosures covering tuition, boarding, meals, and deposits upfront.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">✓</span>
                <span><strong>Unbiased Rankings:</strong> Algorithmic scores based on verified merits. Never auctioned to advertisers.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">✓</span>
                <span><strong>Strict Contact Privacy:</strong> Your phone number is never shared with third-party telemarketing call centers.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Traditional Portals vs GurukulGateway Comparison Table */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">The Honest Difference</span>
            <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#0e1f4d]">
              Traditional Education Portals vs. GurukulGateway
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-500">
              Why thousands of discerning parents rely on our verified institutional data rather than sponsored aggregator listings.
            </p>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-bold text-[#0e1f4d] rounded-l-lg">Dimension</th>
                  <th className="py-3 px-4 font-semibold text-slate-500">Traditional Portals</th>
                  <th className="py-3 px-4 font-bold text-[#3441d6] bg-blue-50/60 rounded-r-lg">GurukulGateway</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARISONS.map((c) => (
                  <tr key={c.feature} className="hover:bg-slate-50/50 transition">
                    <td className="py-4 px-4 font-semibold text-[#0e1f4d] align-top">{c.feature}</td>
                    <td className="py-4 px-4 text-slate-500 align-top leading-relaxed">{c.traditional}</td>
                    <td className="py-4 px-4 font-medium text-slate-800 bg-blue-50/30 align-top leading-relaxed">
                      <span className="inline-block text-emerald-600 font-bold mr-1.5">✓</span>
                      {c.gurukul}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4 Pillars Grid */}
        <div>
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3441d6]">Institutional Pillars</span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0e1f4d]">
              How We Safeguard the School Selection Process
            </h2>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {PILLARS.map((p) => (
              <div
                key={p.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-7 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
              >
                <div>
                  <span className="text-3xl">{p.icon}</span>
                  <h3 className="mt-4 text-lg font-bold text-[#0e1f4d]">{p.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{p.desc}</p>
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

        {/* Exploration Hub Links */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
          <h3 className="text-base font-bold text-[#0e1f4d]">Explore GurukulGateway Resources</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Link
              href="/about/rankings"
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
            >
              <p className="text-sm font-bold text-[#0e1f4d]">Ranking Rubric &amp; Formula</p>
              <p className="mt-1 text-xs text-slate-500">Inspect the 6 transparent factor weights used to score schools.</p>
            </Link>
            <Link
              href="/about/verification"
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
            >
              <p className="text-sm font-bold text-[#0e1f4d]">5-Stage Institutional Audit</p>
              <p className="mt-1 text-xs text-slate-500">How our compliance auditors verify UDISE, boards, and campus grounds.</p>
            </Link>
            <Link
              href="/counselling"
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-[#3441d6] hover:bg-slate-50"
            >
              <p className="text-sm font-bold text-[#0e1f4d]">Free Parent Advisory</p>
              <p className="mt-1 text-xs text-slate-500">Schedule a 1-on-1 session with our senior education advisors.</p>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
