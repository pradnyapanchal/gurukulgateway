'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthShell from '@/components/auth/AuthShell'
import { AuthField, AuthForm, AuthInput, AuthPasswordInput } from '@/components/auth/AuthForm'

export default function OwnerLogin() {
  const router = useRouter()

  return (
    <AuthShell
      lead="Empower your school."
      accent="Admissions simplified."
      badgeText="School Partner Portal"
      points={[
        'Verified admission leads directly in your panel',
        'Real-time enquiry inbox with 48-hour alerts',
        'Direct parent communication & campus visit scheduler',
      ]}
    >
      <h2 className="font-serif text-[1.75rem] sm:text-[1.85rem] font-bold tracking-tight text-[#0e1f4d] text-center">
        School owner sign in
      </h2>
      <p className="mb-6 mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-500 text-center">
        Use the email and password from your school registration. You can sign in once an admin has approved it.
      </p>

      <AuthForm
        path="/auth/login"
        submitLabel="Sign in to owner panel"
        onDone={() => router.push('/owner/dashboard')}
      >
        {(errors) => (
          <>
            <input type="hidden" name="portal" value="owner" />
            <AuthField label="Official school email" name="email" errors={errors}>
              <AuthInput
                name="email"
                type="email"
                placeholder="principal@school.edu"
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

      <div className="mt-6 border-t border-slate-100 pt-5 text-center space-y-2">
        <p className="text-xs sm:text-sm text-slate-600">
          New school?{' '}
          <Link href="/school/register" className="font-semibold text-[#2563eb] hover:underline">
            Register your school
          </Link>
        </p>
        <p className="text-xs text-slate-500">
          Looking for a school?{' '}
          <Link href="/login" className="font-semibold text-slate-700 hover:text-[#2563eb] hover:underline">
            Parent sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
