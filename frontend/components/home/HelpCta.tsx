import Link from 'next/link'
import { Arrow } from './Icons'
import Reveal from './Reveal'

export default function HelpCta() {
  return (
    <section className="bg-linear-to-b from-[#10275c] to-[#0a1d52] pt-14 md:pt-20">
      <div className="container-x">
        <Reveal variant="zoom">
        <div className="flex flex-col items-start gap-6 rounded-[28px] border border-white/20 bg-linear-to-r from-[#2a5be0] to-[#1d4ed8] p-6 md:gap-8 md:p-7 text-white shadow-[0_30px_70px_rgba(5,15,50,.4)] md:flex-row md:items-center">
          <div className="flex shrink-0 items-center gap-8">
            <div className="grid h-20 w-20 animate-float place-items-center rounded-full bg-white/20" aria-hidden="true">
              <svg className="h-10 w-10" viewBox="0 0 24 24" fill="#fff"><path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8L12 17l-6-4.8Z" /></svg>
            </div>
            <span className="hidden h-20 w-px bg-white/25 md:block" />
          </div>
          <div className="flex-1">
            <h2 className="text-h3 font-bold leading-tight tracking-tight">Not sure which school is right for your child?</h2>
            <p className="mt-1 text-[0.84rem] text-white/90">Talk to a free counsellor about shortlists, fees and dates.</p>
          </div>
          <Link
            href="/counselling"
            className="btn-shine flex shrink-0 items-center justify-center gap-3 rounded-xl bg-gold px-6 py-3.5 text-[0.9375rem] font-bold text-[#0e1a3d] shadow-lg transition duration-200 hover:-translate-y-0.5 hover:brightness-105 w-full md:w-auto min-h-[46px]"
          >
            Get free counselling <Arrow />
          </Link>
        </div>
        </Reveal>
      </div>
    </section>
  )
}
