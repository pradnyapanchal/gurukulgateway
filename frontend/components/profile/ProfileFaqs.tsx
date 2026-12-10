'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ListedSchool } from '@/components/schools/types'
import type { SchoolProfile } from './data'
import { IconPlus, IconQuestion } from './ProfileIcons'
import { PANEL, PanelHeading, WRAP, SUBTITLE_TOP } from './ui'
import { getSchoolClaimState } from '@/lib/claim-state'

export default function ProfileFaqs({ faqs, school }: Readonly<{ faqs: SchoolProfile['faqs']; school?: ListedSchool }>) {
  const uid = useId()
  const [open, setOpen] = useState<number | null>(null)
  const claimUrl = school
    ? `/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] ?? '')}&phone=${encodeURIComponent(school.phone ?? '')}`
    : '/school/register?claim=1'

  const templateFaqs = school
    ? [
        {
          q: `What is the fee at ${school.name}, ${school.city}?`,
          a: school.feeLabel
            ? `The annual fee at ${school.name}, ${school.city}, ${school.state} is ${school.feeLabel}.`
            : `Please check the Fee Structure section above or submit an admission enquiry for the latest ${school.name}, ${school.city} fee schedule.`,
        },
        {
          q: `Which board and classes does ${school.name}, ${school.city} offer?`,
          a: `${school.name} in ${school.city}, ${school.state} follows ${(school.boards || []).join(', ') || 'recognized board'} curriculum for ${school.classes ? `classes ${school.classes}` : 'all eligible grades'}.`,
        },
        {
          q: `How can parents apply for admission to ${school.name}, ${school.city}, ${school.state}?`,
          a: `Parents can submit an online admission enquiry directly through GurukulGateway or request a free callback from the admissions desk of ${school.name}, ${school.city}.`,
        },
      ]
    : []
  const displayFaqs = faqs.length > 0 ? faqs : templateFaqs

  return (
    <section id="faqs" className={`${WRAP} scroll-mt-[3.9rem] pb-16 pt-[1.4rem]`}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconQuestion className="h-5 w-5" />} title={`Frequently asked questions${school ? ` — ${school.name}, ${school.city}` : ''}`} tint="#fdf1d2" color="#d98a0b" />
          <p className={SUBTITLE_TOP}>Quick answers to the questions parents ask most{school ? ` about ${school.name}, ${school.city}, ${school.state}` : ''}.</p>
          <ul className="mt-5 space-y-3">
            {displayFaqs.map((f, i) => {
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

          {(!school || getSchoolClaimState(school) === 'unclaimed') && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-[#f8faff] p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-lg text-white">
                  🏫
                </span>
                <div>
                  <p className="text-[0.91rem] font-bold text-[#0e1f4d]">
                    Official representative of {school ? school.name : 'this school'}?
                  </p>
                  <p className="text-[0.79rem] text-slate-500">
                    Claim your school profile to update fees, deadlines, and receive admission enquiries.
                  </p>
                </div>
              </div>
              <Link
                href={claimUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-[0.84rem] font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
              >
                Claim this school profile →
              </Link>
            </div>
          )}
        </div>
      </Reveal>
    </section>
  )
}
