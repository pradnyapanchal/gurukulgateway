'use client'

import Link from 'next/link'
import { useState, useEffect, type CSSProperties } from 'react'
import Reveal from '@/components/home/Reveal'
import type { ListedSchool } from '@/components/schools/types'
import { ADMISSION_STEPS, admissionRows, ageCriteria, DOCUMENTS, SESSIONS } from './data'
import { IconCheck, IconDoc } from './ProfileIcons'
import { useToast } from './Toast'
import { PANEL, PanelHeading, SUBTITLE_TOP, WRAP } from './ui'
import { useAdmissionsModal } from './AdmissionsModalContext'
import { getSchoolClaimState } from '@/lib/claim-state'

const BORDER = ['#3441d6', '#f59e0b', '#14b8a6', '#8b5cf6', '#10b981'] as const
const TABLE_HEAD = 'bg-[#eaf1fe] text-[0.796rem] font-semibold uppercase tracking-wide text-slate-700'
const H3 = 'text-[1.092rem] font-bold text-[#0e1f4d]'

export default function AdmissionForm({ school, applicationFee }: Readonly<{ school: ListedSchool; applicationFee: string }>) {
  const say = useToast()
  const { openApply, openEnquiry } = useAdmissionsModal()
  const [session, setSession] = useState<(typeof SESSIONS)[number]>('2027-2028')
  // Rows only animate after the visitor switches session, so the first load stays calm.
  const [switched, setSwitched] = useState(false)
  const rows = admissionRows(school, session)
  const age = ageCriteria(school)

  // Load important dates added by School Owner or verified milestones
  const [importantDates, setImportantDates] = useState<
    Array<{
      id: string
      title: string
      date: string
      category: string
      status: string
      notes?: string | undefined
    }>
  >(() => [
    {
      id: 'dt-1',
      title: `Admissions Application Deadline (${school.session})`,
      date: '30 Nov 2026',
      category: 'deadline',
      status: 'closing_soon',
      notes: 'Online submissions close at 11:59 PM IST.',
    },
    {
      id: 'dt-2',
      title: 'Common Entrance Aptitude Assessment',
      date: '15 Dec 2026',
      category: 'exam',
      status: 'upcoming',
      notes: 'Admit cards will be emailed 7 days prior.',
    },
    {
      id: 'dt-3',
      title: 'Interactive Parent & Candidate Interview',
      date: '10 Jan 2027',
      category: 'interview',
      status: 'upcoming',
      notes: 'Interaction with Head of Institution & Dean of Boarding.',
    },
  ])

  useEffect(() => {
    const loadOwnerDates = () => {
      try {
        const saved = localStorage.getItem(`school_dates_${school.id}`)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setImportantDates(parsed)
            return
          }
        }
      } catch {}
    }

    loadOwnerDates()
    window.addEventListener('gurukul_school_dates_changed', loadOwnerDates)
    return () => {
      window.removeEventListener('gurukul_school_dates_changed', loadOwnerDates)
    }
  }, [school.id])

  const [syncedNotice, setSyncedNotice] = useState(false)

  const handleSyncCalendar = () => {
    try {
      const existing = JSON.parse(localStorage.getItem('gurukul_parent_calendar_events') || '[]')
      const newItems = importantDates.map((item) => ({
        id: `sync-${school.id}-${item.id}`,
        schoolName: school.name,
        schoolCity: school.city,
        title: `${item.title} - ${school.name}`,
        date: item.date,
        isoDate: new Date().toISOString().split('T')[0],
        type: item.status === 'closing_soon' ? 'deadline' : 'opening',
        status: item.status === 'closing_soon' ? 'urgent' : 'upcoming',
      }))
      const combined = [...newItems, ...existing.filter((x: any) => !String(x.id).startsWith(`sync-${school.id}-`))]
      localStorage.setItem('gurukul_parent_calendar_events', JSON.stringify(combined))
      setSyncedNotice(true)
      setTimeout(() => setSyncedNotice(false), 4000)
    } catch {}
  }

  const facts: readonly [label: string, value: string][] = [
    ['Session', school.session.replace('-', '–')],
    ['Status', school.admissionsOpen ? 'Admissions Open' : 'Admissions Closed'],
    ['Application fee', applicationFee],
    ['Classes', school.classes],
    ['How to apply', 'Via the school'],
  ]

  return (
    <section id="admissions" className={`${WRAP} scroll-mt-[3.9rem] pt-[1.4rem]`}>
      <Reveal>
        <div className={PANEL}>
          <PanelHeading icon={<IconDoc className="h-5 w-5" />} title="Fill Admission Form" tint="#dcf5ee" color="#0f9d7a" />
          <p className={SUBTITLE_TOP}>Dates, eligibility and the documents you will usually need to apply.</p>
          {school.admissionsOpen && (
            <button
              type="button"
              onClick={openApply}
              className="mt-3 inline-flex rounded-full bg-[#2b4fd8] px-5 py-2.5 text-[0.87rem] font-semibold text-white transition hover:brightness-110 active:scale-95 cursor-pointer shadow-sm"
            >
              Apply online
            </button>
          )}

          {/* Important Dates & Deadlines Section (Positioned at Top of Admissions) */}
          {importantDates.length > 0 && (
            <div className="mt-5 rounded-2xl border border-blue-200/90 bg-linear-to-b from-blue-50/50 via-white to-white p-4 sm:p-5 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-100">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-sm text-white shadow-xs">
                    📅
                  </span>
                  <div>
                    <h3 className="text-[0.96rem] font-bold text-[#0e1f4d]">
                      Important Dates &amp; Admission Deadlines
                    </h3>
                    <p className="text-[0.74rem] text-slate-500">
                      Official milestones updated directly by {school.name} admissions department
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncCalendar}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
                  >
                    <span>{syncedNotice ? '✓ Synced to Calendar!' : '📅 Sync with My Calendar'}</span>
                  </button>
                  <Link
                    href="/account/calendar"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#3441d6] hover:underline"
                  >
                    <span>Open ↗</span>
                  </Link>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {importantDates.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:border-blue-300 hover:shadow-xs"
                  >
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-blue-50/80 border border-blue-100 text-blue-900 font-bold">
                      <span className="text-[9.5px] uppercase tracking-wide text-blue-600 leading-tight">
                        {item.date.split(' ')[1] || 'DATE'}
                      </span>
                      <span className="text-sm leading-tight font-extrabold text-[#0e1f4d]">
                        {item.date.split(' ')[0] || '1'}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`rounded-full px-2 py-0.2 text-[9.5px] font-bold ${
                            item.status === 'closing_soon'
                              ? 'bg-amber-100 text-amber-900'
                              : item.status === 'open'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-blue-100 text-blue-900'
                          }`}
                        >
                          {item.status === 'closing_soon'
                            ? 'Closes Soon'
                            : item.status === 'open'
                              ? 'Open'
                              : 'Upcoming'}
                        </span>
                      </div>

                      <h4 className="text-[0.84rem] font-bold text-[#0e1f4d] leading-snug line-clamp-2">
                        {item.title}
                      </h4>

                      {item.notes && (
                        <p className="text-[0.72rem] text-slate-500 line-clamp-2 leading-tight">
                          {item.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {facts.map(([label, value], i) => (
              <Reveal key={label} delay={i * 70}>
                <div className="h-full rounded-lg border border-slate-200 border-l-[3px] bg-white px-4 py-3 transition duration-200 hover:shadow-md" style={{ borderLeftColor: BORDER[i] ?? '#3441d6' }}>
                  <dt className="text-[0.796rem] text-slate-500">{label}</dt>
                  <dd className="mt-0.5 text-[0.989rem] font-bold text-[#0e1f4d]">{value}</dd>
                </div>
              </Reveal>
            ))}
          </dl>

          <div className="mt-6 flex gap-3" role="tablist" aria-label="Session">
            {SESSIONS.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={session === s}
                onClick={() => { setSession(s); setSwitched(true) }}
                className={`rounded-lg border px-5 py-2.5 text-[0.87rem] font-medium transition duration-200 active:scale-95 ${
                  session === s ? 'border-[#3441d6] bg-[#eef0ff] text-[#3441d6]' : 'border-slate-200 bg-white text-slate-600 hover:border-[#3441d6]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <div className="max-h-[29.5rem] overflow-y-auto [scrollbar-width:thin]">
              <table className="w-full min-w-[46rem] border-collapse text-left">
                <thead className={`sticky top-0 z-10 ${TABLE_HEAD}`}>
                  <tr>
                    {['Class', 'Session', 'Apply by', 'Status', 'Fee'].map((h) => <th key={h} scope="col" className="px-[1.1rem] py-3.5">{h}</th>)}
                    <th scope="col" className="px-[1.1rem] py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody key={session}>
                  {rows.map((r, i) => (
                    <tr key={r.cls} className={`border-t border-slate-200 transition-colors hover:bg-[#fafbff] ${switched ? 'anim-row' : ''}`} style={{ '--row-delay': `${Math.min(i, 10) * 45}ms` } as CSSProperties}>
                      <th scope="row" className="px-[1.1rem] py-4 text-[0.949rem] font-bold text-[#0e1f4d]">{r.cls}</th>
                      <td className="px-[1.1rem] py-4 text-[0.949rem] text-slate-700">{r.session}</td>
                      <td className="px-[1.1rem] py-4 text-[0.949rem] text-slate-500">{r.applyBy}</td>
                      <td className="px-[1.1rem] py-4">
                        <span className={`inline-block rounded-full border px-3 py-1 text-[0.83rem] font-semibold ${r.open ? 'border-[#f3d48a] bg-[#fdf1d2] text-[#8a5a05]' : 'border-slate-200 bg-slate-100 text-slate-500'}`}>
                          {r.open ? 'Admissions Open' : 'Admissions Closed'}
                        </span>
                      </td>
                      <td className="px-[1.1rem] py-4 text-[0.949rem] text-slate-700">{r.fee}</td>
                      <td className="px-[1.1rem] py-4">
                        <div className="flex justify-end gap-2.5">
                          <button type="button" onClick={() => say(`We'll notify you about ${r.cls} (${r.session})`)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-[0.839rem] font-semibold text-[#3441d6] transition duration-200 hover:border-[#3441d6] hover:bg-[#f3f5ff] active:scale-95">
                            Notify me
                          </button>
                          {r.open && (
                            <button
                              type="button"
                              onClick={() => openEnquiry?.(r.cls)}
                              className="btn-shine rounded-lg bg-[#3441d6] px-4 py-2 text-[0.839rem] font-semibold text-white transition duration-200 hover:bg-[#2a35b8] hover:shadow-lg hover:shadow-indigo-600/25 active:scale-95"
                            >
                              Enquire
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Age criteria */}
          <Reveal className="mt-10">
            <h3 className={H3}>Age criteria</h3>
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <thead className={TABLE_HEAD}>
                  <tr>{['Class', 'Minimum age', 'Age counted as on'].map((h) => <th key={h} scope="col" className="px-[1.1rem] py-3.5">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {age.rows.map((r) => (
                    <tr key={r.cls} className="border-t border-slate-200 transition-colors hover:bg-[#fafbff]">
                      <th scope="row" className="w-[34%] px-[1.1rem] py-3 text-[0.91rem] font-bold text-[#0e1f4d]">{r.cls}</th>
                      <td className="w-[33%] px-[1.1rem] py-3 text-[0.91rem] text-slate-700">{r.minAge}</td>
                      <td className="px-[1.1rem] py-3 text-[0.91rem] text-slate-700">{r.asOn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[0.83rem] text-slate-500">Age is counted as on 31 March of the admission year (DoE rule).</p>
          </Reveal>

          {/* Admission process */}
          <div className="mt-9">
            <Reveal><h3 className={H3}>Admission process</h3></Reveal>
            <ol className="mt-4 grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
              {ADMISSION_STEPS.map((text, i) => (
                <li key={text} className="contents">
                  <Reveal delay={i * 130} className="h-full">
                    <div className="flex h-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-[0_3px_12px_rgba(52,65,214,.06)] transition duration-300 hover:border-[#3441d6]/40 hover:shadow-[0_10px_24px_rgba(52,65,214,.14)]">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#2f45d6] text-[0.87rem] font-bold text-white">{i + 1}</span>
                      <p className="text-[0.839rem] leading-snug text-slate-700">{text}</p>
                    </div>
                  </Reveal>
                  {i < ADMISSION_STEPS.length - 1 && <span aria-hidden="true" className="hidden self-center border-t-2 border-dotted border-[#9db3ff] xl:block xl:w-4" />}
                </li>
              ))}
            </ol>
          </div>

          {/* Documents */}
          <div className="mt-9">
            <Reveal className="flex flex-wrap items-center gap-3">
              <h3 className={H3}>Documents required</h3>
              <span className="rounded-full bg-[#e8f0ff] px-3 py-1 text-[0.83rem] font-semibold text-[#2f45d6]">
                {DOCUMENTS.required.length} required · {DOCUMENTS.optional.length} optional
              </span>
            </Reveal>
            <ul className="mt-4 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {[...DOCUMENTS.required.map((d) => ({ ...d, req: true })), ...DOCUMENTS.optional.map((d) => ({ ...d, req: false }))].map((d, i) => (
                <Reveal as="li" key={d.name} delay={(i % 4) * 90} variant="zoom">
                  <div className="flex h-full items-center gap-3.5 rounded-xl border border-slate-200 border-l-[3px] bg-white px-4 py-3.5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ borderLeftColor: d.req ? '#17a673' : '#f59e0b' }}>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${d.req ? 'bg-[#d9f3e8] text-[#1a9a6c]' : 'bg-[#fdf1d2] text-[#c9871a]'}`}><IconCheck className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1 text-[0.886rem] font-medium text-[#0e1f4d]">{d.name}</span>
                    {d.tag && <span className="shrink-0 rounded-full bg-[#fdf1d2] px-2.5 py-0.5 text-[0.74rem] font-semibold text-[#9a5b07]">{d.tag}</span>}
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>

          {/* School Authority Claim Bar */}
          {getSchoolClaimState(school) === 'unclaimed' && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200/70 bg-[#f8faff] px-4 py-3">
              <p className="text-[0.804rem] text-slate-600">
                <span className="font-semibold text-[#0e1f4d]">School Administrator?</span> Keep your admission deadlines and seat availability up to date on GurukulGateway.
              </p>
              <Link
                href={`/school/register?claim=1&schoolId=${encodeURIComponent(school.id)}&name=${encodeURIComponent(school.name)}&city=${encodeURIComponent(school.city)}&board=${encodeURIComponent(school.boards?.[0] ?? '')}&phone=${encodeURIComponent(school.phone ?? '')}`}
                className="text-[0.804rem] font-semibold text-blue-600 hover:text-blue-800 underline"
              >
                Claim this school profile →
              </Link>
            </div>
          )}
        </div>
      </Reveal>
    </section>
  )
}
