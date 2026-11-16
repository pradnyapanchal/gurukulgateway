'use client'

import { useState } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ApiFacility } from '@/lib/api'
import { facilityGroups, facilityGroupsFromDb } from './data'
import { IconCheck, IconShield } from './ProfileIcons'
import { PANEL, PanelHeading, SECTION, SUBTITLE_TOP } from './ui'
import type { ListedSchool } from '@/components/schools/types'

export default function Facilities({ school, facilities }: Readonly<{ school: ListedSchool; facilities?: readonly ApiFacility[] | undefined }>) {
  // Facilities saved in the database win; schools without any fall back to their listing tags.
  const groups = facilities && facilities.length > 0 ? facilityGroupsFromDb(facilities) : facilityGroups(school)
  const total = groups.reduce((n, g) => n + g.items.filter((i) => i.available !== false).length, 0)

  // By default, all categories are hidden/collapsed so they do not consume vertical space at start
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    groups.forEach((g) => {
      initial[g.title] = false
    })
    return initial
  })

  const toggleGroup = (title: string) => {
    setOpenMap((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  const toggleAll = (openState: boolean) => {
    const updated: Record<string, boolean> = {}
    groups.forEach((g) => {
      updated[g.title] = openState
    })
    setOpenMap(updated)
  }

  const allOpen = groups.length > 0 && groups.every((g) => openMap[g.title])

  return (
    <section id="facilities" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 pb-3">
            <div>
              <PanelHeading icon={<IconShield className="h-5 w-5" />} title="Facilities, Activities & Safety" tint="#dcf5ee" color="#0f9d7a" />
              <p className={SUBTITLE_TOP}>Classrooms, labs, sports, safety and other amenities on campus.</p>
            </div>

            {total > 0 && (
              <button
                type="button"
                onClick={() => toggleAll(!allOpen)}
                className="self-start sm:self-auto rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#0e1f4d] hover:bg-slate-100 hover:border-slate-300 transition cursor-pointer"
              >
                {allOpen ? 'Collapse All Categories' : 'Expand All Categories'}
              </button>
            )}
          </div>

          {total > 0 ? (
            <>
              <div className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                {groups.map((g, gi) => {
                  const availableCount = g.items.filter((i) => i.available !== false).length
                  const isOpen = Boolean(openMap[g.title])
                  return (
                    <Reveal key={g.title} delay={gi * 60}>
                      <section className="rounded-2xl border border-slate-200 bg-white transition-all duration-200 overflow-hidden shadow-2xs hover:border-[#3441d6]/30">
                        {/* Dropdown Header Toggle */}
                        <button
                          type="button"
                          onClick={() => toggleGroup(g.title)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between p-4 text-left cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
                        >
                          <div className="flex items-center gap-2.5">
                            <h3 className="text-[0.92rem] font-bold text-[#0e1f4d]">
                              {g.title}
                            </h3>
                            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#e8f0ff] px-2 text-[0.72rem] font-bold text-[#2f45d6]">
                              {availableCount}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                            <span>{isOpen ? 'Hide' : 'View'}</span>
                            <span className={`inline-block transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`}>
                              ▾
                            </span>
                          </div>
                        </button>

                        {/* Collapsible Dropdown Content */}
                        {isOpen && (
                          <div className="border-t border-slate-100 p-4 pt-3.5 animate-in fade-in duration-150">
                            <ul className="grid gap-2.5 sm:grid-cols-2">
                              {g.items.map((item, idx) => (
                                <li
                                  key={`${item.name}-${idx}`}
                                  title={item.description}
                                  className={`flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/40 p-2.5 text-[0.84rem] font-medium text-[#0e1f4d] transition hover:bg-white hover:border-[#3441d6]/40 hover:shadow-xs ${
                                    item.available === false ? 'opacity-55' : ''
                                  }`}
                                >
                                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs ${item.icon ? 'bg-[#e8f0ff] text-[#2f45d6]' : 'bg-[#ece8fb] text-[#5b3fc4]'}`}>
                                    {item.icon ?? <IconCheck className="h-3.5 w-3.5" />}
                                  </span>
                                  <span className="min-w-0 leading-tight">
                                    <span className="block truncate font-semibold">
                                      {item.available === false ? `No ${item.name}` : item.name}
                                    </span>
                                    {item.description && (
                                      <span className="mt-0.5 block text-[0.72rem] font-normal leading-snug text-slate-500 truncate">
                                        {item.description}
                                      </span>
                                    )}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </section>
                    </Reveal>
                  )
                })}
              </div>
              <p className="mt-4 text-[0.83rem] text-slate-500">{total} facilities listed for this school. Please confirm details on a campus visit.</p>
            </>
          ) : (
            <p className="mt-5 text-[0.839rem] text-slate-500">The school has not listed its facilities yet.</p>
          )}
        </div>
      </Reveal>
    </section>
  )
}
