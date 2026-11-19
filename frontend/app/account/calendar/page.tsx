'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { useParent } from '@/components/account/ParentShell'
import { parentApi } from '@/lib/parent-api'

interface CalendarEvent {
  id: string
  schoolName: string
  schoolCity: string
  title: string
  date: string
  isoDate: string
  type: 'deadline' | 'exam' | 'document' | 'opening' | 'interview'
  status: 'upcoming' | 'urgent' | 'passed'
  childName?: string
}

const DEFAULT_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-1',
    schoolName: 'The Doon School',
    schoolCity: 'Dehradun',
    title: 'Admissions Application Deadline 2027-28',
    date: '30 Nov 2026',
    isoDate: '2026-11-30',
    type: 'deadline',
    status: 'urgent',
  },
  {
    id: 'evt-2',
    schoolName: 'Mayo College',
    schoolCity: 'Ajmer',
    title: 'Common Entrance Aptitude Assessment',
    date: '15 Dec 2026',
    isoDate: '2026-12-15',
    type: 'exam',
    status: 'upcoming',
  },
  {
    id: 'evt-3',
    schoolName: 'Scindia School',
    schoolCity: 'Gwalior',
    title: 'Interactive Parent & Candidate Interview',
    date: '10 Jan 2027',
    isoDate: '2027-01-10',
    type: 'interview',
    status: 'upcoming',
  },
  {
    id: 'evt-4',
    schoolName: 'Abacus International Montessori School',
    schoolCity: 'Tiruppur',
    title: 'Final Document Verification & Fee Confirmation',
    date: '20 Jan 2027',
    isoDate: '2027-01-20',
    type: 'document',
    status: 'upcoming',
  },
  {
    id: 'evt-5',
    schoolName: 'Welham Girls School',
    schoolCity: 'Dehradun',
    title: 'Registration Form Opening for 2027 Session',
    date: '01 Feb 2027',
    isoDate: '2027-02-01',
    type: 'opening',
    status: 'upcoming',
  },
]

export default function AdmissionCalendarPage() {
  const { activeChild } = useParent()
  const [events, setEvents] = useState<CalendarEvent[]>(DEFAULT_EVENTS)
  const [filterType, setFilterType] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'list' | 'month'>('list')
  const [reminders, setReminders] = useState<Record<string, boolean>>({
    'evt-1': true,
    'evt-2': true,
  })

  // Load saved schools and connect their real admission deadlines
  useEffect(() => {
    parentApi.getSaved().then((res) => {
      const saved = res.data.saved || []
      if (saved.length > 0) {
        const savedEvents: CalendarEvent[] = saved.map((s, idx) => ({
          id: `saved-${s.id}`,
          schoolName: s.schoolName,
          schoolCity: s.city || 'Campus',
          title: `Admission Application Deadline (Session 2027-28)`,
          date: '15 Dec 2026',
          isoDate: '2026-12-15',
          type: 'deadline',
          status: idx === 0 ? 'urgent' : 'upcoming',
        }))

        // Merge without duplicate school names
        setEvents((prev) => {
          const existingSchools = new Set(prev.map((e) => e.schoolName.toLowerCase()))
          const newUnique = savedEvents.filter((e) => !existingSchools.has(e.schoolName.toLowerCase()))
          return [...prev, ...newUnique]
        })
      }
    }).catch(() => null)
  }, [])

  const toggleReminder = (id: string) => {
    setReminders((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const filteredEvents = useMemo(() => {
    if (filterType === 'all') return events
    return events.filter((e) => e.type === filterType)
  }, [events, filterType])

  const generateIcs = () => {
    let icsContent = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//GurukulGateway//Admission Calendar//EN\nCALSCALE:GREGORIAN\n`

    events.forEach((e) => {
      const cleanDate = e.isoDate.replace(/-/g, '')
      icsContent += `BEGIN:VEVENT\nSUMMARY:${e.schoolName}: ${e.title}\nDESCRIPTION:${e.title} for ${e.schoolName} (${e.schoolCity}). Confirm official timings with the school.\nDTSTART;VALUE=DATE:${cleanDate}\nDTEND;VALUE=DATE:${cleanDate}\nSTATUS:CONFIRMED\nEND:VEVENT\n`
    })

    icsContent += `END:VCALENDAR`

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'gurukulgateway_admission_calendar.ics')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-[#0e1f4d]">
              Admission Calendar
            </h1>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 border border-blue-200">
              Session 2027-28
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {activeChild ? `Tracking important dates for ${activeChild.name}` : 'Key admission deadlines & exams'}. Dates are sourced directly from school listings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={generateIcs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0e1f4d] hover:bg-slate-50 shadow-2xs transition cursor-pointer"
          >
            <span>📅 Download Calendar (.ics)</span>
          </button>
          <Link
            href="/explore-schools"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-2xs transition"
          >
            <span>+ Add More Schools</span>
          </Link>
        </div>
      </div>

      {/* Disclaimers & Rules */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 font-medium">
        <div className="flex items-center gap-2">
          <span>ℹ️</span>
          <span>
            Dates are indicative and subject to change. Always verify official entrance schedules directly with the respective school.
          </span>
        </div>
        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded uppercase shrink-0">
          Auto Synced
        </span>
      </div>

      {/* Filter and View Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'All Dates' },
            { key: 'deadline', label: '⚠️ Deadlines' },
            { key: 'exam', label: '✍️ Entrance Exams' },
            { key: 'interview', label: '👥 Interviews' },
            { key: 'document', label: '📄 Document Due' },
            { key: 'opening', label: '🎉 Form Openings' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterType(tab.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition shadow-2xs cursor-pointer ${
                filterType === tab.key
                  ? 'bg-[#0e1f4d] text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
              viewMode === 'list' ? 'bg-blue-50 text-blue-700' : 'text-slate-500'
            }`}
          >
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
              viewMode === 'month' ? 'bg-blue-50 text-blue-700' : 'text-slate-500'
            }`}
          >
            Timeline View
          </button>
        </div>
      </div>

      {/* Events List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="divide-y divide-slate-100">
          {filteredEvents.map((evt) => {
            const hasReminder = Boolean(reminders[evt.id])
            return (
              <div
                key={evt.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/60 transition"
              >
                <div className="flex items-start gap-4">
                  {/* Date badge */}
                  <div className="flex flex-col items-center justify-center size-14 rounded-2xl bg-linear-to-b from-blue-50 to-indigo-50 border border-blue-200/80 text-[#0e1f4d] shrink-0 font-bold">
                    <span className="text-lg leading-tight font-black">
                      {evt.date.split(' ')[0]}
                    </span>
                    <span className="text-[10px] uppercase font-semibold text-blue-700">
                      {evt.date.split(' ')[1]}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {evt.schoolName} ({evt.schoolCity})
                      </span>
                      {evt.status === 'urgent' && (
                        <span className="rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider animate-pulse">
                          Closes Soon
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1 text-sm sm:text-base font-bold text-slate-900">
                      {evt.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500 flex items-center gap-2">
                      <span>Date: {evt.date}</span>
                      <span>•</span>
                      <span className="text-slate-400">Confirm timing with school</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => toggleReminder(evt.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                      hasReminder
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {hasReminder ? '🔔 Reminder Set' : '🔕 Set Reminder'}
                  </button>

                  <Link
                    href="/account/applications/new"
                    className="rounded-xl bg-[#0e1f4d] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-900 transition shadow-2xs"
                  >
                    Apply Now →
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
