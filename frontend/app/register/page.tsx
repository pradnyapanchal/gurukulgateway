'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ApiForm, Field, TextInput } from '@/components/admin/FormKit'
import EmailVerify from '@/components/account/EmailVerify'
import { input } from '@/components/admin/ui'

const CLASSES = ['Playgroup', 'Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)]

export default function ParentRegister() {
  const router = useRouter()
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="mb-4 text-2xl font-bold text-navy">Create your parent account</h1>
        <ApiForm path="/auth/register" submitLabel="Create account" onDone={() => router.push('/account')}>
          {(e) => (<>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" name="firstName" errors={e}><TextInput name="firstName" autoComplete="given-name" required /></Field>
              <Field label="Last name" name="lastName" errors={e}><TextInput name="lastName" autoComplete="family-name" required /></Field>
            </div>
            <Field label="Class applying for" name="classApplying" errors={e}><select name="classApplying" className={input} required>{CLASSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <EmailVerify mode="register" errors={e} />
            <Field label="Mobile number" name="phone" errors={e}><TextInput name="phone" type="tel" autoComplete="tel-national" required /></Field>
            <Field label="Password" name="password" errors={e}><TextInput name="password" type="password" autoComplete="new-password" required /></Field>
            <Field label="Confirm password" name="confirmPassword" errors={e}><TextInput name="confirmPassword" type="password" autoComplete="new-password" required /></Field>
            <label className="flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" name="consent" className="mt-1" /> I agree to the terms and privacy policy.</label>
            {e?.['consent']?.[0] && <p className="text-xs text-rose-700">{e['consent'][0]}</p>}
          </>)}
        </ApiForm>
        <p className="mt-4 text-center text-sm text-slate-600">Already have an account? <Link href="/login" className="font-semibold text-brand">Sign in</Link></p>
      </div>
    </main>
  )
}
