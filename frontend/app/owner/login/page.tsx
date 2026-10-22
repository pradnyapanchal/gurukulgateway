'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ApiForm, Field, TextInput } from '@/components/admin/FormKit'

export default function OwnerLogin() {
  const router = useRouter()
  return (
    <main className="bg-(--ad-bg) text-(--ad-ink) grid min-h-screen place-items-center  p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-blue-900/5">
        <Link href="/home" className="text-sm font-medium text-brand">← Back to home</Link>
        <h1 className="mt-3 text-2xl font-bold text-navy">School owner sign in</h1>
        <p className="mb-5 text-sm text-slate-500">Use the email and password from your school registration. You can sign in once an admin has approved it.</p>
        <ApiForm path="/auth/login" submitLabel="Sign in to owner panel" onDone={() => router.push('/owner/dashboard')}>
          {(e) => (<>
            <input type="hidden" name="portal" value="owner" />
            <Field label="Email" name="email" errors={e}><TextInput name="email" type="email" autoComplete="username" required /></Field>
            <Field label="Password" name="password" errors={e}><TextInput name="password" type="password" autoComplete="current-password" required /></Field>
          </>)}
        </ApiForm>
        <p className="mt-5 text-center text-sm text-slate-600">New school? <Link href="/school/register" className="font-semibold text-brand">Register your school</Link></p>
        <p className="mt-1 text-center text-sm text-slate-600">Looking for a school? <Link href="/login" className="font-semibold text-brand">Parent sign in</Link></p>
      </div>
    </main>
  )
}
