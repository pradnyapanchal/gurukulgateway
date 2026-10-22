'use client'

import { useState, type ReactNode } from 'react'
import { countFee, countOptions, FEE_BUCKETS, GROUPS, RATING_OPTIONS, type FilterState, type GroupDef } from './filters'
import { useSchools } from './SchoolsContext'

const COLLAPSED_ROWS = 8

interface Props {
  state: FilterState
  onToggleOption: (groupId: string, value: string) => void
  onChange: (patch: Partial<FilterState>) => void
  onReset: () => void
}

function Accordion({ title, open, onToggle, children }: Readonly<{ title: string; open: boolean; onToggle: () => void; children: ReactNode }>) {
  return (
    <section className="border-b border-slate-200 py-4 last:border-b-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center justify-between text-left text-[0.874rem] font-semibold text-[#0e1f4d]">
        {title}
        <span className="text-[1.032rem] font-normal leading-none text-slate-500" aria-hidden="true">{open ? '–' : '+'}</span>
      </button>
      {open && <div className="mt-3">{children}</div>}
    </section>
  )
}

function Count({ n }: Readonly<{ n: number }>) {
  return <span className="ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-[0.78rem] tabular-nums text-slate-500">{n}</span>
}

const BOX = 'h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-[#3441d6] disabled:cursor-not-allowed'

function CheckGroup({ group, state, onToggleOption }: Readonly<{ group: GroupDef; state: FilterState; onToggleOption: Props['onToggleOption'] }>) {
  const SCHOOLS = useSchools()
  const [open, setOpen] = useState(group.open)
  const [all, setAll] = useState(false)
  const options = countOptions(SCHOOLS, group)
  if (options.length === 0) return null
  const chosen = state.groups[group.id] ?? []
  const shown = all ? options : options.slice(0, COLLAPSED_ROWS)
  return (
    <Accordion title={group.title} open={open} onToggle={() => setOpen((o) => !o)}>
      <ul className="space-y-3">
        {shown.map(([value, count]) => (
          <li key={value}>
            <label className="flex cursor-pointer items-center gap-3 text-[0.846rem] text-slate-700">
              <input type="checkbox" className={BOX} checked={chosen.includes(value)} onChange={() => onToggleOption(group.id, value)} />
              <span className="min-w-0">{value}</span>
              <Count n={count} />
            </label>
          </li>
        ))}
      </ul>
      {options.length > COLLAPSED_ROWS && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-3 text-[0.81rem] font-semibold text-[#3441d6] hover:underline">
          {all ? 'Show less' : `+ ${options.length - COLLAPSED_ROWS} more`}
        </button>
      )}
    </Accordion>
  )
}

/** The filter panel. On large screens it sticks below the header and scrolls on its own. */
export default function FilterSidebar({ state, onToggleOption, onChange, onReset }: Readonly<Props>) {
  const SCHOOLS = useSchools()
  const [feeOpen, setFeeOpen] = useState(true)
  const [ratingOpen, setRatingOpen] = useState(false)
  const flag = (key: 'international' | 'partner', label: string, count: number) => (
    <label className="flex cursor-pointer items-center gap-3 text-[0.846rem] text-slate-700">
      <input type="checkbox" className={BOX} checked={state[key]} onChange={(e) => onChange({ [key]: e.target.checked })} />
      {label}
      <Count n={count} />
    </label>
  )

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_18px_rgba(14,34,80,.04)] lg:p-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <h2 className="font-sans text-[0.946rem] font-bold text-[#0e1f4d]">Filters</h2>
        <button type="button" onClick={onReset} className="text-[0.828rem] font-semibold text-[#3441d6] hover:underline">Reset all</button>
      </div>

      <div className="space-y-3 border-b border-slate-200 py-4">
        {flag('international', 'International Schools', SCHOOLS.filter((s) => s.international).length)}
        {flag('partner', 'Application Partner', SCHOOLS.filter((s) => s.partner).length)}
      </div>

      {GROUPS.filter((g) => g.id === 'state' || g.id === 'area' || g.id === 'city').map((g) => (
        <CheckGroup key={g.id} group={g} state={state} onToggleOption={onToggleOption} />
      ))}

      <Accordion title="Monthly Fees" open={feeOpen} onToggle={() => setFeeOpen((o) => !o)}>
        <ul className="space-y-3">
          {FEE_BUCKETS.map((b) => {
            const n = countFee(SCHOOLS, b.min, b.max)
            return (
              <li key={b.key}>
                <label className={`flex items-center gap-3 text-[0.846rem] ${n === 0 ? 'text-slate-400' : 'cursor-pointer text-slate-700'}`}>
                  <input type="radio" name="fee" className={BOX} disabled={n === 0} checked={state.feeBucket === b.key} onChange={() => onChange({ feeBucket: b.key, feeFrom: '', feeTo: '' })} />
                  {b.label}
                  <Count n={n} />
                </label>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 flex items-center gap-2.5">
          <input inputMode="numeric" aria-label="Fee from" placeholder="From" value={state.feeFrom} onChange={(e) => onChange({ feeFrom: e.target.value.replace(/\D/g, ''), feeBucket: null })} className="h-11 w-full min-w-0 rounded-lg border border-slate-200 px-3 text-[0.828rem] outline-hidden focus:border-[#3441d6]" />
          <span className="text-slate-500">to</span>
          <input inputMode="numeric" aria-label="Fee to" placeholder="To" value={state.feeTo} onChange={(e) => onChange({ feeTo: e.target.value.replace(/\D/g, ''), feeBucket: null })} className="h-11 w-full min-w-0 rounded-lg border border-slate-200 px-3 text-[0.828rem] outline-hidden focus:border-[#3441d6]" />
        </div>
      </Accordion>

      {GROUPS.filter((g) => !['state', 'area', 'city'].includes(g.id)).map((g) => (
        <CheckGroup key={g.id} group={g} state={state} onToggleOption={onToggleOption} />
      ))}

      <Accordion title="Rating" open={ratingOpen} onToggle={() => setRatingOpen((o) => !o)}>
        <ul className="space-y-3">
          {RATING_OPTIONS.map((r) => (
            <li key={r.value}>
              <label className="flex cursor-pointer items-center gap-3 text-[0.846rem] text-slate-700">
                <input type="radio" name="rating" className={BOX} checked={state.minRating === r.value} onChange={() => onChange({ minRating: r.value })} />
                {r.label}
                <Count n={SCHOOLS.filter((s) => s.rating >= r.value).length} />
              </label>
            </li>
          ))}
        </ul>
      </Accordion>
    </div>
  )
}
