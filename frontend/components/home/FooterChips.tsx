'use client'

import { useId, useState } from 'react'
import { ThinArrow } from './FooterIcons'
import FooterLink from './FooterLink'

const CHIP =
  'group flex items-center gap-3 rounded-full border border-white/20 px-[1.125rem] py-2.5 text-[0.9rem] font-semibold transition duration-200 hover:-translate-y-0.5 hover:border-gold hover:text-gold active:scale-95'

interface FooterChipsProps {
  items: readonly string[]
  /** Extra chips revealed by the "View all" button. */
  more: readonly string[]
  /** Plural noun used in the button and the count, e.g. "cities". */
  noun: string
}

const chipHref = (noun: string, label: string): string =>
  noun === 'cities' ? `/explore-schools?location=${encodeURIComponent(label)}` : '/explore-schools'

/** A row of rounded link chips with a "View all" button that expands to show more. */
export default function FooterChips({ items, more, noun }: Readonly<FooterChipsProps>) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const shown = open ? items.length + more.length : items.length

  return (
    <>
      <ul className="mt-6 flex flex-wrap gap-3">
        {items.map((label) => (
          <li key={label}>
            <FooterLink href={chipHref(noun, label)} className={CHIP}>{label}<ThinArrow /></FooterLink>
          </li>
        ))}
      </ul>

      <div id={panelId} className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <ul className="flex min-h-0 flex-wrap gap-3 overflow-hidden pt-3" inert={!open}>
          {more.map((label) => (
            <li key={label}>
              <FooterLink href={chipHref(noun, label)} className={CHIP}>{label}<ThinArrow /></FooterLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[0.8rem] text-white/60" aria-live="polite">
          Showing <b className="text-white/90">{shown}</b> of <b className="text-white/90">{items.length + more.length}</b> {noun}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-3 rounded-full border border-gold/70 px-6 py-2.5 text-[0.9rem] font-semibold text-gold transition duration-200 hover:-translate-y-0.5 hover:bg-gold hover:text-[#0e1a3d] active:scale-95"
        >
          {open ? `Show fewer ${noun}` : `View all ${noun}`}
          <ThinArrow className={`h-[15px] w-[15px] transition-transform duration-300 ${open ? '-rotate-90' : ''}`} />
        </button>
      </div>
    </>
  )
}
