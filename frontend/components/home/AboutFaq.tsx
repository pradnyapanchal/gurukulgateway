'use client'

import { useId, useState } from 'react'
import { FAQS } from './data'
import SectionHeading from './SectionHeading'

export default function AboutFaq() {
  const uid = useId()
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section id="faq" className="bg-white py-12 md:py-20">
      <div className="container-x max-w-4xl">
        <div className="text-center sm:text-left">
          <SectionHeading eyebrow="FAQ" title="Frequently asked questions" tight />
        </div>
        <ul className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
          {FAQS.map((item, i) => {
            const isOpen = open === i
            const panelId = `${uid}-panel-${i}`
            return (
              <li key={item.question} className="transition-colors duration-200 hover:border-brand/40">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="group flex w-full items-center justify-between gap-4 py-4 sm:py-5 text-left text-[0.92rem] sm:text-[0.95rem] font-medium text-[#0e1f4d] transition-colors hover:text-brand"
                >
                  <span className="pr-2">{item.question}</span>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-50 text-lg font-normal leading-none text-brand transition-transform duration-300 group-hover:bg-blue-100 ${isOpen ? 'rotate-45' : ''}`} aria-hidden="true">+</span>
                </button>
                <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <p id={panelId} role="region" className="overflow-hidden text-[0.84rem] leading-[1.7] text-slate-500"><span className="block pb-5">{item.answer}</span></p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
