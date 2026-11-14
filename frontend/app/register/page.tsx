'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthShell from '@/components/auth/AuthShell'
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
      <h2 className="mb-3 sm:mb-5 font-serif text-[1.5rem] sm:text-[1.85rem] font-bold tracking-tight text-[#0e1f4d] text-center">
        Create your account
      </h2>

      <AuthForm
        path="/auth/register"
        submitLabel="Create account"
        onDone={() => router.push('/account')}
      >
        {(errors) => (
          <>
            {/* First Name & Last Name */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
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

            {/* Mobile Number */}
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

            {/* 3-Field Preference Row: Admission Class, School Type, Preferred City */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
              <AuthField label="Admission class" name="classApplying" errors={errors}>
                <div className="relative">
                  <select
                    name="classApplying"
                    defaultValue="Class 1"
                    className={`${authInput} pr-7 sm:pr-8 appearance-none cursor-pointer truncate text-xs sm:text-sm`}
                    required
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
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
                    className={`${authInput} pr-7 sm:pr-8 appearance-none cursor-pointer truncate text-xs sm:text-sm`}
                  >
                    {SCHOOL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </div>
              </AuthField>

              <div className="col-span-2 sm:col-span-1">
                <AuthField label="Preferred city" name="preferredCity" errors={errors}>
                  <AuthInput
                    name="preferredCity"
                    placeholder="e.g. Dehradun, Pune"
                    autoComplete="address-level2"
                  />
                </AuthField>
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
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
            <div className="pt-1">
              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="consent"
                  defaultChecked
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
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
                <p className="mt-1 text-xs text-rose-600 font-medium">{errors['consent'][0]}</p>
              )}
            </div>
          </>
        )}
      </AuthForm>

      <p className="mt-3.5 sm:mt-5 text-center text-xs sm:text-sm text-slate-600">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[#2563eb] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
