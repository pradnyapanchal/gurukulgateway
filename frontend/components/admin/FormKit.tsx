'use client'
import { useState, type ReactNode, type SyntheticEvent } from 'react'
import { Spinner } from '@/components/ui/Loading'
import { api, ApiFail } from '@/lib/admin-api'
import { btnPrimary, input } from './ui'

export function Field({ label, name, errors, children }: Readonly<{ label: string; name: string; errors?: Record<string, string[]> | undefined; children?: ReactNode }>) {
  return (
    <label className="block text-sm font-medium text-slate-700">{label}
      <div className="mt-1">{children}</div>
      {errors?.[name]?.[0] && <span className="mt-1 block text-xs text-rose-700" role="alert">{errors[name][0]}</span>}
    </label>
  )
}
export const TextInput = ({ name, type = 'text', ...rest }: Readonly<{ name: string; type?: string; autoComplete?: string; required?: boolean }>) => <input name={name} type={type} className={input} {...rest} />

/** Posts the form to the API as JSON. Validation happens on the server; its messages are shown under each field. */
export function ApiForm({ path, onDone, submitLabel, children }: Readonly<{ path: string; onDone: () => void; submitLabel: string; children: (errors?: Record<string, string[]>) => ReactNode }>) {
  const [errors, setErrors] = useState<Record<string, string[]> | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const body: Record<string, unknown> = Object.fromEntries(new FormData(e.currentTarget))
    body['consent'] = body['consent'] === 'on'
    setBusy(true); setError(null); setErrors(undefined)
    try { await api(path, 'POST', body); onDone() } catch (err) {
      if (err instanceof ApiFail) { setError(err.message); setErrors(err.details) } else setError('Network error, please try again')
    } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      {children(errors)}
      {error && <p className="text-sm text-rose-700" role="alert">{error}</p>}
      <button className={`${btnPrimary} inline-flex w-full items-center justify-center gap-2.5 py-3 text-sm`} disabled={busy} aria-busy={busy}>{busy && <Spinner />}{busy ? 'Please wait' : submitLabel}</button>
    </form>
  )
}
