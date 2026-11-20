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

  const [openMap, setOpenMap] = useState<Record<string, boolean>>({})

  const toggleGroup = (title: string) => {
    setOpenMap((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  const toggleAll = (openState: boolean) => {
    const next: Record<string, boolean> = {}
    for (const g of groups) next[g.title] = openState
    setOpenMap(next)
  }

  const allOpen = groups.length > 0 && groups.every((g) => Boolean(openMap[g.title]))

  return (
    <section id="facilities" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200/80 pb-3">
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
              <button
                type="button"
                onClick={() => toggleAll(!allOpen)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] sm:text-xs font-bold text-[#0e1f4d] hover:bg-slate-100 hover:border-[#3441d6]/40 transition cursor-pointer shrink-0"
              >
                {allOpen ? 'Collapse All ▴' : 'Expand All ▾'}
              </button>
            )}
          </div>

          {total > 0 ? (
            <>
              {/* Balanced 4-column responsive dropdown grid so short labels never have huge empty gaps */}
              <div className="mt-4 grid items-start gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {groups.map((g) => {
                  const availableCount = g.items.filter((i) => i.available !== false).length
                  const isOpen = Boolean(openMap[g.title])
                  return (
                    <div
                      key={g.title}
                      className={`rounded-xl border transition-all duration-150 overflow-hidden ${
                        isOpen
                          ? 'border-[#3441d6]/40 bg-white shadow-xs sm:col-span-2'
                          : 'border-slate-200 bg-slate-50/40 hover:bg-white hover:border-[#3441d6]/30'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleGroup(g.title)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="text-xs sm:text-[0.84rem] font-bold text-[#0e1f4d] truncate">
                            {g.title}
                          </h3>
                          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[#e8f0ff] px-1.5 text-[11px] font-bold text-[#2f45d6]">
                            {availableCount}
                          </span>
                        </div>
                        <span
                          className={`text-xs text-slate-500 transition-transform duration-200 shrink-0 ${
                            isOpen ? 'rotate-180 text-[#3441d6]' : ''
                          }`}
                        >
                          ▾
                        </span>
                      </button>

                      {isOpen && (
                        <div className="border-t border-slate-100 px-3.5 py-3 bg-white">
                          <div className="flex flex-wrap gap-2">
                            {g.items.map((item, idx) => (
                              <span
                                key={`${item.name}-${idx}`}
                                title={item.description}
                                className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-[#0e1f4d] ${
                                  item.available === false ? 'opacity-50' : ''
                                }`}
                              >
                                <span className="grid h-4 w-4 shrink-0 place-items-center rounded bg-[#e8f0ff] text-[#2f45d6]">
                                  {item.icon ?? <IconCheck className="h-2.5 w-2.5" />}
                                </span>
                                <span>
                                  {item.available === false ? `No ${item.name}` : item.name}
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <p className="mt-3.5 text-xs text-slate-500">
                {total} facilities listed for this school. Please confirm details directly with school admissions.
              </p>
            </>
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
