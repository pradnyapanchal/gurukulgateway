import Link from 'next/link'
import Reveal from './Reveal'

export default function ListSchoolCta() {
  return (
    <section id="list-your-school" className="bg-linear-to-r from-[#2150b8] to-[#10286a] py-10 text-white md:py-12">
      <div className="container-x">
        <Reveal className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-h3 font-bold leading-tight tracking-tight">List your school on GuruKulGateway</h2>
          <p className="mt-1 text-[0.9375rem] font-medium text-white/90">Partner. Promote. Prosper.</p>
          <p className="mt-1 text-[0.8125rem] text-white/75">New here? Sign up and our team will review your school. Already approved? Sign in to your owner panel.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:items-center sm:gap-3 w-full sm:w-auto mt-2 sm:mt-0">
          <Link
            href="/school/register"
            className="btn-shine btn-shine-light flex items-center justify-center gap-1.5 sm:gap-3 rounded-xl bg-white px-2.5 sm:px-6 py-2.5 sm:py-3 text-[0.74rem] sm:text-[0.84rem] font-semibold text-[#0e1f4d] shadow-lg transition duration-200 hover:-translate-y-0.5 hover:bg-slate-100 whitespace-nowrap min-h-[40px] text-center"
          >
            <span>Sign up school</span> <span className="nudge hidden sm:inline" aria-hidden="true">→</span>
          </Link>
          <Link
            href="/owner/login"
            className="flex items-center justify-center rounded-xl border border-white/70 px-2.5 sm:px-6 py-2.5 sm:py-3 text-[0.74rem] sm:text-[0.84rem] font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/10 whitespace-nowrap min-h-[40px] text-center"
          >
            Owner sign in
          </Link>
        </div>
        </Reveal>
      </div>
    </section>
  )
}
