'use client'
import Link from 'next/link'
import { useEffect, useState, type ReactNode, type SyntheticEvent } from 'react'
import { citySuggestions } from '@/components/owner/cities'
import { Spinner } from '@/components/ui/Loading'
import { api, ApiFail } from '@/lib/admin-api'
import { INDIAN_STATES } from '@/lib/india'
import { normalizeIndianPhone } from '@/lib/validation'
import Captcha from './Captcha'
import { fieldInput, fieldLabel, smallBtn } from './styles'

type Errors = Record<string, string[]>

const DESIGNATIONS = [
  'Principal',
  'Director',
  'Chairman / Trustee',
  'Administrator / Head of School',
  'Admissions Officer',
  'Other',
] as const

const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'icloud.com']

function Field({ label, name, errors, children, hint, required = true }: Readonly<{ label: string; name: string; errors: Errors; children: ReactNode; hint?: string; required?: boolean }>) {
  return (
    <div>
      <label className={fieldLabel}>{label} {required && <span className="text-rose-600" aria-hidden="true">*</span>}{children}</label>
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
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function OwnerSignupForm({ onDone }: Readonly<{ onDone: () => void }>) {
  const [f, setF] = useState({
    fullName: '',
    designation: 'Principal',
    designationOther: '',
    institutionName: '',
    affiliationRef: '',
    schoolName: '',
    schoolType: 'Day School',
    schoolTypeOther: '',
    state: '',
    city: '',
    email: '',
    phone: '',
    password: '',
  })
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }))

  // School suggestions / claim search
  const [schoolSuggestions, setSchoolSuggestions] = useState<Array<{ id: number; name: string; city: string; state: string }>>([])
  const [selectedClaim, setSelectedClaim] = useState<{ id: number; name: string } | null>(null)

  // CAPTCHA state (Required before sending OTP)
  const [captchaId, setCaptchaId] = useState('')
  const [captchaText, setCaptchaText] = useState('')
  const [captchaNonce, setCaptchaNonce] = useState(0)

  // Email OTP state
  const [otpSent, setOtpSent] = useState(false)
  const [otpSending, setOtpSending] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpWait, setOtpWait] = useState(0)
  const [otpVerified, setOtpVerified] = useState(false)
  const [emailProof, setEmailProof] = useState('')
  const [otpMsg, setOtpMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [consent, setConsent] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const cities = citySuggestions(f.state)
  const score = strength(f.password)
  const bad = (k: string) => Boolean(errors[k]?.[0])

  // Detect free email domain
  const emailDomain = (f.email.includes('@') ? f.email.split('@')[1]?.toLowerCase() : '') ?? ''
  const isFreeDomain = Boolean(emailDomain && (FREE_EMAIL_DOMAINS as readonly string[]).includes(emailDomain))

  // Countdown timer for OTP
  useEffect(() => {
    if (otpWait <= 0) return
    const timer = setTimeout(() => setOtpWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [otpWait])

  // Search existing schools as user types school name to enable "Claim"
  useEffect(() => {
    const q = f.schoolName.trim()
    if (q.length < 3 || selectedClaim) {
      setSchoolSuggestions([])
      return
    }
    const t = setTimeout(async () => {
      try {
        const res = await api<{ data: Array<{ id: number; name: string; city: string; state: string }> }>(`/search/suggest?q=${encodeURIComponent(q)}`)
        if (res?.data) setSchoolSuggestions(res.data.slice(0, 5))
      } catch {
        // ignore suggestion errors
      }
    }, 300)
    return () => clearTimeout(t)
  }, [f.schoolName, selectedClaim])

  // Send Email OTP (Requires CAPTCHA first)
  async function handleSendOtp() {
    setOtpMsg(null)
    const cleanEmail = f.email.trim().toLowerCase()
    if (!EMAIL_RE.test(cleanEmail)) {
      setOtpMsg({ ok: false, text: 'Please enter a valid official email address.' })
      return
    }
    if (!captchaText.trim() || captchaText.length < 3) {
      setOtpMsg({ ok: false, text: 'Please solve the CAPTCHA first before requesting an OTP code.' })
      return
    }

    setOtpSending(true)
    try {
      const res = await api<{ message: string; data: { resendAfterSeconds: number; delivery: 'sent' | 'console' } }>(
        '/owner-signup/email/send',
        'POST',
        { email: cleanEmail, captchaId, captchaText: captchaText.trim() }
      )
      setOtpSent(true)
      setOtpWait(res.data?.resendAfterSeconds || 60)
      setOtpMsg({
        ok: true,
        text: res.data?.delivery === 'console'
          ? `${res.message} (Development mode: code printed to backend console).`
          : 'Verification code sent! Please check your email inbox and spam folder.',
      })
    } catch (err) {
      const msg = err instanceof ApiFail ? (err.details?.['email']?.[0] ?? err.message) : 'Failed to send OTP.'
      setOtpMsg({ ok: false, text: msg })
      setCaptchaNonce((n) => n + 1)
      setCaptchaText('')
    } finally {
      setOtpSending(false)
    }
  }

  // Verify OTP
  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpMsg({ ok: false, text: 'Please enter the 6-digit verification code.' })
      return
    }
    try {
      const res = await api<{ data: { proof: string } }>('/owner-signup/email/verify', 'POST', {
        email: f.email.trim().toLowerCase(),
        code: otpCode.trim(),
      })
      setEmailProof(res.data.proof)
      setOtpVerified(true)
      setOtpMsg({ ok: true, text: 'Email verified successfully!' })
    } catch (err) {
      const msg = err instanceof ApiFail ? err.message : 'Invalid or expired code. Please try again.'
      setOtpMsg({ ok: false, text: msg })
    }
  }

  function validate(): Errors {
    const e: Errors = {}
    const add = (k: string, m: string) => { e[k] = [m] }
    if (!f.fullName.trim() || f.fullName.trim().length < 3) add('fullName', 'Enter your full name')
    if (f.designation === 'Other' && !f.designationOther.trim()) add('designationOther', 'Please specify your designation')
    if (!f.institutionName.trim() && !f.schoolName.trim()) add('schoolName', 'Enter your institution or school name')
    if (!PHONE.test(normalizeIndianPhone(f.phone))) add('ownerPhone', 'Enter a valid 10-digit Indian mobile starting with 6-9')
    if (!f.state) add('state', 'Select your state')
    if (f.city.trim().length < 2) add('city', 'Enter your city')
    if (!otpVerified || !emailProof) add('ownerEmail', 'Verify your official email address using the OTP code')
    if (f.password.length < 8) add('password', 'Password must be at least 8 characters')
    else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) add('password', 'Include at least one letter and one number')
    if (!consent) add('consent', 'Please confirm that you are authorized to list this school')
    return e
  }

  async function submit(ev: SyntheticEvent<HTMLFormElement>) {
    ev.preventDefault()
    const local = validate()
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length > 0) return setFormError('Please fix the highlighted fields before submitting.')

    setBusy(true)
    try {
      await api('/school-registrations', 'POST', {
        fullName: f.fullName.trim(),
        designation: f.designation === 'Other' ? f.designationOther.trim() : f.designation,
        designationOther: f.designationOther.trim(),
        institutionName: f.institutionName.trim(),
        affiliationRef: f.affiliationRef.trim(),
        schoolName: (f.schoolName || f.institutionName).trim(),
        schoolType: f.schoolType === 'Other' ? f.schoolTypeOther.trim() : f.schoolType,
        schoolTypeOther: f.schoolTypeOther.trim(),
        ownerEmail: f.email.trim().toLowerCase(),
        ownerPhone: normalizeIndianPhone(f.phone),
        state: f.state,
        city: f.city.trim(),
        password: f.password,
        confirmPassword: f.password,
        isClaim: Boolean(selectedClaim),
        claimedSchoolId: selectedClaim?.id,
        captchaId,
        captchaText: captchaText.trim(),
        emailProof,
        consent,
      })
      onDone()
    } catch (err) {
      if (err instanceof ApiFail) {
        const d = err.details ?? {}
        setErrors(d)
        setFormError(Object.keys(d).length > 0 ? 'Please fix the highlighted fields.' : err.message)
      } else {
        setFormError('Network error. Please try again.')
      }
      setCaptchaNonce((n) => n + 1)
      setCaptchaText('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => { void submit(e) }} className="space-y-8" noValidate>
      {/* 1. Owner Identity */}
      <Section n={1} title="Owner & Institutional Authority">
        <Field label="Owner full name" name="fullName" errors={errors} hint="Your legal full name as authorized representative">
          <input
            value={f.fullName}
            onChange={(e) => set('fullName')(e.target.value)}
            className={fieldInput}
            autoComplete="name"
            maxLength={120}
            placeholder="e.g. Dr. Rajesh Sharma"
            aria-invalid={bad('fullName')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Designation / Role" name="designation" errors={errors}>
            <select
              value={f.designation}
              onChange={(e) => set('designation')(e.target.value)}
              className={fieldInput}
            >
              {DESIGNATIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </Field>

          {f.designation === 'Other' && (
            <Field label="Specify designation" name="designationOther" errors={errors}>
              <input
                value={f.designationOther}
                onChange={(e) => set('designationOther')(e.target.value)}
                className={fieldInput}
                maxLength={100}
                placeholder="e.g. President / Founder"
                aria-invalid={bad('designationOther')}
              />
            </Field>
          )}

          <Field label="Institution / Trust Name (Optional)" name="institutionName" errors={errors} required={false} hint="Managing society, foundation or trust name">
            <input
              value={f.institutionName}
              onChange={(e) => set('institutionName')(e.target.value)}
              className={fieldInput}
              maxLength={200}
              placeholder="e.g. Delhi Public Educational Society"
            />
          </Field>

          <Field label="Affiliation / Verification Ref (Optional)" name="affiliationRef" errors={errors} required={false} hint="CBSE/CISCE affiliation, UDISE or society reg no.">
            <input
              value={f.affiliationRef}
              onChange={(e) => set('affiliationRef')(e.target.value)}
              className={fieldInput}
              maxLength={100}
              placeholder="e.g. CBSE/AFF/2130001"
            />
          </Field>
        </div>
      </Section>

      {/* 2. School Identification & Claim */}
      <Section n={2} title="School Details">
        <div className="relative">
          <Field label="School Name" name="schoolName" errors={errors} hint="Search to claim an existing listed school, or type a new school name">
            <input
              value={f.schoolName}
              onChange={(e) => {
                set('schoolName')(e.target.value)
                if (selectedClaim) setSelectedClaim(null)
              }}
              className={fieldInput}
              maxLength={200}
              placeholder="e.g. Oakridge International School"
              aria-invalid={bad('schoolName')}
            />
          </Field>

          {selectedClaim && (
            <div className="mt-2 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs text-teal-800">
              <span>Selected for ownership claim: <strong>{selectedClaim.name}</strong></span>
              <button
                type="button"
                onClick={() => { setSelectedClaim(null); set('schoolName')('') }}
                className="font-semibold text-teal-900 underline"
              >
                Clear
              </button>
            </div>
          )}

          {schoolSuggestions.length > 0 && !selectedClaim && (
            <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              <li className="px-3 py-1 text-[0.75rem] font-bold uppercase tracking-wider text-slate-400">Claim an existing school profile:</li>
              {schoolSuggestions.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClaim({ id: s.id, name: s.name })
                      set('schoolName')(s.name)
                      set('city')(s.city)
                      set('state')(s.state)
                      setSchoolSuggestions([])
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-brand"
                  >
                    <span className="font-semibold">{s.name}</span>
                    <span className="text-xs text-slate-500">{s.city}, {s.state}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="School Type" name="schoolType" errors={errors}>
            <select
              value={f.schoolType}
              onChange={(e) => set('schoolType')(e.target.value)}
              className={fieldInput}
            >
              <option>Day School</option>
              <option>Boarding School</option>
              <option>Play School</option>
              <option>Other</option>
            </select>
          </Field>

          {f.schoolType === 'Other' && (
            <Field label="Specify School Type" name="schoolTypeOther" errors={errors}>
              <input
                value={f.schoolTypeOther}
                onChange={(e) => set('schoolTypeOther')(e.target.value)}
                className={fieldInput}
                maxLength={80}
                placeholder="e.g. Day-cum-Boarding"
              />
            </Field>
          )}

          <Field label="State" name="state" errors={errors}>
            <select
              value={f.state}
              onChange={(e) => set('state')(e.target.value)}
              className={fieldInput}
              aria-invalid={bad('state')}
            >
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>

          <Field label="City" name="city" errors={errors}>
            <input
              value={f.city}
              onChange={(e) => set('city')(e.target.value)}
              list="owner-city-list"
              className={fieldInput}
              maxLength={80}
              placeholder="Type or pick your city"
              aria-invalid={bad('city')}
            />
            <datalist id="owner-city-list">
              {cities.map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>
        </div>
      </Section>

      {/* 3. Contact & Security Verification (CAPTCHA + Email OTP) */}
      <Section n={3} title="Security & Email Verification">
        <Field label="10-digit Mobile Number" name="ownerPhone" errors={errors} hint="Starts with 6, 7, 8, or 9">
          <div className="flex">
            <span className="grid h-11 place-items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-600">+91</span>
            <input
              value={f.phone}
              onChange={(e) => set('phone')(e.target.value)}
              type="tel"
              inputMode="numeric"
              maxLength={15}
              placeholder="98765 43210"
              className={`${fieldInput} rounded-l-none`}
              aria-invalid={bad('ownerPhone')}
            />
          </div>
        </Field>

        <Field label="Official School Email" name="ownerEmail" errors={errors} hint="Prefer official school domain (e.g. principal@school.edu.in) for faster approval">
          <input
            value={f.email}
            onChange={(e) => {
              set('email')(e.target.value)
              if (otpVerified) {
                setOtpVerified(false)
                setEmailProof('')
                setOtpSent(false)
              }
            }}
            type="email"
            inputMode="email"
            placeholder="principal@yourschool.edu.in"
            className={`${fieldInput} ${otpVerified ? 'border-emerald-400 bg-emerald-50/50' : ''}`}
            readOnly={otpVerified}
            aria-invalid={bad('ownerEmail')}
          />
        </Field>

        {isFreeDomain && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            ⚠️ <strong>Free email domain detected ({emailDomain}):</strong> Free domains (Gmail, Yahoo, etc.) require extra admin verification. Using your school&apos;s institutional domain ensures faster automated approval.
          </div>
        )}

        {/* CAPTCHA before sending OTP */}
        {!otpVerified && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-600">Solve the security CAPTCHA to request verification code:</p>
            <Captcha
              nonce={captchaNonce}
              onId={setCaptchaId}
              text={captchaText}
              onText={setCaptchaText}
              error={errors['captchaText']?.[0]}
            />
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                disabled={otpSending || (otpSent && otpWait > 0) || !captchaText.trim()}
                onClick={() => { void handleSendOtp() }}
                className={smallBtn}
              >
                {otpSending ? 'Sending code…' : otpSent ? (otpWait > 0 ? `Resend in ${otpWait}s` : 'Resend code') : 'Send Email OTP'}
              </button>
            </div>
          </div>
        )}

        {/* OTP Input Block */}
        {otpSent && !otpVerified && (
          <div className="flex flex-col gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:flex-row sm:items-center">
            <input
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit code"
              className={`${fieldInput} sm:max-w-44 text-center tracking-[0.4em] font-mono text-base`}
            />
            <button
              type="button"
              disabled={otpCode.length !== 6}
              onClick={() => { void handleVerifyOtp() }}
              className={smallBtn}
            >
              Verify OTP
            </button>
          </div>
        )}

        {otpMsg && (
          <p className={`text-xs ${otpMsg.ok ? 'text-emerald-700 font-semibold' : 'text-rose-700'}`}>
            {otpMsg.text}
          </p>
        )}

        {/* Password */}
        <div className="pt-2">
          <Field label="Create Password" name="password" errors={errors}>
            <div className="relative">
              <input
                value={f.password}
                onChange={(e) => set('password')(e.target.value)}
                type={showPw ? 'text' : 'password'}
                className={`${fieldInput} pr-16`}
                autoComplete="new-password"
                maxLength={128}
                placeholder="At least 8 characters with letter and number"
                aria-invalid={bad('password')}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute inset-y-0 right-0 px-3.5 text-xs font-semibold text-brand"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>
          <div className="mt-2 flex items-center gap-2" aria-live="polite">
            <div className="flex flex-1 gap-1">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? (BARS[score] ?? BARS[0]) : 'bg-slate-200'}`}
                />
              ))}
            </div>
            <span className="w-12 text-xs font-medium text-slate-600">{f.password ? LABELS[score] : ''}</span>
          </div>
        </div>
      </Section>

      {/* 4. Terms & Submit */}
      <Section n={4} title="Declaration & Submit">
        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-4.5 shrink-0 accent-(--color-brand)"
            />
            <span>
              I confirm that I am authorized to represent and register this institution. I agree to the{' '}
              <Link href="/terms" target="_blank" className="font-semibold text-brand underline underline-offset-2">
                Terms &amp; Conditions
              </Link>{' '}
              and Privacy Policy.
            </span>
          </label>
          {errors['consent']?.[0] && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors['consent'][0]}</p>}
        </div>
      </Section>

      {formError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className="btn-shine inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-linear-to-r from-[#2150b8] to-[#10286a] text-[0.95rem] font-semibold text-white shadow-lg shadow-blue-900/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:translate-y-0 disabled:opacity-60"
      >
        {busy && <Spinner />}
        {busy ? 'Submitting registration…' : 'Submit for Admin Approval'}
      </button>

      <p className="text-center text-xs text-slate-500">
        All school owner submissions are reviewed by our Super Admin team within 1–2 business days before going live.
      </p>
    </form>
  )
}
