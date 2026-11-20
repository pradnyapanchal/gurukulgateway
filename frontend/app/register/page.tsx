'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import AuthCaptcha from '@/components/auth/AuthCaptcha'
import AuthEmailVerify from '@/components/auth/AuthEmailVerify'
import { AuthField, AuthForm, AuthInput, AuthPasswordInput, authInput } from '@/components/auth/AuthForm'

const CLASSES = [
  'Playgroup',
  'Nursery',
  'LKG',
  'UKG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
]

const SCHOOL_TYPES = [
  'Boarding School',
  'Day School',
  'Day Cum Boarding',
  'Play School',
]

export default function ParentRegister() {
  const router = useRouter()
  const [captchaId, setCaptchaId] = useState('')

  return (
    <AuthShell
      wide
      lead="Start your search."
      accent="Find your gate."
      points={[
        'Save and compare your shortlisted schools',
        'Send enquiries and track every reply',
        'A free counsellor guides you through admissions',
      ]}
    >
      <div className="text-center mb-2 sm:mb-2.5">
        <h2 className="font-serif text-[1.2rem] sm:text-[1.35rem] font-bold tracking-tight text-[#0e1f4d]">
          Create your account
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Official parent admissions &amp; enquiry registration</p>
      </div>

      <AuthForm
        path="/auth/register"
        submitLabel="Create account"
        onDone={() => router.push('/account')}
      >
        {(errors) => (
          <>
            <input type="hidden" name="captchaId" value={captchaId} />

            {/* First Name & Last Name */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <AuthField label="First name" name="firstName" errors={errors}>
                <AuthInput
                  name="firstName"
                  placeholder="Asha"
                  autoComplete="given-name"
                  required
                  icon="user"
                />
              </AuthField>
              <AuthField label="Last name" name="lastName" errors={errors}>
                <AuthInput
                  name="lastName"
                  placeholder="Sharma"
                  autoComplete="family-name"
                  required
                  icon="user"
                />
              </AuthField>
            </div>

            {/* Email with Verification Code */}
            <AuthEmailVerify errors={errors} />

            {/* Mobile Number & Preferred City */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <AuthField label="Mobile number" name="phone" errors={errors}>
                <AuthInput
                  name="phone"
                  type="tel"
                  placeholder="98765 43210"
                  autoComplete="tel-national"
                  required
                  icon="phone"
                />
              </AuthField>
              <AuthField label="Preferred city" name="preferredCity" errors={errors}>
                <AuthInput
                  name="preferredCity"
                  placeholder="e.g. Dehradun, Pune"
                  autoComplete="address-level2"
                />
              </AuthField>
            </div>

            {/* Admission Class & School Type */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <AuthField label="Admission class" name="classApplying" errors={errors}>
                <div className="relative">
                  <select
                    name="classApplying"
                    defaultValue="Class 1"
                    className={`${authInput} pr-6 appearance-none cursor-pointer truncate text-xs`}
                    required
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </div>
              </AuthField>

              <AuthField label="School type" name="schoolType" errors={errors}>
                <div className="relative">
                  <select
                    name="schoolType"
                    defaultValue="Boarding School"
                    className={`${authInput} pr-6 appearance-none cursor-pointer truncate text-xs`}
                  >
                    {SCHOOL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </div>
              </AuthField>
            </div>

            {/* Anti-Bot Security CAPTCHA & Security Code Input */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 items-end">
              <div>
                <AuthCaptcha onId={setCaptchaId} error={errors?.['captcha']?.[0]} />
              </div>
              <div>
                <label className="block text-[0.74rem] sm:text-[0.76rem] font-medium text-slate-700 mb-0.5">
                  Security code text <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  name="captcha"
                  required
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-lpignore="true"
                  maxLength={8}
                  placeholder="TYPE CHARACTERS"
                  className={`${authInput} uppercase tracking-widest font-mono text-center text-xs sm:text-sm font-bold`}
                />
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <AuthField label="Password" name="password" errors={errors}>
                <AuthPasswordInput
                  name="password"
                  placeholder="Password"
                  autoComplete="new-password"
                  required
                />
              </AuthField>
              <AuthField label="Confirm" name="confirmPassword" errors={errors}>
                <AuthPasswordInput
                  name="confirmPassword"
                  placeholder="Confirm"
                  autoComplete="new-password"
                  required
                />
              </AuthField>
            </div>

            {/* Terms Agreement Checkbox */}
            <div className="pt-0.5">
              <label className="flex items-center gap-2 text-[0.72rem] sm:text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="consent"
                  defaultChecked
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span>
                  I agree to the{' '}
                  <Link href="/terms" className="font-semibold text-[#2563eb] hover:underline" target="_blank">
                    terms
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" className="font-semibold text-[#2563eb] hover:underline" target="_blank">
                    privacy policy
                  </Link>
                  .
                </span>
              </label>
              {errors?.['consent']?.[0] && (
                <p className="mt-0.5 text-[0.7rem] text-rose-600 font-medium">{errors['consent'][0]}</p>
              )}
            </div>
          </>
        )}
      </AuthForm>

      <p className="mt-1.5 sm:mt-2 text-center text-xs text-slate-600">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[#2563eb] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
