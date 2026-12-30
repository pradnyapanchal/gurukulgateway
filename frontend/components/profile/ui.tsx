import type { ReactNode } from 'react'

/** Page width used by every block on the profile page: wide full-width layout without huge empty side gutters. */
export const WRAP = 'w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10'

/** White panel used by each section. */
export const PANEL = 'rounded-2xl border border-slate-200/80 bg-white p-[clamp(0.9rem,1.5vw,1.25rem)] shadow-[0_4px_20px_rgba(14,34,80,.04)]'

/** Wrapper for each tab's section: leaves room for the sticky header + tab bar when jumping to it. */
export const SECTION = `${WRAP} scroll-mt-[8.25rem] pt-4`

export function PanelHeading({ icon, title, tint = '#e8f0ff', color = '#3441d6' }: Readonly<{ icon: ReactNode; title: string; tint?: string; color?: string }>) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
      <span className="pop-in grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: tint, color }}>{icon}</span>
      <h2 className="text-[clamp(1.068rem,0.87rem+0.8vw,1.385rem)] font-bold leading-tight tracking-tight text-[#0e1f4d]">{title}</h2>
    </div>
  )
}

export const SUBTITLE = 'mt-4 text-[clamp(0.791rem,0.804rem+0.25vw,0.949rem)] text-slate-500'
/** Subtitle directly under a panel heading. */
export const SUBTITLE_TOP = 'mt-5 text-[clamp(0.791rem,0.804rem+0.25vw,0.949rem)] text-slate-500'
/** Small outlined button used inside panels. */
export const OUTLINE_BTN = 'rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-[0.839rem] font-semibold text-[#3441d6] transition duration-200 hover:-translate-y-0.5 hover:border-[#3441d6] hover:bg-[#f3f5ff] hover:shadow-md active:translate-y-0 active:scale-95'
