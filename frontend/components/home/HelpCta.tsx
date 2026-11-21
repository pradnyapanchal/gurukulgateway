import Link from 'next/link'
import { Arrow } from './Icons'
import Reveal from './Reveal'

export default function HelpCta() {
  return (
    <section className="bg-linear-to-b from-[#10275c] to-[#0a1d52] pt-6 sm:pt-12 md:pt-20">
      <div className="container-x">
        <Reveal variant="zoom">
        <div className="flex flex-col items-start gap-4 sm:gap-6 rounded-2xl sm:rounded-[28px] border border-white/20 bg-linear-to-r from-[#2a5be0] to-[#1d4ed8] p-4 sm:p-6 md:p-7 text-white shadow-[0_20px_50px_rgba(5,15,50,.35)] md:flex-row md:items-center">
          <div className="flex shrink-0 items-center gap-4 sm:gap-8">
            <div className="grid h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 animate-float place-items-center rounded-full bg-white/20" aria-hidden="true">
              <svg className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10" viewBox="0 0 24 24" fill="#fff"><path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8L12 17l-6-4.8Z" /></svg>
            </div>
            <span className="hidden h-16 w-px bg-white/25 md:block" />
          </div>
          <div className="flex-1">
            <h2 className="text-base sm:text-xl md:text-2xl font-bold leading-snug tracking-tight">Not sure which school is right for your child?</h2>
            <p className="mt-1 text-xs sm:text-[0.84rem] text-white/90">Talk to a free counsellor about shortlists, fees and dates.</p>
          </div>
          <Link
            href="/counselling"
            className="btn-shine flex shrink-0 items-center justify-center gap-2 sm:gap-3 rounded-xl bg-gold px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-[0.9375rem] font-bold text-[#0e1a3d] shadow-lg transition duration-200 hover:-translate-y-0.5 hover:brightness-105 w-full md:w-auto min-h-[40px] sm:min-h-[46px]"
          >
            Get free counselling <Arrow />
          </Link>
        </div>
        </Reveal>
      </div>
    </section>
  )
}
