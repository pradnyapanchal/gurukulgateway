'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

interface FloatButtonProps {
  href: string
  label: string
  /** Tailwind classes for the colours of the button. */
  tone: string
  children: ReactNode
}

/** Round icon button. On hover or keyboard focus it widens to the left and shows its name. */
function FloatButton({ href, label, tone, children }: Readonly<FloatButtonProps>) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`group flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-[0_8px_24px_rgba(8,20,55,.3)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:w-auto hover:px-4 hover:shadow-[0_14px_32px_rgba(8,20,55,.4)] focus-visible:w-auto focus-visible:px-4 active:scale-95 sm:h-[3.25rem] sm:w-[3.25rem] ${tone}`}
    >
      <span className="shrink-0">{children}</span>
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-[0.84rem] font-semibold opacity-0 transition-all duration-300 ease-out group-hover:ml-2 group-hover:max-w-40 group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-40 group-focus-visible:opacity-100">
        {label}
      </span>
    </Link>
  )
}

export default function FloatingButtons() {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <FloatButton href="/home" label="Home" tone="bg-linear-to-b from-[#1b2f6e] to-[#0b1a45] text-white ring-1 ring-white/20">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </FloatButton>
      <FloatButton href="/counselling" label="Counselling" tone="bg-linear-to-b from-[#ffd24d] to-[#f5b21c] text-[#0e1a3d] ring-4 ring-white">
        <svg className="h-[1.375rem] w-[1.375rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.500 7.200L4 20l1-4.500A8 8 0 1 1 21 12Z" strokeLinejoin="round" />
          <path d="M8.500 12h.01M12 12h.01M15.500 12h.01" strokeWidth="2.600" strokeLinecap="round" />
        </svg>
      </FloatButton>
    </div>
  )
}
