'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

interface FloatButtonProps {
  href: string
  label: string
  /** Tailwind classes for the colours of the button. */
  tone: string
  tooltipTone: string
  children: ReactNode
}

/**
 * Fixed-geometry GPU-composited floating action button.
 * Keeping the circle size constant and rendering the label as a non-interactive
 * GPU-composited tooltip eliminates CSS width:auto snap, layout thrashing, and hover jitter.
 */
function FloatButton({ href, label, tone, tooltipTone, children }: Readonly<FloatButtonProps>) {
  return (
    <div className="group relative flex items-center justify-end">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-full px-3 py-1.5 text-[0.78rem] font-semibold shadow-md opacity-0 translate-x-1.5 transform-gpu transition-[opacity,transform] duration-150 ease-out group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 ${tooltipTone}`}
      >
        {label}
      </span>
      <Link
        href={href}
        prefetch={true}
        aria-label={label}
        title={label}
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-[0_8px_22px_rgba(8,20,55,.28)] transform-gpu will-change-transform transition-transform duration-150 ease-out hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 sm:h-[3.25rem] sm:w-[3.25rem] ${tone}`}
      >
        {children}
      </Link>
    </div>
  )
}

export default function FloatingButtons() {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 transform-gpu sm:bottom-6 sm:right-6">
      <FloatButton
        href="/home"
        label="Home"
        tone="bg-linear-to-b from-[#1b2f6e] to-[#0b1a45] text-white ring-1 ring-white/20"
        tooltipTone="bg-[#0b1a45] text-white ring-1 ring-white/15"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </FloatButton>
      <FloatButton
        href="/counselling"
        label="Free Counselling"
        tone="bg-linear-to-b from-[#ffd24d] to-[#f5b21c] text-[#0e1a3d] ring-4 ring-white"
        tooltipTone="bg-[#ffd24d] text-[#0e1a3d] ring-1 ring-[#e5a00d]/40"
      >
        <svg className="h-[1.375rem] w-[1.375rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.500 7.200L4 20l1-4.500A8 8 0 1 1 21 12Z" strokeLinejoin="round" />
          <path d="M8.500 12h.01M12 12h.01M15.500 12h.01" strokeWidth="2.600" strokeLinecap="round" />
        </svg>
      </FloatButton>
    </div>
  )
}
