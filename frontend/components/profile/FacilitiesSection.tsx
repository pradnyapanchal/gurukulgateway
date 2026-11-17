'use client'

import { useState } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ApiFacility } from '@/lib/api'
import { facilityGroups, facilityGroupsFromDb } from './data'
import { IconCheck, IconShield } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'
import type { ListedSchool } from '@/components/schools/types'

export default function Facilities({
  school,
  facilities,
}: Readonly<{
  school: ListedSchool
  facilities?: readonly ApiFacility[] | undefined
}>) {
  const groups =
    facilities && facilities.length > 0
      ? facilityGroupsFromDb(facilities)
      : facilityGroups(school)
  const total = groups.reduce(
    (n, g) => n + g.items.filter((i) => i.available !== false).length,
    0,
  )

  const [activeCategory, setActiveCategory] = useState<string>('ALL')
  const [showAllItems, setShowAllItems] = useState(false)

  const visibleGroups =
    activeCategory === 'ALL'
      ? groups
      : groups.filter((g) => g.title === activeCategory)

  const flatItems = visibleGroups.flatMap((g) =>
    g.items.map((item) => ({ ...item, groupTitle: g.title })),
  )
  const MAX_INITIAL = 15
  const shownItems =
    activeCategory === 'ALL' && !showAllItems
      ? flatItems.slice(0, MAX_INITIAL)
      : flatItems

  return (
    <section id="facilities" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
            <div>
              <PanelHeading
                icon={<IconShield className="h-5 w-5" />}
                title="Facilities, Activities & Safety"
                tint="#dcf5ee"
                color="#0f9d7a"
              />
              <p className={SUBTITLE_TOP}>
                Classrooms, labs, sports, safety and other amenities on campus.
              </p>
            </div>
            {total > 0 && (
              <span className="rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#3441d6]">
                {total} facilities available
              </span>
            )}
          </div>

          {total > 0 ? (
            <div className="mt-4 space-y-4">
              {/* Balanced Category Filter Pills (fit naturally to text, no stretched empty boxes) */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCategory('ALL')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeCategory === 'ALL'
                      ? 'border-[#3441d6] bg-[#3441d6] text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-[#0e1f4d] hover:border-[#3441d6]/50 hover:bg-white'
                  }`}
                >
                  <span>All</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      activeCategory === 'ALL'
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#3441d6]'
                    }`}
                  >
                    {total}
                  </span>
                </button>

                {groups.map((g) => {
                  const count = g.items.filter((i) => i.available !== false).length
                  const active = activeCategory === g.title
                  return (
                    <button
                      key={g.title}
                      type="button"
                      onClick={() => setActiveCategory(active ? 'ALL' : g.title)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-[#3441d6] bg-[#3441d6] text-white shadow-xs'
                          : 'border-slate-200 bg-white text-[#0e1f4d] hover:border-[#3441d6]/50 hover:bg-slate-50'
                      }`}
                    >
                      <span>{g.title}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#e8f0ff] text-[#2f45d6]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Clean, Airy Facility Chips */}
              <div className="flex flex-wrap gap-2.5">
                {shownItems.map((item, idx) => (
                  <div
                    key={`${item.groupTitle}-${item.name}-${idx}`}
                    title={item.description || item.groupTitle}
                    className={`inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2 text-xs sm:text-[0.82rem] font-medium text-[#0e1f4d] transition hover:bg-white hover:border-[#3441d6]/40 hover:shadow-2xs ${
                      item.available === false ? 'opacity-50' : ''
                    }`}
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#e8f0ff] text-[#2f45d6]">
                      {item.icon ?? <IconCheck className="h-3 w-3" />}
                    </span>
                    <span className="font-semibold">
                      {item.available === false ? `No ${item.name}` : item.name}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-slate-500">
                  {total} facilities listed for this school. Please confirm details on a campus visit.
                </p>
                {activeCategory === 'ALL' && flatItems.length > MAX_INITIAL && (
                  <button
                    type="button"
                    onClick={() => setShowAllItems((v) => !v)}
                    className="text-xs font-bold text-[#3441d6] hover:underline cursor-pointer"
                  >
                    {showAllItems
                      ? 'Show fewer'
                      : `+ Show all ${flatItems.length} facilities`}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs sm:text-[0.839rem] text-slate-500">
              The school has not listed its facilities yet.
            </p>
          )}
        </div>
      </Reveal>
    </section>
  )
}
