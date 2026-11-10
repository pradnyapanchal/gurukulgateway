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

  // Category filter state
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  
  // Track open/collapsed state for each category accordion
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() => {
    // Open the first 2 categories by default, keep the rest collapsed to save space
    const initial: Record<string, boolean> = {}
    groups.forEach((g, idx) => {
      initial[g.title] = idx < 2
    })
    return initial
  })

  const toggleCategory = (title: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [title]: !prev[title],
    }))
  }

  const allOpen = groups.every((g) => openCategories[g.title])
  const toggleAll = () => {
    const nextState = !allOpen
    const updated: Record<string, boolean> = {}
    groups.forEach((g) => {
      updated[g.title] = nextState
    })
    setOpenCategories(updated)
  }

  const displayedGroups = selectedCategory === 'all' 
    ? groups 
    : groups.filter((g) => g.title === selectedCategory)

  return (
    <section id="facilities" className={SECTION}>
      <Reveal>
        <div className={PANEL}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
            <PanelHeading icon={<IconShield className="h-5 w-5" />} title="Facilities, Activities & Safety" tint="#dcf5ee" color="#0f9d7a" />
            
            {/* View All Facilities Dropdown Controls */}
            {total > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0e1f4d] shadow-xs focus:border-[#3441d6] focus:outline-none"
                  aria-label="Filter facilities category"
                >
                  <option value="all">All Categories ({groups.length})</option>
                  {groups.map((g) => (
                    <option key={g.title} value={g.title}>
                      {g.title} ({g.items.filter((i) => i.available !== false).length})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={toggleAll}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#3441d6] hover:bg-[#e8f0ff] transition"
                >
                  {allOpen ? 'Collapse All ▲' : 'View All Facilities ▼'}
                </button>
              </div>
            )}
          </div>

          <p className={SUBTITLE_TOP}>
            Classrooms, labs, sports, safety and other amenities on campus. Select categories or toggle dropdowns below.
          </p>

          {total > 0 ? (
            <div className="mt-5 space-y-3">
              {displayedGroups.map((g) => {
                const count = g.items.filter((i) => i.available !== false).length
                const isOpen = openCategories[g.title] ?? false

                return (
                  <div
                    key={g.title}
                    className="rounded-xl border border-slate-200 bg-white transition hover:border-slate-300"
                  >
                    {/* Collapsible Category Header Dropdown */}
                    <button
                      type="button"
                      onClick={() => toggleCategory(g.title)}
                      className="flex w-full items-center justify-between p-4 text-left font-bold text-[#0e1f4d] transition hover:bg-slate-50 rounded-xl"
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-[0.92rem] font-bold">{g.title}</span>
                        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#e8f0ff] px-2 text-[0.72rem] font-semibold text-[#2f45d6]">
                          {count}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#3441d6] flex items-center gap-1">
                        <span>{isOpen ? 'Hide' : 'View items'}</span>
                        <span className={`text-[0.7rem] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>▼</span>
                      </span>
                    </button>

                    {/* Collapsible Dropdown Content Grid */}
                    {isOpen && (
                      <div className="border-t border-slate-100 p-4 pt-3 bg-slate-50/50 rounded-b-xl">
                        <ul className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                          {g.items.map((item, idx) => (
                            <li
                              key={`${item.name}-${idx}`}
                              title={item.description}
                              className={`flex items-center gap-2.5 rounded-lg border border-slate-200/90 bg-white p-2.5 text-xs font-medium text-[#0e1f4d] shadow-2xs transition hover:border-[#3441d6]/40 hover:shadow-xs ${
                                item.available === false ? 'opacity-50' : ''
                              }`}
                            >
                              <span
                                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs ${
                                  item.icon ? 'bg-[#e8f0ff]' : 'bg-[#ece8fb] text-[#5b3fc4]'
                                }`}
                              >
                                {item.icon ?? <IconCheck className="h-3.5 w-3.5" />}
                              </span>
                              <div className="min-w-0 leading-tight">
                                <span className="block truncate font-semibold">
                                  {item.available === false ? `No ${item.name}` : item.name}
                                </span>
                                {item.description && (
                                  <span className="block truncate text-[0.68rem] text-slate-500 font-normal">
                                    {item.description}
                                  </span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <p className="text-xs text-slate-500">
                  {total} facilities listed for this school. Please confirm details on a campus visit.
                </p>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="text-xs font-semibold text-[#3441d6] hover:underline"
                >
                  {allOpen ? 'Collapse All Categories' : 'Expand All Facilities'}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-5 text-[0.839rem] text-slate-500">The school has not listed its facilities yet.</p>
          )}
        </div>
      </Reveal>
    </section>
  )
}
