import Link from 'next/link'
import { Arrow } from './Icons'
import Reveal from './Reveal'

export default function HelpCta() {
  return (
    <section className="bg-gradient-to-b from-[#10275c] to-[#0a1d52] pt-6 sm:pt-10 md:pt-14 pb-8 sm:pb-12 md:pb-16 border-0">
      <div className="container-x">
        <Reveal variant="zoom">
        <div className="flex flex-col items-start gap-4 sm:gap-6 rounded-2xl sm:rounded-[28px] border border-white/20 bg-gradient-to-r from-[#2a5be0] to-[#1d4ed8] p-4 sm:p-6 md:p-7 text-white shadow-[0_20px_50px_rgba(5,15,50,.35)] md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            {/* Logo followed immediately by Title in the same row */}
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="grid h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 shrink-0 place-items-center rounded-full bg-white/20" aria-hidden="true">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7" viewBox="0 0 24 24" fill="#fff">
                  <path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8L12 17l-6-4.8Z" />
                </svg>
              </div>
              <h2 className="text-base sm:text-lg md:text-xl font-bold leading-tight tracking-tight text-white">
                Not sure which school is right for your child?
              </h2>
            </div>
            {/* Description sitting directly down below the logo and title */}
            <p className="mt-2 text-xs sm:text-[0.84rem] text-white/90 pl-1">
              Talk to a free counsellor about shortlists, fees and dates.
            </p>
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
