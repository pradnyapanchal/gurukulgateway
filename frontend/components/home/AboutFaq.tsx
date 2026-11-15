'use client'

import { useEffect, useId, useState } from 'react'
import {
  DEFAULT_ABOUT_BESIDE_FAQ,
  getAboutBesideFaqContent,
  getStoredFaqs,
  type AboutBesideFaqContent,
} from '@/lib/site-settings-store'
import { FAQS } from './data'
import Reveal from './Reveal'
import SectionHeading from './SectionHeading'

export default function AboutFaq() {
  const uid = useId()
  const [open, setOpen] = useState<number | null>(null)
  const [about, setAbout] = useState<AboutBesideFaqContent>(DEFAULT_ABOUT_BESIDE_FAQ)
  const [faqList, setFaqList] = useState<Array<{ question: string; answer: string }>>(() => [...FAQS])

  useEffect(() => {
    setAbout(getAboutBesideFaqContent())
    const stored = getStoredFaqs()
    if (stored && stored.length > 0) {
      setFaqList(stored.map((f) => ({ question: f.question, answer: f.answer })))
    }
  }, [])

  return (
    <section id="faq" className="bg-white py-14 md:py-20">
      <div className="container-x grid gap-x-16 gap-y-12 md:grid-cols-2 xl:gap-x-24">
        <div id="about">
          <SectionHeading eyebrow={about.eyebrow} title={about.title} tight />
          <Reveal delay={120}>
            <div className="mt-6 space-y-4 text-[0.9375rem] leading-[1.7] text-slate-500">
              <p>{about.p1}</p>
              <p>{about.p2}</p>
              <p>{about.p3}</p>
            </div>
          </Reveal>
        </div>

        <div>
          <SectionHeading eyebrow="FAQ" title="Frequently asked questions" tight />
          <ul className="mt-5">
            {faqList.map((item, i) => {
              const isOpen = open === i
              const panelId = `${uid}-panel-${i}`
              return (
                <li key={`${item.question}-${i}`} className="border-b border-slate-200 transition-colors duration-300 hover:border-brand/40">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group flex w-full items-center justify-between gap-6 py-5 text-left text-[0.9375rem] font-medium text-[#0e1f4d] transition-colors hover:text-brand"
                  >
                    {item.question}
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
      </div>
    </section>
  )
}
