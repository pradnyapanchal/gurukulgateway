'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthShell from '@/components/auth/AuthShell'
import { AuthField, AuthForm, AuthInput, AuthPasswordInput, authSecondaryBtn } from '@/components/auth/AuthForm'
import { api, type AppUser } from '@/lib/admin-api'

/** Where to go after signing in: only a relative path on this site (blocks open redirects) */
const nextPath = () => {
  if (typeof window === 'undefined') return null
  const n = new URLSearchParams(window.location.search).get('next')
  return n && n.startsWith('/') && !n.startsWith('//') ? n : null
}

export default function LoginPage() {
  const router = useRouter()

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
      <h2 className="font-serif text-[1.75rem] sm:text-[1.85rem] font-bold tracking-tight text-[#0e1f4d]">
        Welcome back
      </h2>
      <p className="mb-6 mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-500">
        Sign in to shortlist schools, track your enquiries and talk to a counsellor.
      </p>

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
          <>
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

            <AuthField label="Password" name="password" errors={errors}>
              <AuthPasswordInput
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </AuthField>
          </>
        )}
      </AuthForm>

      <p className="mt-5 text-center text-xs sm:text-sm text-slate-600">
        New here?{' '}
        <Link href="/register" className="font-semibold text-[#2563eb] hover:underline">
          Create a parent account
        </Link>
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
        <Link href="/owner/login" className={authSecondaryBtn}>
          Owner sign in
        </Link>
        <Link href="/school/register" className={authSecondaryBtn}>
          Register your school
        </Link>
      </div>
    </AuthShell>
  )
}
