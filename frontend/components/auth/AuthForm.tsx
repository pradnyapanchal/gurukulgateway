'use client'

import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Spinner } from '@/components/ui/Loading'
import { api, ApiFail } from '@/lib/admin-api'

export const authInput =
  'block h-8.5 sm:h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 px-3 text-xs sm:text-[0.82rem] text-[#0e1f4d] outline-none transition placeholder:text-slate-400 hover:border-slate-400 hover:bg-white focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 shadow-2xs'

export const authInputComfortable =
  'block h-9.5 sm:h-10 md:h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 px-3.5 text-xs sm:text-sm md:text-[0.92rem] text-[#0e1f4d] outline-none transition placeholder:text-slate-400 hover:border-slate-400 hover:bg-white focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 shadow-2xs'

export const authInputWithIcon =
  'block h-8.5 sm:h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 pl-8 pr-3 text-xs sm:text-[0.82rem] text-[#0e1f4d] outline-none transition placeholder:text-slate-400 hover:border-slate-400 hover:bg-white focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 shadow-2xs'

export const authInputComfortableWithIcon =
  'block h-9.5 sm:h-10 md:h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 pl-9 sm:pl-10 md:pl-10.5 pr-3.5 text-xs sm:text-sm md:text-[0.92rem] text-[#0e1f4d] outline-none transition placeholder:text-slate-400 hover:border-slate-400 hover:bg-white focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 shadow-2xs'

export const authInputWithIconAndToggle =
  'block h-8.5 sm:h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 pl-8 pr-8 text-xs sm:text-[0.82rem] text-[#0e1f4d] outline-none transition placeholder:text-slate-400 hover:border-slate-400 hover:bg-white focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 shadow-2xs'

export const authInputComfortableWithIconAndToggle =
  'block h-9.5 sm:h-10 md:h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/50 pl-9 sm:pl-10 md:pl-10.5 pr-9 sm:pr-10 md:pr-10.5 text-xs sm:text-sm md:text-[0.92rem] text-[#0e1f4d] outline-none transition placeholder:text-slate-400 hover:border-slate-400 hover:bg-white focus:border-[#2563eb] focus:bg-white focus:ring-3 focus:ring-[#2563eb]/15 shadow-2xs'

export const authLabel = 'block text-[0.7rem] sm:text-[0.74rem] font-semibold text-slate-700'

export const authLabelComfortable = 'block text-xs sm:text-[0.8rem] md:text-[0.85rem] font-semibold text-slate-700'

export const authSecondaryBtn =
  'inline-flex h-9 sm:h-10 md:h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm md:text-[0.88rem] font-semibold text-[#0e1f4d] shadow-2xs transition hover:border-[#2563eb] hover:bg-[#f5f8ff]'

export function AuthField({
  label,
  name,
  errors,
  children,
  action,
  size = 'compact',
}: Readonly<{
  label: string
  name: string
  errors?: Record<string, string[]> | undefined
  children: ReactNode
  action?: ReactNode
  size?: 'compact' | 'comfortable'
}>) {
  return (
    <label className={size === 'comfortable' ? authLabelComfortable : authLabel}>
      {action ? (
        <div className="flex items-center justify-between">
          <span>{label}</span>
          {action}
        </div>
      ) : (
        <span>{label}</span>
      )}
      <div className={`relative ${size === 'comfortable' ? 'mt-1 sm:mt-1.5' : 'mt-0.5'}`}>{children}</div>
      {errors?.[name]?.[0] && (
        <span className="mt-0.5 sm:mt-1 block text-[0.7rem] sm:text-xs text-rose-600 font-medium" role="alert">
          {errors[name][0]}
        </span>
      )}
    </label>
  )
}

export function MailIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    </span>
  )
}

export function LockIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
      </svg>
    </span>
  )
}

export function UserIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </span>
  )
}

export function PhoneIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    </span>
  )
}

export function EyeToggle({ show, onToggle }: Readonly<{ show: boolean; onToggle: () => void }>) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
      aria-label={show ? 'Hide password' : 'Show password'}
    >
      {show ? (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
        </svg>
      ) : (
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      )}
    </button>
  )
}

export function AuthInput({
  name,
  type = 'text',
  placeholder,
  autoComplete,
  required,
  icon,
  size = 'compact',
}: Readonly<{
  name: string
  type?: string
  placeholder?: string
  autoComplete?: string
  required?: boolean
  icon?: 'email' | 'user' | 'phone' | undefined
  size?: 'compact' | 'comfortable'
}>) {
  const isComfortable = size === 'comfortable'
  return (
    <div className="relative">
      {icon === 'email' && <MailIcon />}
      {icon === 'user' && <UserIcon />}
      {icon === 'phone' && <PhoneIcon />}
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className={
          isComfortable
            ? (icon ? authInputComfortableWithIcon : authInputComfortable)
            : (icon ? authInputWithIcon : authInput)
        }
      />
    </div>
  )
}

export function AuthPasswordInput({
  name,
  placeholder,
  autoComplete,
  required,
  size = 'compact',
}: Readonly<{
  name: string
  placeholder?: string
  autoComplete?: string
  required?: boolean
  size?: 'compact' | 'comfortable'
}>) {
  const [show, setShow] = useState(false)
  const isComfortable = size === 'comfortable'
  return (
    <div className="relative">
      <LockIcon />
      <input
        name={name}
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className={isComfortable ? authInputComfortableWithIconAndToggle : authInputWithIconAndToggle}
      />
      <EyeToggle show={show} onToggle={() => setShow(!show)} />
    </div>
  )
}

export function AuthForm({
  path,
  onDone,
  submitLabel,
  comfortable = false,
  children,
}: Readonly<{
  path: string
  onDone: (res?: unknown) => void
  submitLabel: string
  comfortable?: boolean
  children: (errors?: Record<string, string[]>) => ReactNode
}>) {
  const [errors, setErrors] = useState<Record<string, string[]> | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const body: Record<string, unknown> = Object.fromEntries(new FormData(e.currentTarget))
    if ('consent' in body) {
      body['consent'] = body['consent'] === 'on'
    }
    setBusy(true)
    setError(null)
    setErrors(undefined)

    try {
      const res = await api(path, 'POST', body)
      onDone(res)
    } catch (err) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gurukul_auth_error', { detail: err }))
      }
      if (err instanceof ApiFail) {
        setError(err.message)
        setErrors(err.details)
      } else {
        setError(err instanceof Error ? err.message : 'Network error, please try again')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className={comfortable ? 'space-y-3 sm:space-y-3.5 md:space-y-4' : 'space-y-1 sm:space-y-1.5'}>
      {children(errors)}
      {error && (
        <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-rose-700" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className={
          comfortable
            ? 'btn-shine inline-flex h-10 sm:h-11 md:h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-xs sm:text-sm md:text-base font-bold text-white shadow-md shadow-blue-600/25 transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer'
            : 'btn-shine inline-flex h-9 sm:h-9.5 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-xs sm:text-[0.85rem] font-bold text-white shadow-md shadow-blue-600/25 transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer'
        }
        disabled={busy}
        aria-busy={busy}
      >
        {busy && <Spinner />}
        <span>{busy ? 'Please wait...' : `${submitLabel} →`}</span>
      </button>
    </form>
  )
}
