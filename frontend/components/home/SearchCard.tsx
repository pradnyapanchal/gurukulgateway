'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState, type ChangeEvent } from 'react'
import { useSchools } from '@/components/schools/SchoolsContext'
import { SCHOOL_TYPES } from './data'
import { locationsByType } from './live'
import { Arrow, Pin, SearchIcon } from './Icons'
import Reveal from './Reveal'
import type { SchoolType } from './types'

const DEFAULT_HINT = 'Start by choosing Boarding, Day or Play School.'

function isSchoolType(value: string): value is SchoolType {
  return (SCHOOL_TYPES as readonly string[]).includes(value)
}

export default function SearchCard() {
  const [type, setType] = useState<SchoolType | ''>('')
  const [location, setLocation] = useState('')
  const [message, setMessage] = useState('')
  const router = useRouter()
  const listed = useSchools()
  const locationsOf = useMemo(() => locationsByType(listed), [listed])

  const locations = type ? locationsOf[type] : []

  const onTypeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value
    setType(isSchoolType(next) ? next : '')
    setLocation('') // locations depend on the type, so reset
    setMessage('')
  }

  const onSearch = () => {
    if (!type) {
      setMessage('Please choose a school type first.')
    } else if (!location) {
      setMessage('Please choose a location.')
    } else {
      setMessage(`Showing ${type}s in ${location}…`)
      // Open the results page with the chosen type and location.
      router.push(`/explore-schools?type=${encodeURIComponent(type)}&location=${encodeURIComponent(location)}`)
    }
  }

  return (
    <section id="search" className="relative z-10 -mt-[110px] pb-16">
      <div className="container-x">
        <Reveal variant="up">
        <div className="rounded-3xl bg-white p-4 shadow-[0_30px_70px_rgba(14,34,80,.22)] ring-1 ring-slate-900/5 transition duration-300 sm:p-6 md:rounded-[28px] md:p-9 md:hover:-translate-y-1">
          <div className="mb-4 md:hidden">
            <p className="text-[1.05rem] font-bold text-[#0e1f4d]">Find your school</p>
            <p className="mt-0.5 text-[0.8rem] text-slate-500">Just two quick steps</p>
          </div>
          <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center md:gap-2 md:rounded-2xl md:border md:border-slate-200 md:p-[10px]">
            <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 transition focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10 md:flex-1 md:gap-4 md:rounded-none md:border-0 md:bg-transparent md:px-5 md:py-2 md:focus-within:ring-0">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-brand md:size-auto md:bg-transparent"><SearchIcon className="h-5 w-5 md:h-6 md:w-6" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.66rem] font-bold uppercase tracking-wider text-brand md:text-[0.68rem]">1 · School Type</p>
                <select value={type} onChange={onTypeChange} className="mt-0.5 w-full min-w-0 cursor-pointer bg-transparent text-[1rem] font-semibold text-ink outline-hidden md:mt-0 md:text-lead">
                  <option value="">Choose school type</option>
                  {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </label>
            <div className="hidden h-12 w-px bg-slate-200 md:block" />
            <label className={`flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 transition focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10 md:flex-1 md:gap-4 md:rounded-none md:border-0 md:bg-transparent md:px-5 md:py-2 md:focus-within:ring-0 ${type ? 'bg-slate-50' : 'bg-slate-50/60'}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-brand md:hidden"><Pin className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.66rem] font-bold uppercase tracking-wider text-brand md:text-[0.68rem]">2 · Location</p>
                <select
                  disabled={!type}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-0.5 w-full min-w-0 cursor-pointer bg-transparent text-[1rem] font-medium text-slate-400 outline-hidden enabled:font-semibold enabled:text-ink md:mt-0 md:text-lead"
                >
                  <option value="">{type ? 'Choose location' : 'Select school type first'}</option>
                  {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </label>
            <button
              type="button"
              onClick={onSearch}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] btn-shine px-7 text-[1rem] font-bold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] md:h-auto md:w-auto md:rounded-xl md:py-3.5 md:text-[0.9375rem]"
            >
              <SearchIcon className="h-5 w-5" />
              Search Schools <Arrow />
            </button>
          </div>
          <p className="mt-4 text-center text-[0.8rem] text-slate-500 md:mt-5 md:px-2 md:text-left" aria-live="polite">{message || DEFAULT_HINT}</p>
        </div>
        </Reveal>
      </div>
    </section>
  )
}
