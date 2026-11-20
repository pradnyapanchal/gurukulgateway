'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import AuthShell from '@/components/auth/AuthShell'
import AuthCaptcha from '@/components/auth/AuthCaptcha'
import { AuthField, AuthForm, AuthInput, AuthPasswordInput, authInput, authSecondaryBtn } from '@/components/auth/AuthForm'
import ForgotPasswordModal from '@/components/auth/ForgotPasswordModal'
import { api, type AppUser } from '@/lib/admin-api'

/** Where to go after signing in: only a relative path on this site (blocks open redirects) */
const nextPath = () => {
  if (typeof window === 'undefined') return null
  const n = new URLSearchParams(window.location.search).get('next')
  return n && n.startsWith('/') && !n.startsWith('//') ? n : null
}

export default function LoginPage() {
  const router = useRouter()
  const [captchaId, setCaptchaId] = useState('')
  const [showForgot, setShowForgot] = useState(false)

  return (
    <AuthShell
      lead="Better schools."
      accent="Brighter futures."
      points={[
        'Verified school profiles with fees, results and alumni',
        'Compare schools side by side, city by city',
        'Free one-to-one counselling for your family',
      ]}
    >
      <div className="text-center mb-2 sm:mb-2.5">
        <h2 className="font-serif text-[1.35rem] sm:text-[1.5rem] font-bold tracking-tight text-[#0e1f4d]">
          Welcome back
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 max-w-sm mx-auto">
          Sign in to track admissions, enquiries & shortlisted schools.
        </p>
      </div>

      <AuthForm
        path="/auth/login"
        submitLabel="Sign in"
        onDone={() => {
          api<{ data: AppUser }>('/auth/me')
            .then((r) => {
              try {
                if (r.data) localStorage.setItem('gg_user', JSON.stringify(r.data))
              } catch {}
              const role = r.data?.role
              const dest = nextPath() ?? (role === 'admin' ? '/super-admin' : role === 'school_owner' ? '/owner/dashboard' : '/account')
              router.push(dest)
            })
            .catch(() => router.push('/account'))
        }}
      >
        {(errors) => (
          <div className="space-y-2 sm:space-y-2.5">
            <input type="hidden" name="captchaId" value={captchaId} />

            <AuthField label="Email" name="email" errors={errors}>
              <AuthInput
                name="email"
                type="email"
                placeholder="you@example.com"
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

      <p className="mt-2 sm:mt-2.5 text-center text-xs text-slate-600">
        New here?{' '}
        <Link href="/register" className="font-semibold text-[#2563eb] hover:underline">
          Create a parent account
        </Link>
      </p>

      <div className="mt-2 sm:mt-2.5 grid grid-cols-2 gap-2">
        <Link href="/owner/login" className={`${authSecondaryBtn} h-8 sm:h-8.5 text-xs`}>
          Owner sign in
        </Link>
        <Link href="/school/register" className={`${authSecondaryBtn} h-8 sm:h-8.5 text-xs`}>
          Register your school
        </Link>
      </div>

      <ForgotPasswordModal
        isOpen={showForgot}
        onClose={() => setShowForgot(false)}
        portal="parent"
      />
    </AuthShell>
  )
}
