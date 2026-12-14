'use client'
import { useCallback, useEffect, useState } from 'react'
import CategoryPicker from './CategoryPicker'
import { CATEGORY_CARDS } from './data'

type Card = (typeof CATEGORY_CARDS)[number]

/** The hero's "Explore School Type" button. Step 1: choose Boarding, Day or Play school. Step 2: choose state (and city). Then the listing page opens. */
export default function ExploreTypeLauncher() {
  const [step, setStep] = useState<'closed' | 'choose'>('closed')
  const [picked, setPicked] = useState<Card | null>(null)
  const close = useCallback(() => { setStep('closed'); setPicked(null) }, [])

  useEffect(() => {
    if (step !== 'choose') return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [step, close])

  return (
    <>
      <button
        type="button" onClick={() => setStep('choose')} aria-haspopup="dialog"
        className="btn-shine mt-8 inline-flex items-center justify-center gap-3.5 rounded-full bg-[#f4c430] pl-6 pr-3 py-3 text-[0.9375rem] font-bold text-[#0b1f4d] shadow-[0_12px_30px_rgba(244,196,48,.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#f7cd46] hover:shadow-[0_16px_36px_rgba(244,196,48,.5)] w-full sm:w-auto min-h-[50px]"
      >
        <span>Explore School Type</span>
        <span className="nudge grid h-8 w-8 place-items-center rounded-full bg-[#0d2152] text-sm text-white">→</span>
      </button>

      {step === 'choose' && !picked && (
        <div className="fixed inset-0 z-70 grid place-items-center bg-[#050d26]/60 p-4 text-slate-900" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label="Choose a school type" onClick={(e) => e.stopPropagation()} className="w-full max-w-md animate-dropdown rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[1.4rem] font-bold leading-tight text-[#0e1f4d]">What type of school?</h2>
                <p className="mt-1 text-[0.86rem] text-slate-500">Choose one, then pick your location.</p>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-xl text-slate-500 transition hover:bg-slate-100">×</button>
            </div>
            <ul className="mt-5 space-y-3">
              {CATEGORY_CARDS.map((c) => (
                <li key={c.type}>
                  <button type="button" onClick={() => setPicked(c)} className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md" style={{ backgroundColor: c.tint }}>
                    <span>
                      <span className="block text-[1.05rem] font-bold text-[#0e1f4d]">{c.title}</span>
                      <span className="mt-0.5 block text-[0.8rem] text-slate-600">{c.description}</span>
                    </span>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white transition-transform duration-300 group-hover:translate-x-1" style={{ color: c.accent }} aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {picked && <CategoryPicker type={picked.type} accent={picked.accent} onClose={close} />}
    </>
  )
}
