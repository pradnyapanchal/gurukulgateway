'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { fetchSuggest, type PlaceKind, type SuggestData, type SuggestPlace, type SuggestSchool } from '@/lib/search'

/** What the visitor chose. The parent decides where it goes (home page opens the results page, results page updates its filters). */
export type SearchPick =
  | { type: 'school'; slug: string }
  | { type: 'place'; params: Record<string, string>; label: string }
  | { type: 'text'; q: string }

interface Props {
  variant?: 'hero' | 'listing' | 'pill'
  initialValue?: string
  placeholder?: string
  onPick: (pick: SearchPick) => void
  allowEmptySubmit?: boolean
  schoolTypeSlot?: ReactNode
  /** Small chips shown under the box on the hero (school type etc.). */
  children?: ReactNode
}

const RECENT_KEY = 'gg-recent-searches'
const MAX_RECENT = 5
const MIN_CHARS = 2

type Row =
  | { id: string; group: string; kind: 'school'; school: SuggestSchool }
  | { id: string; group: string; kind: 'place'; place: SuggestPlace }
  | { id: string; group: string; kind: 'fix'; text: string }
  | { id: string; group: string; kind: 'recent'; text: string }
  | { id: string; group: string; kind: 'all'; text: string }

const PLACE_LABEL: Record<PlaceKind, string> = { locality: 'Locality', city: 'City', state: 'State', board: 'Board', type: 'School type' }

function Icon({ name, className = 'h-4 w-4' }: Readonly<{ name: 'school' | 'pin' | 'city' | 'state' | 'board' | 'type' | 'clock' | 'search' | 'sparkle' | 'x'; className?: string }>) {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (name) {
    case 'school': return <svg {...common}><path d="m3 9 9-5 9 5-9 5-9-5Z" /><path d="M7 11.5V16c0 1.2 2.2 2.5 5 2.5s5-1.300 5-2.500v-4.500" /></svg>
    case 'pin': return <svg {...common}><path d="M12 21s-7-6.100-7-11a7 7 0 1 1 14 0c0 4.900-7 11-7 11Z" /><circle cx="12" cy="10" r="2.500" /></svg>
    case 'city': return <svg {...common}><path d="M4 21V9l6-3v15M10 21V4l10 4v13M2 21h20M13 11h4M13 15h4" /></svg>
    case 'state': return <svg {...common}><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z" /><path d="M9 4v14M15 6v14" /></svg>
    case 'board': return <svg {...common}><path d="M12 3 4 6v6c0 4.400 3.400 7.600 8 9 4.600-1.400 8-4.600 8-9V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></svg>
    case 'type': return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 9h8M8 13h8M8 17h4" /></svg>
    case 'clock': return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
    case 'search': return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.500-3.500" /></svg>
    case 'sparkle': return <svg {...common}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500 18 18M18 6l-2.500 2.500M8.500 15.500 6 18" /></svg>
    default: return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>
  }
}

const KIND_ICON: Record<PlaceKind, 'pin' | 'city' | 'state' | 'board' | 'type'> = { locality: 'pin', city: 'city', state: 'state', board: 'board', type: 'type' }

/** Bold the letters that were typed (only for English input; other scripts and corrected spellings are shown as they are). */
function Highlight({ text, query }: Readonly<{ text: string; query: string }>) {
  const words = query.trim().split(/\s+/).filter((w) => w.length > 1 && /^[A-Za-z0-9]+$/.test(w))
  if (words.length === 0) return <>{text}</>
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'ig')
  return <>{text.split(re).map((part, i) => (i % 2 === 1 ? <mark key={i} className="rounded-xs bg-transparent font-bold text-[#1d3fc1]">{part}</mark> : <span key={i}>{part}</span>))}</>
}

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

function saveRecent(text: string) {
  try {
    const next = [text, ...readRecent().filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, MAX_RECENT)
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    /* private mode: recent searches are optional */
  }
}

export default function SmartSearch({ variant = 'hero', initialValue = '', placeholder, onPick, allowEmptySubmit, schoolTypeSlot, children }: Readonly<Props>) {
  const [value, setValue] = useState(initialValue)
  const [open, setOpen] = useState(false)
  const [emptyWarning, setEmptyWarning] = useState(false)
  const [data, setData] = useState<SuggestData | null>(null)
  const [popular, setPopular] = useState<SuggestData['popular'] | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(-1)
  const [recent, setRecent] = useState<string[]>([])
  const composing = useRef(false)
  const wrap = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()

  // The results page can change the text from outside (a filter chip, Back button).
  useEffect(() => { setValue(initialValue) }, [initialValue])

  useEffect(() => { setRecent(readRecent()) }, [open])

  // Ask the backend, 200 ms after the visitor stops typing. A new keystroke cancels the previous request.
  const text = value.trim()
  const [typed, setTyped] = useState(text)
  useEffect(() => {
    if (composing.current) return undefined
    const t = window.setTimeout(() => setTyped(text), 200)
    return () => window.clearTimeout(t)
  }, [text])

  useEffect(() => {
    if (!open) return undefined
    const ctrl = new AbortController()
    setLoading(true)
    setFailed(false)
    fetchSuggest(typed.length >= MIN_CHARS ? typed : '', ctrl.signal)
      .then((d) => {
        if (typed.length >= MIN_CHARS) setData(d)
        else { setData(null); setPopular(d.popular ?? null) }
        setLoading(false)
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name === 'AbortError') return
        setFailed(true)
        setLoading(false)
      })
    return () => ctrl.abort()
  }, [typed, open])

  // Close when clicking elsewhere.
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const searching = text.length >= MIN_CHARS
  const fresh = searching && typed === text ? data : null

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    if (!searching) {
      recent.forEach((r, i) => out.push({ id: `r${i}`, group: 'Recent searches', kind: 'recent', text: r }))
      return out
    }
    if (!data) return out
    if (data.didYouMean) out.push({ id: 'fix', group: '', kind: 'fix', text: data.didYouMean })
    data.groups.schools.forEach((s) => out.push({ id: `s${s.id}`, group: 'Schools', kind: 'school', school: s }))
    const places: [string, SuggestPlace[]][] = [['Localities', data.groups.localities], ['Cities', data.groups.cities], ['States', data.groups.states], ['Boards', data.groups.boards], ['School types', data.groups.types]]
    for (const [group, list] of places) list.forEach((p, i) => out.push({ id: `${p.kind}${group}${i}`, group, kind: 'place', place: p }))
    out.push({ id: 'all', group: '', kind: 'all', text })
    return out
  }, [searching, data, recent, text])

  useEffect(() => { setActive(-1) }, [rows.length, typed])

  const finish = useCallback((pick: SearchPick, remember?: string) => {
    if (remember) saveRecent(remember)
    setOpen(false)
    input.current?.blur()
    onPick(pick)
  }, [onPick])

  const choose = (row: Row) => {
    switch (row.kind) {
      case 'school': setValue(row.school.name); finish({ type: 'school', slug: row.school.slug }, row.school.name); break
      case 'place': setValue(row.place.label); finish({ type: 'place', params: row.place.params, label: row.place.label }, row.place.label); break
      case 'fix': setValue(row.text); finish({ type: 'text', q: row.text }, row.text); break
      case 'recent': setValue(row.text); finish({ type: 'text', q: row.text }); break
      default: finish({ type: 'text', q: row.text }, row.text)
    }
  }

  const submit = () => {
    if (active >= 0 && rows[active]) return choose(rows[active])
    if (text) {
      setEmptyWarning(false)
      finish({ type: 'text', q: text }, text)
    } else if (allowEmptySubmit) {
      setEmptyWarning(false)
      finish({ type: 'text', q: '' }, '')
    } else {
      setEmptyWarning(true)
      setOpen(true)
      input.current?.focus()
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (rows.length ? (a + 1) % rows.length : -1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (rows.length ? (a <= 0 ? rows.length - 1 : a - 1) : -1)) }
    else if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'Enter' && !composing.current) { e.preventDefault(); submit() }
  }

  useEffect(() => {
    if (active < 0) return
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  const hero = variant === 'hero'
  const isPill = variant === 'pill'
  const detected = data?.detected
  const nonEnglish = !!detected && detected.script !== 'Latin'
  const showPanel = open && (searching || recent.length > 0 || !!popular)
  let lastGroup = ''

  return (
    <div ref={wrap} className="relative w-full">
      {isPill ? (
        <div
          className={`flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 rounded-3xl sm:rounded-full bg-white p-2 sm:p-2.5 pl-3 sm:pl-4 transition duration-200 shadow-[0_20px_50px_rgba(6,18,59,0.22)] border border-slate-100 ring-2 ring-white/20 hover:shadow-[0_24px_60px_rgba(6,18,59,0.30)] ${
            open ? 'border-[#2563eb] ring-4 ring-[#2563eb]/15' : ''
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {/* Left circular blue search icon button */}
            <span className="grid size-9 sm:size-11 shrink-0 place-items-center rounded-full bg-[#2563eb] text-white shadow-xs">
              <Icon name="search" className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-white" />
            </span>

            {/* Search input field */}
            <input
              ref={input}
              value={value}
              onChange={(e) => { setValue(e.target.value); setEmptyWarning(false); setOpen(true) }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              onCompositionStart={() => { composing.current = true }}
              onCompositionEnd={(e) => { composing.current = false; setTyped(e.currentTarget.value.trim()) }}
              role="combobox"
              aria-expanded={showPanel}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
              aria-label="Search schools by name, locality, city or state"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder={placeholder ?? 'Search schools, cities or states'}
              className="min-w-0 flex-1 bg-transparent font-medium text-[#0e1f4d] outline-hidden placeholder:font-normal placeholder:text-slate-400 h-9 sm:h-11 text-[13px] sm:text-sm md:text-[0.98rem]"
            />

            {nonEnglish && fresh && (
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[0.7rem] font-semibold text-indigo-700 md:inline-flex" title="Detected automatically">
                <Icon name="sparkle" className="h-3 w-3" />{detected.language}
              </span>
            )}

            {value && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => { setValue(''); setData(null); setTyped(''); input.current?.focus() }}
                className="grid size-7 sm:size-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <Icon name="x" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex basis-full sm:basis-auto items-center justify-between sm:justify-end gap-2 pt-1.5 sm:pt-0 border-t border-slate-100 sm:border-t-0 shrink-0">
            {/* Vertical divider */}
            {schoolTypeSlot && (
              <div className="hidden sm:block h-8 w-[1px] bg-slate-200 shrink-0 mx-0.5" />
            )}

            {/* School type slot */}
            {schoolTypeSlot}

            {/* Royal blue pill search button with circular white arrow icon */}
            <button
              type="button"
              onClick={submit}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] hover:from-[#1d4ed8] hover:to-[#1e40af] px-4 sm:px-6 h-9 sm:h-11 font-bold text-white shadow-md transition-all duration-150 active:scale-[0.97] cursor-pointer text-xs sm:text-sm"
            >
              <span>Search</span>
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[#2563eb] text-xs font-black shadow-xs">
                →
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className={`flex items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl border bg-white transition duration-200 ${open ? 'border-[#0e1f4d] ring-3 ring-[#0e1f4d]/10' : 'border-slate-200/90 hover:border-slate-300 shadow-xs'} ${hero ? 'p-1.5 sm:p-2 shadow-[0_4px_20px_rgba(14,34,80,.06)]' : 'p-1.5'}`}>
          <span className={`grid shrink-0 place-items-center text-slate-400 ${hero ? 'size-9 sm:size-11' : 'size-8 sm:size-10'}`}><Icon name="search" className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-[#0e1f4d]/70" /></span>
          <input
            ref={input}
            value={value}
            onChange={(e) => { setValue(e.target.value); setEmptyWarning(false); setOpen(true) }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            onCompositionStart={() => { composing.current = true }}
            onCompositionEnd={(e) => { composing.current = false; setTyped(e.currentTarget.value.trim()) }}
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            aria-label="Search schools by name, locality, city or state"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder={placeholder ?? 'Search school, locality, city or state - in any language'}
            className={`min-w-0 flex-1 bg-transparent font-medium text-[#0e1f4d] outline-hidden placeholder:font-normal placeholder:text-slate-400 ${hero ? 'h-9 sm:h-11 text-xs sm:text-sm md:text-[0.98rem]' : 'h-8 sm:h-10 text-xs sm:text-sm'}`}
          />
          {nonEnglish && fresh && (
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[0.7rem] font-semibold text-indigo-700 sm:inline-flex" title="Detected automatically">
              <Icon name="sparkle" className="h-3 w-3" />{detected.language}
            </span>
          )}
          {value && (
            <button type="button" aria-label="Clear search" onClick={() => { setValue(''); setData(null); setTyped(''); input.current?.focus() }} className="grid size-7 sm:size-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <Icon name="x" className="h-3.5 w-3.5" />
            </button>
          )}
          <button type="button" onClick={submit} className={`flex shrink-0 items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl bg-[#0e1f4d] font-semibold text-white shadow-xs transition duration-150 hover:bg-[#1a3880] active:scale-[0.98] ${hero ? 'h-9 sm:h-11 px-3.5 sm:px-6 text-xs sm:text-sm' : 'h-8 sm:h-10 px-3 sm:px-4 text-xs sm:text-[0.84rem]'}`}>
            <Icon name="search" className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span>Search</span>
          </button>
        </div>
      )}

      {children}

      {showPanel && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(70vh,520px)] animate-dropdown overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-[0_24px_60px_rgba(14,34,80,.20)]">
          {emptyWarning && !text && (
            <div className="m-1.5 rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-900 flex items-center gap-2 shadow-xs">
              <span className="font-bold text-amber-700">⚠️ Please type something:</span>
              <span>Enter a school name, city, locality, or board to search.</span>
            </div>
          )}
          {searching && fresh && (nonEnglish || fresh.interpreted) && fresh.interpreted && (
            <p className="px-3 pb-1 pt-2 text-[0.78rem] text-slate-500">
              Understood as <b className="text-[#0e1f4d]">{fresh.interpreted}</b>{nonEnglish ? <> ({detected?.language})</> : null}
            </p>
          )}

          <ul id={listId} role="listbox" aria-label="Search suggestions">
            {rows.map((row, i) => {
              const header = row.group && row.group !== lastGroup ? row.group : ''
              if (row.group) lastGroup = row.group
              const isActive = i === active
              return (
                <li key={row.id} role="presentation">
                  {header && <p className="px-3 pb-1 pt-3 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-400">{header}</p>}
                  <div
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={isActive}
                    tabIndex={-1}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(row)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${isActive ? 'bg-[#eef3ff]' : 'hover:bg-slate-50'}`}
                  >
                    <RowBody row={row} query={text} />
                  </div>
                </li>
              )
            })}
          </ul>

          {searching && !fresh && !failed && loading && rows.length === 0 && (
            <div className="space-y-2 p-3" aria-hidden="true">{[0, 1, 2].map((k) => <div key={k} className="h-9 animate-pulse rounded-lg bg-slate-100" />)}</div>
          )}
          {failed && <p className="px-3 py-4 text-[0.84rem] text-slate-500">Suggestions are not available right now. Press Enter to search anyway.</p>}
          {searching && fresh && fresh.total === 0 && !failed && (
            <div className="px-3 py-5 text-center">
              <p className="text-[0.92rem] font-semibold text-[#0e1f4d]">No close match for “{text}”</p>
              <p className="mt-1 text-[0.82rem] text-slate-500">Check the spelling, or try the locality, city or state. You can also type in Hindi, Marathi, Tamil, Telugu, Kannada, Bengali, Gujarati, Punjabi, Malayalam or Odia.</p>
            </div>
          )}

          {!searching && popular && (
            <div className="px-3 pb-2 pt-2">
              {rows.length > 0 && <div className="mb-2 flex items-center justify-between"><span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-400">Recent</span><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { try { window.localStorage.removeItem(RECENT_KEY) } catch { /* ignore */ } setRecent([]) }} className="text-[0.72rem] font-semibold text-brand hover:underline">Clear</button></div>}
              <p className="mb-2 mt-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-400">Popular cities</p>
              <div className="flex flex-wrap gap-2">
                {popular.cities.map((c) => (
                  <button key={c.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setValue(c.label); finish({ type: 'place', params: c.params, label: c.label }, c.label) }} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[0.82rem] font-medium text-[#0e1f4d] transition hover:border-brand hover:bg-[#eef3ff] hover:text-brand">
                    {c.label} <span className="text-slate-400">{c.count}</span>
                  </button>
                ))}
              </div>
              {popular.states.length > 0 && <>
                <p className="mb-2 mt-4 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-400">Popular states</p>
                <div className="flex flex-wrap gap-2">
                  {popular.states.map((c) => (
                    <button key={c.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setValue(c.label); finish({ type: 'place', params: c.params, label: c.label }, c.label) }} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[0.82rem] font-medium text-[#0e1f4d] transition hover:border-brand hover:bg-[#eef3ff] hover:text-brand">
                      {c.label} <span className="text-slate-400">{c.count}</span>
                    </button>
                  ))}
                </div>
              </>}
            </div>
          )}
          {searching && fresh && fresh.total > 0 && (
            <p className="hidden px-3 pb-1 pt-2 text-[0.7rem] text-slate-400 md:block">↑ ↓ to move · Enter to open · Esc to close</p>
          )}
        </div>
      )}
    </div>
  )
}

function RowBody({ row, query }: Readonly<{ row: Row; query: string }>) {
  if (row.kind === 'fix') {
    return (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600"><Icon name="sparkle" /></span>
        <span className="min-w-0 text-[0.9rem] text-slate-600">Did you mean <b className="text-[#0e1f4d]">{row.text}</b>?</span>
      </>
    )
  }
  if (row.kind === 'recent') {
    return (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><Icon name="clock" /></span>
        <span className="min-w-0 truncate text-[0.9rem] text-[#0e1f4d]">{row.text}</span>
      </>
    )
  }
  if (row.kind === 'all') {
    return (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand text-white"><Icon name="search" /></span>
        <span className="min-w-0 truncate text-[0.9rem] font-semibold text-brand">See all results for “{row.text}”</span>
      </>
    )
  }
  if (row.kind === 'school') {
    const s = row.school
    const where = [s.area, s.city, s.state].filter(Boolean).join(', ')
    return (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-brand"><Icon name="school" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.92rem] font-semibold text-[#0e1f4d]"><Highlight text={s.name} query={query} /></span>
          <span className="block truncate text-[0.78rem] text-slate-500">{where}{s.type ? ` · ${s.type}` : ''}{s.boards.length ? ` · ${s.boards.join(', ')}` : ''}</span>
        </span>
        {s.rating > 0 && <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[0.74rem] font-bold text-emerald-700">★ {s.rating.toFixed(1)}</span>}
      </>
    )
  }
  const p = row.place
  return (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><Icon name={KIND_ICON[p.kind]} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.92rem] font-semibold text-[#0e1f4d]"><Highlight text={p.label} query={query} /></span>
        <span className="block truncate text-[0.78rem] text-slate-500">{PLACE_LABEL[p.kind]}{p.sub ? ` · ${p.sub}` : ''}</span>
      </span>
      <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[0.74rem] font-semibold tabular-nums text-slate-600">{p.count} {p.count === 1 ? 'school' : 'schools'}</span>
    </>
  )
}
