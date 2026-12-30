'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import AuthCaptcha from '@/components/auth/AuthCaptcha'
import { AuthField, AuthForm, AuthInput, AuthPasswordInput, authInput } from '@/components/auth/AuthForm'
import ForgotPasswordModal from '@/components/auth/ForgotPasswordModal'

export default function OwnerLogin() {
  const router = useRouter()
  const [captchaId, setCaptchaId] = useState('')
  const [showForgot, setShowForgot] = useState(false)

  return (
    <AuthShell
      lead="Empower your school."
      accent="Admissions simplified."
      badgeText="School Portal"
      description="Manage verified admissions leads, parent enquiries, fee structures, and profile approvals from your institutional workspace."
      points={[
        'Verified admission leads directly in your panel',
        'Real-time enquiry inbox with 48-hour alerts',
        'Direct parent communication & enquiry management',
      ]}
    >
      <div className="text-center mb-2 sm:mb-2.5">
        <h2 className="font-serif text-[1.35rem] sm:text-[1.5rem] font-bold tracking-tight text-[#0e1f4d]">
          School owner sign in
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 max-w-sm mx-auto">
          Sign in with your official school email and password.
        </p>
      </div>

      <AuthForm
        path="/auth/login"
        submitLabel="Sign in to owner panel"
        onDone={(res) => {
          try {
            const payload = (res as { data?: unknown } | undefined)?.data
            if (payload && typeof payload === 'object') {
              localStorage.setItem('gurukul_cached_owner', JSON.stringify(payload))
            }
          } catch {}
          router.push('/owner/dashboard')
        }}
      >
        {(errors) => (
          <div className="space-y-2 sm:space-y-2.5">
            <input type="hidden" name="portal" value="owner" />
            <input type="hidden" name="captchaId" value={captchaId} />

            <AuthField label="Official school email" name="email" errors={errors}>
              <AuthInput
                name="email"
                type="email"
                placeholder="principal@school.edu.in"
                autoComplete="username"
                required
                icon="email"
              />
            </AuthField>

            <AuthField
              label="Password"
              name="password"
              errors={errors}
              action={
                <button
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              }
            >
              <AuthPasswordInput
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </AuthField>

            {/* Anti-Bot Security CAPTCHA */}
            <div className="pt-0.5">
              <AuthCaptcha onId={setCaptchaId} error={errors?.['captcha']?.[0]} />
              <input
                name="captcha"
                required
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-lpignore="true"
                maxLength={8}
                placeholder="TYPE LETTERS SHOWN ABOVE"
                className={`${authInput} mt-1 uppercase tracking-widest font-mono text-center text-xs sm:text-sm font-bold`}
              />
            </div>
          </div>
        )}
      </AuthForm>

      <div className="mt-2.5 sm:mt-3 border-t border-slate-100 pt-2 sm:pt-2.5 text-center space-y-1">
        <p className="text-xs text-slate-600">
          New school?{' '}
          <Link href="/school/register" className="font-semibold text-[#2563eb] hover:underline">
            Register your school
          </Link>
        </p>
        <p className="text-[0.72rem] text-slate-500">
          Looking for a school?{' '}
          <Link href="/login" className="font-semibold text-slate-700 hover:text-[#2563eb] hover:underline">
            Parent sign in
          </Link>
        </p>
      </div>

      <ForgotPasswordModal
        isOpen={showForgot}
        onClose={() => setShowForgot(false)}
        portal="owner"
      />
    </AuthShell>
  )
}
