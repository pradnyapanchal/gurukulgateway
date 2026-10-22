'use client'
import Link from 'next/link'
import { useCallback, useState, type ReactNode, type SyntheticEvent } from 'react'
import { citySuggestions } from '@/components/owner/cities'
import { Spinner } from '@/components/ui/Loading'
import { api, ApiFail } from '@/lib/admin-api'
import { INDIAN_STATES } from '@/lib/india'
import { normalizeIndianPhone } from '@/lib/validation'
import Captcha from './Captcha'
import { fieldInput, fieldLabel } from './styles'
import VerifyField from './VerifyField'

type Errors = Record<string, string[]>

function Field({ label, name, errors, children, hint }: Readonly<{ label: string; name: string; errors: Errors; children: ReactNode; hint?: string }>) {
  return (
    <div>
      <label className={fieldLabel}>{label} <span className="text-rose-600" aria-hidden="true">*</span>{children}</label>
      {hint && !errors[name]?.[0] && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {errors[name]?.[0] && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors[name][0]}</p>}
    </div>
  )
}

function Section({ n, title, children }: Readonly<{ n: number; title: string; children: ReactNode }>) {
  return (
    <fieldset className="space-y-4 border-0 p-0">
      <legend className="mb-1 flex items-center gap-2.5 text-[0.95rem] font-bold text-navy">
        <span className="grid size-6 place-items-center rounded-full bg-brand text-xs font-bold text-white" aria-hidden="true">{n}</span>{title}
      </legend>
      {children}
    </fieldset>
  )
}

/** 0 to 4: length, letters + digits, mixed case, symbols. */
function strength(p: string): number {
  let n = 0
  if (p.length >= 8) n++
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) n++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) n++
  if (p.length >= 12 || /[^A-Za-z0-9]/.test(p)) n++
  return n
}
const BARS = ['bg-slate-200', 'bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-600'] as const
const LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const
const PHONE = /^[6-9]\d{9}$/

export default function OwnerSignupForm({ onDone }: Readonly<{ onDone: () => void }>) {
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', phone: '', state: '', city: '', schoolName: '', schoolType: 'Day School', password: '', confirmPassword: '' })
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }))
  const [emailProof, setEmailProof] = useState(''); const [emailReset, setEmailReset] = useState(0)
  const [captchaId, setCaptchaId] = useState(''); const [captchaText, setCaptchaText] = useState(''); const [captchaNonce, setCaptchaNonce] = useState(0)
  const [consent, setConsent] = useState(false); const [showPw, setShowPw] = useState(false)
  const [errors, setErrors] = useState<Errors>({}); const [formError, setFormError] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const onProofEmail = useCallback((p: string) => setEmailProof(p), [])

  const cities = citySuggestions(f.state)
  const score = strength(f.password)
  const bad = (k: string) => Boolean(errors[k]?.[0])

  /** Same rules as the server, so people see mistakes before sending anything. The server checks everything again. */
  function validate(): Errors {
    const e: Errors = {}
    const add = (k: string, m: string) => { e[k] = [m] }
    if (f.firstName.trim() === '') add('firstName', 'Enter your first name')
    if (f.lastName.trim() === '') add('lastName', 'Enter your last name')
    if (emailProof === '') add('ownerEmail', 'Verify your email: press "Send code", then enter the code')
    if (!PHONE.test(normalizeIndianPhone(f.phone))) add('ownerPhone', 'Enter a valid 10-digit Indian mobile number')
    if (f.state === '') add('state', 'Select your state')
    if (f.city.trim().length < 2) add('city', 'Enter your city')
    if (f.schoolName.trim().length < 2) add('schoolName', 'Enter the school name')
    if (f.password.length < 8) add('password', 'At least 8 characters')
    else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) add('password', 'Use at least one letter and one number')
    if (f.confirmPassword !== f.password) add('confirmPassword', 'Passwords do not match')
    if (captchaText.trim().length < 3) add('captchaText', 'Type the characters shown in the image')
    if (!consent) add('consent', 'Please accept the terms and conditions')
    return e
  }

  async function submit(ev: SyntheticEvent<HTMLFormElement>) {
    ev.preventDefault()
    const local = validate()
    setErrors(local); setFormError(null)
    if (Object.keys(local).length > 0) return setFormError('Please fix the highlighted fields.')
    setBusy(true)
    try {
      await api('/school-registrations', 'POST', {
        firstName: f.firstName.trim(), lastName: f.lastName.trim(), ownerEmail: f.email.trim().toLowerCase(), ownerPhone: normalizeIndianPhone(f.phone),
        state: f.state, city: f.city.trim(), schoolName: f.schoolName.trim(), schoolType: f.schoolType, password: f.password, confirmPassword: f.confirmPassword,
        captchaId, captchaText: captchaText.trim(), emailProof, consent,
      })
      onDone()
    } catch (err) {
      if (err instanceof ApiFail) {
        const d = err.details ?? {}
        setErrors({ ...d, ...(d['emailProof'] ? { ownerEmail: d['emailProof'] } : {}) })
        setFormError(Object.keys(d).length > 0 ? 'Please fix the highlighted fields.' : err.message)
        if (d['ownerEmail'] || d['emailProof'] || /expired|already used/i.test(err.message)) setEmailReset((n) => n + 1)
      } else setFormError('Network error. Please try again.')
      setCaptchaText(''); setCaptchaNonce((n) => n + 1) // a captcha works once: always show a new image
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={(e) => { void submit(e) }} className="space-y-8" noValidate>
      <Section n={1} title="Admin details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" name="firstName" errors={errors}><input value={f.firstName} onChange={(e) => set('firstName')(e.target.value)} className={fieldInput} autoComplete="given-name" maxLength={60} aria-invalid={bad('firstName')} /></Field>
          <Field label="Last name" name="lastName" errors={errors}><input value={f.lastName} onChange={(e) => set('lastName')(e.target.value)} className={fieldInput} autoComplete="family-name" maxLength={60} aria-invalid={bad('lastName')} /></Field>
        </div>
        <VerifyField label="Email address" value={f.email} onValue={set('email')} onProof={onProofEmail} resetKey={emailReset} error={errors['ownerEmail']?.[0]} />
        <Field label="Mobile number" name="ownerPhone" errors={errors}>
          <div className="flex">
            <span className="grid h-11 place-items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-600">+91</span>
            <input value={f.phone} onChange={(e) => set('phone')(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={15} placeholder="98765 43210" className={`${fieldInput} rounded-l-none`} aria-invalid={bad('ownerPhone')} />
          </div>
        </Field>
      </Section>

      <Section n={2} title="Location">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="State" name="state" errors={errors}>
            <select value={f.state} onChange={(e) => set('state')(e.target.value)} className={fieldInput} autoComplete="address-level1" aria-invalid={bad('state')}><option value="">Select state</option>{INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
          </Field>
          <Field label="City" name="city" errors={errors}>
            <input value={f.city} onChange={(e) => set('city')(e.target.value)} list="owner-city-list" className={fieldInput} autoComplete="address-level2" maxLength={80} placeholder="Type or pick your city" aria-invalid={bad('city')} />
            <datalist id="owner-city-list">{cities.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
        </div>
      </Section>

      <Section n={3} title="Your school">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="School name" name="schoolName" errors={errors}><input value={f.schoolName} onChange={(e) => set('schoolName')(e.target.value)} className={fieldInput} maxLength={160} aria-invalid={bad('schoolName')} /></Field>
          <Field label="School type" name="schoolType" errors={errors}>
            <select value={f.schoolType} onChange={(e) => set('schoolType')(e.target.value)} className={fieldInput}><option>Day School</option><option>Boarding School</option><option>Play School</option></select>
          </Field>
        </div>
      </Section>

      <Section n={4} title="Create your password">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Field label="Password" name="password" errors={errors}>
              <div className="relative">
                <input value={f.password} onChange={(e) => set('password')(e.target.value)} type={showPw ? 'text' : 'password'} className={`${fieldInput} pr-16`} autoComplete="new-password" maxLength={128} aria-invalid={bad('password')} />
                <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute inset-y-0 right-0 px-3.5 text-xs font-semibold text-brand" aria-pressed={showPw}>{showPw ? 'Hide' : 'Show'}</button>
              </div>
            </Field>
            <div className="mt-2 flex items-center gap-2" aria-live="polite">
              <div className="flex flex-1 gap-1">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? (BARS[score] ?? BARS[0]) : 'bg-slate-200'}`} />)}</div>
              <span className="w-12 text-xs font-medium text-slate-600">{f.password ? LABELS[score] : ''}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">8+ characters with a letter and a number.</p>
          </div>
          <Field label="Confirm password" name="confirmPassword" errors={errors}><input value={f.confirmPassword} onChange={(e) => set('confirmPassword')(e.target.value)} type={showPw ? 'text' : 'password'} className={fieldInput} autoComplete="new-password" maxLength={128} aria-invalid={bad('confirmPassword')} /></Field>
        </div>
      </Section>

      <Section n={5} title="Confirm and submit">
        <Captcha nonce={captchaNonce} onId={setCaptchaId} text={captchaText} onText={setCaptchaText} error={errors['captchaText']?.[0]} />
        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4.5 shrink-0 accent-(--color-brand)" />
            <span>I agree to the <Link href="/terms" target="_blank" className="font-semibold text-brand underline underline-offset-2">Terms &amp; Conditions</Link> and confirm that the details above are correct and that I am authorised to list this school.</span>
          </label>
          {errors['consent']?.[0] && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors['consent'][0]}</p>}
        </div>
      </Section>

      {formError && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700" role="alert">{formError}</p>}
      <button disabled={busy} aria-busy={busy} className="btn-shine inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-linear-to-r from-[#2150b8] to-[#10286a] text-[0.95rem] font-semibold text-white shadow-lg shadow-blue-900/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:translate-y-0 disabled:opacity-60">{busy && <Spinner />}{busy ? 'Submitting…' : 'Submit for approval'}</button>
      <p className="text-center text-xs text-slate-500">Your request is reviewed by our admin team. You will be notified by email once it is approved.</p>
    </form>
  )
}
