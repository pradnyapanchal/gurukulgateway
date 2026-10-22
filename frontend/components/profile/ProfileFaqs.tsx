'use client'

import { useId, useState } from 'react'
import Reveal from '@/components/home/Reveal'
import type { SchoolProfile } from './data'
import { IconPlus, IconQuestion } from './ProfileIcons'
import { PANEL, PanelHeading, WRAP, SUBTITLE_TOP } from './ui'

export default function ProfileFaqs({ faqs }: Readonly<{ faqs: SchoolProfile['faqs'] }>) {
  const uid = useId()
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section id="faqs" className={`${WRAP} scroll-mt-[3.9rem] pb-16 pt-[1.4rem]`}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconQuestion className="h-5 w-5" />} title="Frequently asked questions" tint="#fdf1d2" color="#d98a0b" />
          <p className={SUBTITLE_TOP}>Quick answers to the questions parents ask most.</p>
          <ul className="mt-5 space-y-3">
            {faqs.map((f, i) => {
              const isOpen = open === i
              const panel = `${uid}-${i}`
              return (
                <Reveal as="li" key={f.q} delay={(i % 5) * 60}>
                  <div className={`rounded-lg border bg-white transition duration-200 ${isOpen ? 'border-[#3441d6]/50 shadow-[0_6px_18px_rgba(52,65,214,.1)]' : 'border-slate-200 hover:border-[#3441d6]/40 hover:shadow-sm'}`}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panel}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-6 px-5 py-[0.95rem] text-left text-[0.91rem] font-semibold text-[#0e1f4d]"
                    >
                      {f.q}
                      <span aria-hidden="true" className={`shrink-0 text-[#3441d6] transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`}><IconPlus className="h-[1.1rem] w-[1.1rem]" /></span>
                    </button>
                    <div id={panel} role="region" className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                      <p className="min-h-0 overflow-hidden px-5 text-[0.87rem] leading-relaxed text-slate-600"><span className="block pb-4">{f.a}</span></p>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </ul>
        </div>
      </Reveal>
    </section>
  )
}
