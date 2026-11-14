'use client'
import Link from 'next/link'
import { useEffect, useState, type ReactNode, type SyntheticEvent } from 'react'
import { citySuggestions } from '@/components/owner/cities'
import { Spinner } from '@/components/ui/Loading'
import { api, ApiFail } from '@/lib/admin-api'
import { INDIAN_STATES } from '@/lib/india'
import { normalizeIndianPhone } from '@/lib/validation'
import Captcha from './Captcha'
import { fieldInput, fieldInputWithIcon, fieldLabel, smallBtn } from './styles'

type Errors = Record<string, string[]>

function UserIcon() {
  return (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </span>
  )
}

function BuildingIcon() {
  return (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    </span>
  )
}

function MailIcon() {
  return (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    </span>
  )
}

function LockIcon() {
  return (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
      </svg>
    </span>
  )
}

function PinIcon() {
  return (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </span>
  )
}

function ShieldCheckIcon() {
  return (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    </span>
  )
}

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
      {hint && !errors[name]?.[0] && <p className="mt-1 text-[0.72rem] text-slate-500 leading-tight">{hint}</p>}
      {errors[name]?.[0] && <p className="mt-1 text-[0.72rem] text-rose-700 font-medium leading-tight" role="alert">{errors[name][0]}</p>}
    </div>
  )
}

function Section({ n, title, subtitle, children }: Readonly<{ n: string; title: string; subtitle?: string; children: ReactNode }>) {
  return (
    <fieldset className="space-y-3.5 border-0 p-0">
      <legend className="mb-2.5 flex items-center gap-2.5 text-[0.95rem] font-bold text-[#0e1f4d]">
        <span className="grid size-6.5 place-items-center rounded-lg bg-[#2563eb] text-xs font-bold text-white shadow-2xs shadow-blue-500/30" aria-hidden="true">{n}</span>
        <span>{title}</span>
        {subtitle && <span className="hidden sm:inline text-xs font-normal text-slate-400">({subtitle})</span>}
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
    <form onSubmit={(e) => { void submit(e) }} className="space-y-6 sm:space-y-7" noValidate>
      {/* 1. Owner Identity */}
      <Section n="01" title="Owner & Authority" subtitle="Representative Details">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Owner full name" name="fullName" errors={errors} hint="Legal name as authorized representative">
            <div className="relative">
              <UserIcon />
              <input
                value={f.fullName}
                onChange={(e) => set('fullName')(e.target.value)}
                className={fieldInputWithIcon}
                autoComplete="name"
                maxLength={120}
                placeholder="e.g. Dr. Rajesh Sharma"
                aria-invalid={bad('fullName')}
              />
            </div>
          </Field>

          <Field label="Designation / Role" name="designation" errors={errors}>
            <div className="relative">
              <select
                value={f.designation}
                onChange={(e) => set('designation')(e.target.value)}
                className={`${fieldInput} appearance-none cursor-pointer pr-8`}
              >
                {DESIGNATIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </div>
          </Field>
        </div>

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

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Institution / Trust Name (Optional)" name="institutionName" errors={errors} required={false} hint="Managing society, foundation or trust name">
            <div className="relative">
              <BuildingIcon />
              <input
                value={f.institutionName}
                onChange={(e) => set('institutionName')(e.target.value)}
                className={fieldInputWithIcon}
                maxLength={200}
                placeholder="e.g. Delhi Public Educational Society"
              />
            </div>
          </Field>

          <Field label="Affiliation / Verification Ref (Optional)" name="affiliationRef" errors={errors} required={false} hint="CBSE/CISCE affiliation, UDISE or reg no.">
            <div className="relative">
              <ShieldCheckIcon />
              <input
                value={f.affiliationRef}
                onChange={(e) => set('affiliationRef')(e.target.value)}
                className={fieldInputWithIcon}
                maxLength={100}
                placeholder="e.g. CBSE/AFF/2130001"
              />
            </div>
          </Field>
        </div>
      </Section>

      {/* 2. School Identification & Claim */}
      <Section n="02" title="School Details" subtitle="Campus Information">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Field label="School Name" name="schoolName" errors={errors} hint="Search to claim an existing school, or type a new name">
              <div className="relative">
                <BuildingIcon />
                <input
                  value={f.schoolName}
                  onChange={(e) => {
                    set('schoolName')(e.target.value)
                    if (selectedClaim) setSelectedClaim(null)
                  }}
                  className={fieldInputWithIcon}
                  maxLength={200}
                  placeholder="e.g. Oakridge International School"
                  aria-invalid={bad('schoolName')}
                />
              </div>
            </Field>

            {selectedClaim && (
              <div className="mt-1.5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs text-teal-800">
                <span>Claiming: <strong>{selectedClaim.name}</strong></span>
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
                <li className="px-3 py-1 text-[0.72rem] font-bold uppercase tracking-wider text-slate-400">Claim an existing profile:</li>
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
                      className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs sm:text-sm text-slate-700 hover:bg-blue-50 hover:text-brand"
                    >
                      <span className="font-semibold">{s.name}</span>
                      <span className="text-[0.7rem] text-slate-500">{s.city}, {s.state}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <Field label="School Type" name="schoolType" errors={errors}>
              <div className="relative">
                <select
                  value={f.schoolType}
                  onChange={(e) => set('schoolType')(e.target.value)}
                  className={`${fieldInput} appearance-none cursor-pointer pr-8`}
                >
                  <option>Day School</option>
                  <option>Boarding School</option>
                  <option>Play School</option>
                  <option>Other</option>
                </select>
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </div>
            </Field>

            {f.schoolType === 'Other' && (
              <div className="mt-2">
                <Field label="Specify School Type" name="schoolTypeOther" errors={errors}>
                  <input
                    value={f.schoolTypeOther}
                    onChange={(e) => set('schoolTypeOther')(e.target.value)}
                    className={fieldInput}
                    maxLength={80}
                    placeholder="e.g. Day-cum-Boarding"
                  />
                </Field>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="State" name="state" errors={errors}>
            <div className="relative">
              <select
                value={f.state}
                onChange={(e) => set('state')(e.target.value)}
                className={`${fieldInput} appearance-none cursor-pointer pr-8`}
                aria-invalid={bad('state')}
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </div>
          </Field>

          <Field label="City" name="city" errors={errors}>
            <div className="relative">
              <PinIcon />
              <input
                value={f.city}
                onChange={(e) => set('city')(e.target.value)}
                list="owner-city-list"
                className={fieldInputWithIcon}
                maxLength={80}
                placeholder="Type or pick your city"
                aria-invalid={bad('city')}
              />
              <datalist id="owner-city-list">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </Field>
        </div>
      </Section>

      {/* 3. Contact & Security Verification (CAPTCHA + Email OTP) */}
      <Section n="03" title="Security & Verification" subtitle="Direct Admin Verification">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="10-digit Mobile Number" name="ownerPhone" errors={errors} hint="Starts with 6, 7, 8, or 9">
            <div className="flex">
              <span className="grid h-10 sm:h-10.5 place-items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3 text-xs sm:text-sm font-medium text-slate-600">+91</span>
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

          <Field label="Official School Email" name="ownerEmail" errors={errors} hint="Prefer official school domain for instant approval">
            <div className="relative">
              <MailIcon />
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
                className={`${fieldInputWithIcon} ${otpVerified ? 'border-emerald-400 bg-emerald-50/50 pr-24' : ''}`}
                readOnly={otpVerified}
                aria-invalid={bad('ownerEmail')}
              />
              {otpVerified && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[0.72rem] font-bold text-emerald-800">
                  <span className="text-xs">✓</span> Verified
                </span>
              )}
            </div>
          </Field>
        </div>

        {isFreeDomain && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 sm:p-3 text-xs leading-relaxed text-amber-800 flex items-start gap-2">
            <span className="shrink-0 text-sm">⚠️</span>
            <span><strong>Free email domain detected ({emailDomain}):</strong> Free domains (Gmail, Yahoo) require extra verification. Using your school&apos;s institutional domain ensures faster approval.</span>
          </div>
        )}

        {/* Security check & OTP box */}
        <div className="rounded-2xl border border-blue-100 bg-[#f8faff] p-3.5 sm:p-4.5 space-y-3 shadow-2xs">
          {!otpVerified ? (
            <>
              <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-blue-600" />
                Step 1: Solve the security check to request verification code
              </p>
              <Captcha
                nonce={captchaNonce}
                onId={setCaptchaId}
                text={captchaText}
                onText={setCaptchaText}
                error={errors['captchaText']?.[0]}
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={otpSending || (otpSent && otpWait > 0) || !captchaText.trim()}
                  onClick={() => { void handleSendOtp() }}
                  className={smallBtn}
                >
                  {otpSending ? 'Sending code…' : otpSent ? (otpWait > 0 ? `Resend in ${otpWait}s` : 'Resend code') : 'Send Email OTP Code'}
                </button>
              </div>

              {/* Step 2: OTP Code */}
              {otpSent && (
                <div className="pt-2 border-t border-blue-100 mt-2">
                  <p className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                    Step 2: Enter the 6-digit verification code sent to your inbox
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6-digit code"
                      className={`${fieldInput} sm:max-w-44 text-center tracking-[0.4em] font-mono text-base font-semibold`}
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
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs font-medium text-emerald-800">
              <span className="grid size-5 place-items-center rounded-full bg-emerald-600 text-white text-[0.7rem] font-bold">✓</span>
              <span>Official email verified successfully! Your account verification proof is attached.</span>
            </div>
          )}

          {otpMsg && (
            <p className={`text-xs ${otpMsg.ok ? 'text-emerald-700 font-semibold' : 'text-rose-700'}`}>
              {otpMsg.text}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <Field label="Create Password" name="password" errors={errors}>
            <div className="relative">
              <LockIcon />
              <input
                value={f.password}
                onChange={(e) => set('password')(e.target.value)}
                type={showPw ? 'text' : 'password'}
                className={`${fieldInputWithIcon} pr-16`}
                autoComplete="new-password"
                maxLength={128}
                placeholder="At least 8 characters with letter and number"
                aria-invalid={bad('password')}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute inset-y-0 right-0 px-3.5 text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8]"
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
      <Section n="04" title="Declaration & Submit" subtitle="Final Step">
        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-700 transition hover:bg-slate-100/70">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-4.5 shrink-0 accent-[#2563eb] cursor-pointer"
            />
            <span>
              I confirm that I am authorized to represent and register this institution. I agree to the{' '}
              <Link href="/terms" target="_blank" className="font-semibold text-[#2563eb] underline underline-offset-2">
                Terms &amp; Conditions
              </Link>{' '}
              and Privacy Policy.
            </span>
          </label>
          {errors['consent']?.[0] && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors['consent'][0]}</p>}
        </div>
      </Section>

      {formError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm text-rose-700" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className="btn-shine inline-flex h-11.5 sm:h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-linear-to-r from-[#2563eb] to-[#1d4ed8] text-sm sm:text-base font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
      >
        {busy && <Spinner />}
        <span>{busy ? 'Submitting registration…' : 'Submit School for Admin Approval →'}</span>
      </button>

      <p className="text-center text-xs text-slate-500">
        All school owner submissions are reviewed by our Super Admin team within 1–2 business days before going live.
      </p>
    </form>
  )
}
