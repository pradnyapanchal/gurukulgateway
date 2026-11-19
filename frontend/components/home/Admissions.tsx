import { ADMISSION_STEPS } from './data'
import { SmartBackButton } from '@/components/ui/SmartBackButton'

export default function Admissions() {
  return (
    <section className="mx-auto min-h-[60vh] w-full max-w-[1100px] px-[clamp(1rem,4vw,4rem)] py-16 md:py-24">
      <div className="mb-6">
        <SmartBackButton variant="light" fallbackHref="/home" />
      </div>
      <h1 className="text-display font-bold tracking-tight">Admissions Guide</h1>
      <ol className="mt-10 space-y-4">
        {ADMISSION_STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-5 rounded-2xl border border-slate-200 p-6">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">{i + 1}</span>
            <div>
              <h3 className="text-lead font-bold">{title}</h3>
              <p className="text-slate-500">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
