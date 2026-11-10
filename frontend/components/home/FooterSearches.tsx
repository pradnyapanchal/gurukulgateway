'use client'

import { useState } from 'react'
import { moreSearches, popularSearches, SEARCH_TABS, type SearchBoard } from './data'
import FooterChips from './FooterChips'

export default function FooterSearches() {
  const [board, setBoard] = useState<SearchBoard>('CBSE')
  const active = SEARCH_TABS.find((t) => t.board === board) ?? SEARCH_TABS[0]

  return (
    <div className="mt-10 border-t border-white/10 pt-8">
      <div className="flex items-center gap-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/5">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="#f5c542" />
            <circle cx="11" cy="11" r="4.500" stroke="#0e1a3d" strokeWidth="2" />
            <path d="m14.500 14.500 4 4" stroke="#0e1a3d" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <div>
          <h3 className="text-h4 font-bold leading-tight tracking-tight">Popular school searches</h3>
          <p className="mt-1 text-[0.84rem] text-white/80">Popular {board} school searches parents explore most.</p>
        </div>
      </div>

      <div role="tablist" aria-label="Board" className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-white/5 p-1.5 sm:grid-cols-4 sm:gap-2 sm:rounded-full sm:p-[5px]">
        {SEARCH_TABS.map((t, i) => {
          const selected = t.board === board
          return (
            <button
              key={t.board}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setBoard(t.board)}
              className={`flex items-center justify-center gap-1.5 sm:gap-3 rounded-full px-2 sm:px-3 py-2 sm:py-2.5 text-[0.76rem] sm:text-[0.88rem] font-semibold transition duration-200 active:scale-95 min-h-[42px] ${
                selected ? 'bg-[#2f63e8] shadow-lg shadow-blue-600/30' : `hover:bg-white/10 ${i > 0 ? 'lg:border-l lg:border-white/10' : ''}`
              }`}
            >
              <span
                className="grid h-[28px] w-[28px] sm:h-[35px] sm:w-[35px] shrink-0 place-items-center rounded-full border-2 border-white/90 text-[0.42rem] sm:text-[0.5rem] font-bold tracking-tight text-white"
                style={{ background: t.color }}
              >
                {t.board}
              </span>
              <span className="truncate">{t.board} Schools</span>
            </button>
          )
        })}
      </div>

      <FooterChips key={active.board} items={popularSearches(active.board)} more={moreSearches(active.board)} noun="searches" />
    </div>
  )
}
