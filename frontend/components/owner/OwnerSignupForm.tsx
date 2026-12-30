'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState, type ReactNode, type SyntheticEvent } from 'react'
import { citySuggestions } from '@/components/owner/cities'
import { Spinner } from '@/components/ui/Loading'
import { api, ApiFail } from '@/lib/admin-api'
import { INDIAN_STATES } from '@/lib/india'
import { normalizeIndianPhone } from '@/lib/validation'
import Captcha from './Captcha'
import { fieldInput, fieldInputWithIcon, fieldLabel } from './styles'

type Errors = Record<string, string[]>

interface ClaimSchoolInfo {
  id: number
  slug: string
  name: string
  type: string
  state: string
  district: string
  city: string
  locality: string
  address: string
  pincode: string
  image: string
  boards?: string[]
  alreadyClaimed: boolean
  claimEligible: boolean
  hasPendingClaim: boolean
}

function UserIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </span>
  )
}

function BuildingIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    </span>
  )
}

function MailIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    </span>
  )
}

function LockIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
      </svg>
    </span>
  )
}

function PinIcon() {
  return (
    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </span>
  )
}

function ChevronDown() {
  return (
    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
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

const SCHOOL_TYPES = [
  'Boarding School',
  'Day School',
  'Day-cum-Boarding',
  'Play School',
  'Other',
] as const

const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'icloud.com']
const PHONE = /^[6-9]\d{9}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function Field({
  label,
  name,
  errors,
  children,
  required = true,
  locked = false,
}: Readonly<{
  label: string
  name: string
  errors: Errors
  children: ReactNode
  required?: boolean
  locked?: boolean
}>) {
  return (
    <div>
      <label className={`${fieldLabel} flex items-center justify-between gap-1`}>
        <span>
          {label} {required && !locked && <span className="text-rose-600" aria-hidden="true">*</span>}
        </span>
        {locked && (
          <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-slate-600">
            🔒 Locked
          </span>
        )}
      </label>
      <div className="relative">{children}</div>
      {errors[name]?.[0] && (
        <p className="mt-0.5 text-[0.66rem] text-rose-700 font-medium leading-tight" role="alert">
          {errors[name][0]}
        </p>
      )}
    </div>
  )
}

export default function OwnerSignupForm({ onDone }: Readonly<{ onDone: () => void }>) {
  const searchParams = useSearchParams()
  const claimParam = searchParams.get('claim')
  const initialSchoolId = searchParams.get('schoolId') || searchParams.get('id') || ''
  const initialName = searchParams.get('name') || ''
  const initialCity = searchParams.get('city') || ''
  const initialState = searchParams.get('state') || ''

  const [f, setF] = useState({
    fullName: '',
    designation: 'Principal',
    designationOther: '',
    institutionName: initialName,
    affiliationRef: '',
    schoolName: initialName,
    schoolType: 'Boarding School',
    schoolTypeOther: '',
    state: initialState,
    district: '',
    city: initialCity,
    locality: '',
    address: '',
    pincode: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    verificationNotes: '',
    verificationDocUrl: '',
  })

  const [claimLoading, setClaimLoading] = useState(Boolean(initialSchoolId))
  const [claimError, setClaimError] = useState<string | null>(null)
  const [claimInfo, setClaimInfo] = useState<ClaimSchoolInfo | null>(null)
  const [selectedClaim, setSelectedClaim] = useState<{ id: number; name: string } | null>(() => {
    const parsed = Number(initialSchoolId)
    if (Number.isFinite(parsed) && parsed > 0) {
      return { id: parsed, name: initialName || `School #${parsed}` }
    }
    return null
  })

  const isClaimMode = Boolean(selectedClaim && claimInfo)
  const lockedInputClass = `${fieldInput} bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed select-none`
  const lockedInputWithIconClass = `${fieldInputWithIcon} bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed select-none`

  const applyClaimInfo = (info: ClaimSchoolInfo) => {
    setClaimInfo(info)
    setSelectedClaim({ id: info.id, name: info.name })
    setF((prev) => ({
      ...prev,
      schoolName: info.name || prev.schoolName,
      institutionName: info.name || prev.institutionName,
      schoolType: (SCHOOL_TYPES as readonly string[]).includes(info.type) ? info.type : prev.schoolType,
      state: info.state || '',
      district: info.district || '',
      city: info.city || '',
      locality: info.locality || '',
      address: info.address || '',
      pincode: info.pincode || '',
    }))
  }

  const fetchClaimInfo = async (schoolIdOrSlug: string | number) => {
    setClaimLoading(true)
    setClaimError(null)
    try {
      const res = await api<{ data: ClaimSchoolInfo }>(
        `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/claim-info`
      )
      if (res?.data) {
        applyClaimInfo(res.data)
      }
    } catch (err) {
      setClaimError(err instanceof ApiFail ? err.message : 'Unable to load school information for claiming.')
    } finally {
      setClaimLoading(false)
    }
  }

  // Fetch official school data whenever user arrives via Claim School link
  useEffect(() => {
    if (initialSchoolId) {
      void fetchClaimInfo(initialSchoolId)
    }
  }, [initialSchoolId])

  const set = (k: keyof typeof f) => (v: string) => {
    setF((x) => ({ ...x, [k]: v }))
    setErrors((prev) => {
      const fieldKey = k === 'phone' ? 'ownerPhone' : k === 'email' ? 'ownerEmail' : k
      if (!prev[fieldKey] && !prev[k]) return prev
      const next = { ...prev }
      delete next[fieldKey]
      delete next[k]
      return next
    })
  }

  const updateConsent = (checked: boolean) => {
    setConsent(checked)
    if (errors['consent']) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next['consent']
        return next
      })
    }
  }

  const updateCaptchaText = (v: string) => {
    setCaptchaText(v)
    if (errors['captchaText']) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next['captchaText']
        return next
      })
    }
  }

  const updateOtpCode = (v: string) => {
    setOtpCode(v)
    if (otpMsg && !otpMsg.ok) setOtpMsg(null)
  }

  const [showOptionalFields, setShowOptionalFields] = useState(Boolean(claimParam || initialSchoolId))
  const [schoolSuggestions, setSchoolSuggestions] = useState<Array<{ id: number; name: string; city: string; state: string }>>([])

  const [captchaId, setCaptchaId] = useState('')
  const [captchaText, setCaptchaText] = useState('')
  const [captchaNonce, setCaptchaNonce] = useState(0)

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
  const bad = (k: string) => Boolean(errors[k]?.[0])

  const emailDomain = (f.email.includes('@') ? f.email.split('@')[1]?.toLowerCase() : '') ?? ''
  const isFreeDomain = Boolean(emailDomain && (FREE_EMAIL_DOMAINS as readonly string[]).includes(emailDomain))

  useEffect(() => {
    if (otpWait <= 0) return
    const timer = setTimeout(() => setOtpWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [otpWait])

  // Search existing schools as user types school name (only when NOT in claim mode)
  useEffect(() => {
    const q = f.schoolName.trim()
    if (q.length < 3 || selectedClaim || initialSchoolId) {
      setSchoolSuggestions([])
      return
    }
    const t = setTimeout(async () => {
      try {
        const res = await api<{ data: Array<{ id: number; name: string; city: string; state: string }> }>(
          `/search/suggest?q=${encodeURIComponent(q)}`
        )
        if (res?.data) setSchoolSuggestions(res.data.slice(0, 5))
      } catch {
        // ignore suggestion errors
      }
    }, 300)
    return () => clearTimeout(t)
  }, [f.schoolName, selectedClaim, initialSchoolId])

  async function handleSendOtp() {
    setOtpMsg(null)
    const cleanEmail = f.email.trim().toLowerCase()
    if (!EMAIL_RE.test(cleanEmail)) {
      setOtpMsg({ ok: false, text: 'Enter a valid official email address.' })
      return
    }
    if (!captchaText.trim() || captchaText.length < 3) {
      setOtpMsg({ ok: false, text: 'Please type the security code from the image.' })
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
        text: '6-digit verification code sent! Check your email inbox and spam folder.',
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

  async function handleVerifyOtp() {
    if (!otpSent) {
      setOtpMsg({ ok: false, text: "Click 'Send Code' first to receive your 6-digit OTP." })
      return
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpMsg({ ok: false, text: 'Enter the 6-digit OTP code.' })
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
    if (f.designation === 'Other' && !f.designationOther.trim()) add('designationOther', 'Specify your designation')
    if (!isClaimMode) {
      if (!f.institutionName.trim() && !f.schoolName.trim()) add('schoolName', 'Enter your school name')
      if (!f.state) add('state', 'Select your state')
      if (f.city.trim().length < 2) add('city', 'Enter your city')
    }
    if (!PHONE.test(normalizeIndianPhone(f.phone))) add('ownerPhone', 'Enter a valid 10-digit mobile number')
    if (!otpVerified || !emailProof) add('ownerEmail', 'Verify your official email using OTP')
    if (f.password.length < 8) add('password', 'Password must be at least 8 characters')
    else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) add('password', 'Include at least one letter and one number')
    if (!f.confirmPassword) add('confirmPassword', 'Please confirm your password')
    else if (f.password !== f.confirmPassword) add('confirmPassword', 'Passwords do not match')
    if (!consent) add('consent', 'Please confirm authorization to claim or list this school')
    return e
  }

  async function submit(ev: SyntheticEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (claimInfo?.alreadyClaimed) {
      setFormError('This school has already been claimed by an authorized owner.')
      return
    }
    const local = validate()
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length > 0) return setFormError('Please complete all required fields.')

    setBusy(true)
    try {
      const verificationDocuments = f.verificationDocUrl.trim()
        ? [{ label: 'Authorization / Verification Document', url: f.verificationDocUrl.trim() }]
        : []

      await api('/school-registrations', 'POST', {
        fullName: f.fullName.trim(),
        designation: f.designation === 'Other' ? f.designationOther.trim() : f.designation,
        designationOther: f.designationOther.trim(),
        institutionName: (isClaimMode ? claimInfo!.name : (f.institutionName || f.schoolName)).trim(),
        affiliationRef: f.affiliationRef.trim(),
        schoolName: (isClaimMode ? claimInfo!.name : (f.schoolName || f.institutionName)).trim(),
        schoolType: f.schoolType === 'Other' ? f.schoolTypeOther.trim() : f.schoolType,
        schoolTypeOther: f.schoolTypeOther.trim(),
        ownerEmail: f.email.trim().toLowerCase(),
        ownerPhone: normalizeIndianPhone(f.phone),
        state: isClaimMode ? claimInfo!.state : f.state,
        district: isClaimMode ? claimInfo!.district : f.district.trim(),
        city: isClaimMode ? claimInfo!.city : f.city.trim(),
        locality: isClaimMode ? claimInfo!.locality : f.locality.trim(),
        address: isClaimMode ? claimInfo!.address : f.address.trim(),
        pincode: isClaimMode ? claimInfo!.pincode : f.pincode.trim(),
        verificationNotes: f.verificationNotes.trim(),
        verificationDocuments,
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
        setFormError(Object.keys(d).length > 0 ? (Object.values(d)[0]?.[0] || 'Please fix the highlighted fields.') : err.message)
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
    <form onSubmit={(e) => { void submit(e) }} className="space-y-2" noValidate>
      {claimLoading && (
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
          <Spinner />
          <span>Loading official school details…</span>
        </div>
      )}

      {claimError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800" role="alert">
          {claimError}
        </div>
      )}

      {/* Top School Summary Card + Required Lock Notice */}
      {isClaimMode && claimInfo && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/90 p-3.5 text-xs text-blue-950 shadow-xs space-y-2">
          <div className="flex items-start gap-3">
            {claimInfo.image ? (
              <img
                src={claimInfo.image}
                alt={claimInfo.name}
                className="h-12 w-12 shrink-0 rounded-lg object-cover border border-blue-200 bg-white"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-base">
                🏫
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-sm text-[#0e1f4d] truncate">{claimInfo.name}</p>
                {!initialSchoolId && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClaim(null)
                      setClaimInfo(null)
                    }}
                    className="text-[0.68rem] font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Switch to New School
                  </button>
                )}
              </div>
              <p className="text-[0.72rem] text-slate-700 mt-0.5">
                {[claimInfo.address, claimInfo.locality, claimInfo.city, claimInfo.district, claimInfo.state, claimInfo.pincode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
          </div>

          <p className="rounded-lg border border-blue-200/80 bg-white/90 px-2.5 py-2 text-[0.72rem] font-medium text-blue-950 leading-relaxed">
            You are submitting a claim request for this school. Existing school information is automatically populated and cannot be changed through the claim form.
          </p>

          {claimInfo.alreadyClaimed && (
            <p className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-2 text-[0.72rem] font-semibold text-rose-800">
              This school profile is already claimed by a verified owner. Please contact support if you believe this is an error.
            </p>
          )}
          {!claimInfo.alreadyClaimed && claimInfo.hasPendingClaim && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[0.7rem] font-medium text-amber-900">
              Note: A claim request for this school is currently under review. Duplicate requests from the same email will be blocked.
            </p>
          )}
        </div>
      )}

      {/* Locked / Official School Information Section */}
      <div className={`rounded-xl border p-2.5 space-y-2 ${isClaimMode ? 'border-slate-200 bg-slate-50/70' : 'border-transparent p-0'}`}>
        {isClaimMode && (
          <div className="flex items-center justify-between">
            <span className="text-[0.68rem] font-bold uppercase tracking-wider text-slate-600">
              Official School Information (Read-Only)
            </span>
            <span className="text-[0.65rem] text-slate-500">Auto-populated from GurukulGateway directory</span>
          </div>
        )}

        {/* School Name & Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="relative">
            <Field label="School name" name="schoolName" errors={errors} locked={isClaimMode}>
              <BuildingIcon />
              <input
                value={f.schoolName}
                onChange={(e) => {
                  if (isClaimMode) return
                  set('schoolName')(e.target.value)
                }}
                readOnly={isClaimMode}
                disabled={isClaimMode}
                className={isClaimMode ? lockedInputWithIconClass : fieldInputWithIcon}
                maxLength={200}
                placeholder="e.g. Oakridge International"
                aria-invalid={bad('schoolName')}
              />
            </Field>

            {schoolSuggestions.length > 0 && !selectedClaim && (
              <ul className="absolute z-30 mt-1 max-h-36 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                <li className="px-2.5 py-0.5 text-[0.66rem] font-bold uppercase tracking-wider text-slate-400">
                  Existing school found — click to claim:
                </li>
                {schoolSuggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSchoolSuggestions([])
                        void fetchClaimInfo(s.id)
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs text-slate-700 hover:bg-blue-50 hover:text-[#2563eb] cursor-pointer"
                    >
                      <span className="font-semibold truncate">{s.name}</span>
                      <span className="shrink-0 text-[0.66rem] text-slate-500 ml-1">{s.city}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <Field label="School type" name="schoolType" errors={errors} locked={isClaimMode}>
              <select
                value={f.schoolType}
                onChange={(e) => set('schoolType')(e.target.value)}
                disabled={isClaimMode}
                className={`${isClaimMode ? lockedInputClass : fieldInput} pr-8 appearance-none bg-none truncate`}
              >
                {SCHOOL_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {!isClaimMode && <ChevronDown />}
            </Field>
            {!isClaimMode && f.schoolType === 'Other' && (
              <div className="mt-1">
                <input
                  value={f.schoolTypeOther}
                  onChange={(e) => set('schoolTypeOther')(e.target.value)}
                  className={fieldInput}
                  maxLength={80}
                  placeholder="Specify type"
                />
              </div>
            )}
          </div>
        </div>

        {/* State & District */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Field label="State" name="state" errors={errors} locked={isClaimMode}>
            {isClaimMode ? (
              <input
                value={f.state || '—'}
                readOnly
                disabled
                className={lockedInputClass}
              />
            ) : (
              <>
                <select
                  value={f.state}
                  onChange={(e) => set('state')(e.target.value)}
                  className={`${fieldInput} pr-8 appearance-none bg-none cursor-pointer truncate`}
                  aria-invalid={bad('state')}
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <ChevronDown />
              </>
            )}
          </Field>

          <Field label="District" name="district" errors={errors} required={false} locked={isClaimMode}>
            <input
              value={f.district || (isClaimMode ? '—' : '')}
              onChange={(e) => { if (!isClaimMode) set('district')(e.target.value) }}
              readOnly={isClaimMode}
              disabled={isClaimMode}
              className={isClaimMode ? lockedInputClass : fieldInput}
              maxLength={80}
              placeholder="e.g. Pune / Dehradun"
            />
          </Field>
        </div>

        {/* City & Locality / Area */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Field label="City" name="city" errors={errors} locked={isClaimMode}>
            <PinIcon />
            <input
              value={f.city || (isClaimMode ? '—' : '')}
              onChange={(e) => { if (!isClaimMode) set('city')(e.target.value) }}
              readOnly={isClaimMode}
              disabled={isClaimMode}
              list={isClaimMode ? undefined : 'owner-city-list'}
              className={isClaimMode ? lockedInputWithIconClass : fieldInputWithIcon}
              maxLength={80}
              placeholder="e.g. Dehradun, Pune"
              aria-invalid={bad('city')}
            />
            {!isClaimMode && (
              <datalist id="owner-city-list">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            )}
          </Field>

          <Field label="Locality / Area" name="locality" errors={errors} required={false} locked={isClaimMode}>
            <input
              value={f.locality || (isClaimMode ? '—' : '')}
              onChange={(e) => { if (!isClaimMode) set('locality')(e.target.value) }}
              readOnly={isClaimMode}
              disabled={isClaimMode}
              className={isClaimMode ? lockedInputClass : fieldInput}
              maxLength={120}
              placeholder="e.g. Dalanwala, Baner"
            />
          </Field>
        </div>

        {/* Complete Address & Pincode */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <Field label="Complete Address" name="address" errors={errors} required={false} locked={isClaimMode}>
              <input
                value={f.address || (isClaimMode ? '—' : '')}
                onChange={(e) => { if (!isClaimMode) set('address')(e.target.value) }}
                readOnly={isClaimMode}
                disabled={isClaimMode}
                className={isClaimMode ? lockedInputClass : fieldInput}
                maxLength={300}
                placeholder="Street, landmark, campus address"
              />
            </Field>
          </div>
          <div>
            <Field label="Pincode" name="pincode" errors={errors} required={false} locked={isClaimMode}>
              <input
                value={f.pincode || (isClaimMode ? '—' : '')}
                onChange={(e) => { if (!isClaimMode) set('pincode')(e.target.value.replace(/\D/g, '').slice(0, 10)) }}
                readOnly={isClaimMode}
                disabled={isClaimMode}
                className={isClaimMode ? lockedInputClass : fieldInput}
                maxLength={10}
                placeholder="e.g. 248001"
              />
            </Field>
          </div>
        </div>
      </div>

      {/* Owner Verification Information Section */}
      {isClaimMode && (
        <div className="pt-1">
          <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#0e1f4d]">
            Owner / Representative Verification Details
          </span>
        </div>
      )}

      {/* Owner Name & Designation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Field label="Owner full name" name="fullName" errors={errors}>
          <UserIcon />
          <input
            value={f.fullName}
            onChange={(e) => set('fullName')(e.target.value)}
            className={fieldInputWithIcon}
            autoComplete="name"
            maxLength={120}
            placeholder="Dr. Rajesh Sharma"
            aria-invalid={bad('fullName')}
          />
        </Field>

        <Field label="Designation / Role" name="designation" errors={errors}>
          <select
            value={f.designation}
            onChange={(e) => set('designation')(e.target.value)}
            className={`${fieldInput} pr-7 appearance-none cursor-pointer truncate`}
          >
            {DESIGNATIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <ChevronDown />
        </Field>
      </div>

      {f.designation === 'Other' && (
        <Field label="Specify designation" name="designationOther" errors={errors}>
          <input
            value={f.designationOther}
            onChange={(e) => set('designationOther')(e.target.value)}
            className={fieldInput}
            maxLength={100}
            placeholder="e.g. Managing Trustee / Founder"
            aria-invalid={bad('designationOther')}
          />
        </Field>
      )}

      {/* Official Email & Mobile Number */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Field label="Official school email" name="ownerEmail" errors={errors}>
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
            placeholder="principal@school.edu.in"
            className={`${fieldInputWithIcon} ${otpVerified ? 'border-emerald-400 bg-emerald-50/50 pr-20' : ''}`}
            readOnly={otpVerified}
            aria-invalid={bad('ownerEmail')}
          />
          {otpVerified && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-0.5 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[0.66rem] font-bold text-emerald-800">
              <span>✓</span> Verified
            </span>
          )}
        </Field>

        <Field label="Mobile number" name="ownerPhone" errors={errors}>
          <div className="flex">
            <span className="grid h-8 sm:h-8.5 place-items-center rounded-l-lg sm:rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-2 text-xs font-semibold text-slate-600">
              +91
            </span>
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
      </div>

      {isFreeDomain && !otpVerified && (
        <p className="text-[0.66rem] text-amber-700 bg-amber-50 rounded-md px-2 py-0.5 border border-amber-200">
          ⚠️ Official institutional domain ensures faster approval.
        </p>
      )}

      {/* Email OTP Verification Bar */}
      <div className="rounded-xl border border-blue-200/90 bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-blue-50/80 p-2 sm:p-2.5 shadow-[0_2px_8px_-3px_rgba(37,99,235,0.07)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-2xs ${otpVerified ? 'bg-emerald-600' : 'bg-[#2563eb]'}`}>
              {otpVerified ? '✓' : '✉'}
            </span>
            <span className="text-xs sm:text-[0.82rem] font-bold text-[#0e1f4d]">
              Email OTP:
            </span>
          </div>

          {!otpVerified ? (
            <div className="flex flex-1 min-w-0 items-center gap-2">
              <input
                value={otpCode}
                onChange={(e) => updateOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                className="h-9 flex-1 min-w-0 rounded-lg sm:rounded-xl border border-slate-300/90 bg-white px-2.5 text-center font-mono text-sm sm:text-base font-bold tracking-[0.2em] text-[#0e1f4d] shadow-[0_1px_2px_rgba(0,0,0,0.04)] outline-none transition hover:border-slate-400 focus:border-[#2563eb] focus:ring-3 focus:ring-[#2563eb]/15 placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400"
              />
              <button
                type="button"
                disabled={otpCode.length !== 6}
                onClick={() => { void handleVerifyOtp() }}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-[#2563eb] px-3 sm:px-4 text-xs sm:text-[0.82rem] font-semibold text-white shadow-[0_2px_8px_rgba(37,99,235,0.25)] transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none cursor-pointer whitespace-nowrap"
              >
                Verify Code
              </button>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-between pl-1">
              <span className="text-xs text-emerald-800 font-semibold truncate">Official email verified</span>
              <div className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 shrink-0">
                <span>✓ Verified</span>
              </div>
            </div>
          )}
        </div>
        {otpMsg && (
          <p className={`mt-1.5 text-[0.68rem] font-medium leading-tight ${otpMsg.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
            {otpMsg.text}
            {otpSent && !otpVerified && otpWait > 0 && (
              <span className="text-slate-400 ml-1">({otpWait}s to resend)</span>
            )}
          </p>
        )}
      </div>

      {/* Security Code CAPTCHA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
        <div>
          <Captcha
            nonce={captchaNonce}
            onId={setCaptchaId}
            error={errors['captchaText']?.[0]}
          />
        </div>
        <div>
          <label className={fieldLabel}>
            Security code text <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              value={captchaText}
              onChange={(e) => updateCaptchaText(e.target.value)}
              maxLength={12}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-lpignore="true"
              placeholder="Type characters"
              className={`${fieldInput} text-center font-mono text-xs sm:text-sm font-bold uppercase tracking-wider`}
            />
            <button
              type="button"
              disabled={otpSending || !captchaText.trim() || !f.email.trim() || (otpSent && otpWait > 0)}
              onClick={() => { void handleSendOtp() }}
              className="inline-flex h-8 sm:h-8.5 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-[#0e1f4d] px-2.5 sm:px-3 text-xs font-semibold text-white shadow-[0_2px_6px_rgba(14,31,77,0.2)] transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none cursor-pointer"
            >
              {otpSending ? 'Sending…' : otpSent && otpWait > 0 ? `${otpWait}s` : 'Send Code'}
            </button>
          </div>
        </div>
      </div>

      {/* Create Password & Confirm Password */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Field label="Create password" name="password" errors={errors}>
          <LockIcon />
          <input
            value={f.password}
            onChange={(e) => set('password')(e.target.value)}
            type={showPw ? 'text' : 'password'}
            className={`${fieldInputWithIcon} pr-12`}
            autoComplete="new-password"
            maxLength={128}
            placeholder="At least 8 chars"
            aria-invalid={bad('password')}
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute inset-y-0 right-0 px-2 text-[0.68rem] font-semibold text-[#2563eb] hover:text-[#1d4ed8] cursor-pointer"
          >
            {showPw ? 'Hide' : 'Show'}
          </button>
        </Field>

        <Field label="Confirm password" name="confirmPassword" errors={errors}>
          <LockIcon />
          <input
            value={f.confirmPassword}
            onChange={(e) => set('confirmPassword')(e.target.value)}
            type={showPw ? 'text' : 'password'}
            className={fieldInputWithIcon}
            autoComplete="new-password"
            maxLength={128}
            placeholder="Re-enter password"
            aria-invalid={bad('confirmPassword')}
          />
        </Field>
      </div>

      {/* Verification Proof / Authorization & Notes */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => setShowOptionalFields((v) => !v)}
          className="text-[0.68rem] font-medium text-[#2563eb] hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{showOptionalFields ? '− Hide' : '+ Add'} verification proof, authorization letter &amp; notes</span>
        </button>

        {showOptionalFields && (
          <div className="mt-1.5 space-y-2 pt-1.5 border-t border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Field label="CBSE / UDISE / Affiliation Ref" name="affiliationRef" errors={errors} required={false}>
                <input
                  value={f.affiliationRef}
                  onChange={(e) => set('affiliationRef')(e.target.value)}
                  className={fieldInput}
                  maxLength={100}
                  placeholder="e.g. CBSE/AFF/2130001"
                />
              </Field>
              <Field label="Authorization / Proof Doc Link" name="verificationDocUrl" errors={errors} required={false}>
                <input
                  value={f.verificationDocUrl}
                  onChange={(e) => set('verificationDocUrl')(e.target.value)}
                  className={fieldInput}
                  maxLength={300}
                  placeholder="Link to ID / authorization letter"
                />
              </Field>
            </div>
            <Field label="Verification notes / message for admin" name="verificationNotes" errors={errors} required={false}>
              <textarea
                rows={2}
                value={f.verificationNotes}
                onChange={(e) => set('verificationNotes')(e.target.value)}
                className="w-full rounded-lg sm:rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs text-[#0e1f4d] outline-none focus:border-[#2563eb]"
                maxLength={1000}
                placeholder="Share any supporting details confirming your authority to manage this school profile."
              />
            </Field>
          </div>
        )}
      </div>

      {/* Terms Checkbox */}
      <div className="flex flex-col items-center justify-center pt-0.5 text-center">
        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 text-[0.7rem] sm:text-[0.74rem] text-slate-600 hover:text-slate-900 transition select-none">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => updateConsent(e.target.checked)}
            className="size-3.5 sm:size-4 rounded accent-[#2563eb] cursor-pointer shrink-0"
          />
          <span>
            I confirm I am an authorized representative and agree to the{' '}
            <Link href="/terms" target="_blank" className="font-semibold text-[#2563eb] underline hover:text-[#1d4ed8]">
              terms &amp; conditions
            </Link>{' '}
            and{' '}
            <Link href="/privacy" target="_blank" className="font-semibold text-[#2563eb] underline hover:text-[#1d4ed8]">
              privacy policy
            </Link>.
          </span>
        </label>
        {errors['consent']?.[0] && (
          <p className="mt-0.5 text-[0.66rem] text-rose-700 font-medium" role="alert">{errors['consent'][0]}</p>
        )}
      </div>

      {formError && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-xs text-rose-700" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || Boolean(claimInfo?.alreadyClaimed)}
        aria-busy={busy}
        className="btn-shine relative overflow-hidden inline-flex h-8.5 sm:h-9 w-full items-center justify-center gap-2 rounded-lg sm:rounded-xl bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1e40af] text-xs sm:text-[0.85rem] font-semibold text-white shadow-[0_4px_14px_rgba(37,99,235,0.28)] transition hover:shadow-[0_6px_20px_rgba(37,99,235,0.38)] hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
      >
        {busy && <Spinner />}
        <span>
          {busy
            ? (isClaimMode ? 'Submitting claim request…' : 'Submitting registration…')
            : (isClaimMode ? 'Submit School Claim Request →' : 'Submit School for Admin Approval →')}
        </span>
      </button>

      <p className="text-center text-[0.72rem] sm:text-xs text-slate-500 pt-0.5">
        Already registered?{' '}
        <Link href="/owner/login" className="font-semibold text-[#2563eb] hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  )
}
