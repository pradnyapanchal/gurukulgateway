// 'use client'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { ApiForm, Field, TextInput } from '@/components/admin/FormKit'
// import { api, type AppUser } from '@/lib/admin-api'

// /** Where to go after signing in: only a path on this site (blocks open redirects). */
// const nextPath = () => { const n = new URLSearchParams(window.location.search).get('next'); return n && n.startsWith('/') && !n.startsWith('//') ? n : null }

// export default function Login() {
//   const router = useRouter()
//   return (
//     <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
//       <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-blue-900/5">
//         <Link href="/home" className="text-sm font-medium text-brand">← Back to home</Link>
//         <h1 className="mt-3 text-2xl font-bold text-navy">Welcome back</h1>
//         <p className="mb-5 text-sm text-slate-500">Sign in to your GurukulGateway account.</p>
//         <ApiForm
//           path="/auth/login" submitLabel="Sign in"
//           onDone={() => api<{ data: AppUser }>('/auth/me').then((r) => router.push(nextPath() ?? (r.data.role === 'admin' ? '/admin' : r.data.role === 'school_owner' ? '/owner/dashboard' : '/account'))).catch(() => router.push('/account'))}
//         >
//           {(e) => (<>
//             <Field label="Email" name="email" errors={e}><TextInput name="email" type="email" autoComplete="username" required /></Field>
//             <Field label="Password" name="password" errors={e}><TextInput name="password" type="password" autoComplete="current-password" required /></Field>
//           </>)}
//         </ApiForm>
//         <p className="mt-5 text-center text-sm text-slate-600">New here? <Link href="/register" className="font-semibold text-brand">Create a parent account</Link></p>
//         <p className="mt-1 text-center text-sm text-slate-600">Own a school? <Link href="/owner/login" className="font-semibold text-brand">Owner sign in</Link> · <Link href="/school/register" className="font-semibold text-brand">Register your school</Link></p>
//       </div>
//     </main>
//   )
// }































// 'use client'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { ApiForm, Field, TextInput } from '@/components/admin/FormKit'
// import { api, type AppUser } from '@/lib/admin-api'

// /** Where to go after signing in: only a path on this site (blocks open redirects). */
// const nextPath = () => { const n = new URLSearchParams(window.location.search).get('next'); return n && n.startsWith('/') && !n.startsWith('//') ? n : null }

// export default function Login() {
//   const router = useRouter()
//   return (
//     <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
//       <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-blue-900/5">
//         <Link href="/home" className="text-sm font-medium text-brand">← Back to home</Link>
//         <h1 className="mt-3 text-2xl font-bold text-navy">Welcome back</h1>
//         <p className="mb-5 text-sm text-slate-500">Sign in to your GurukulGateway account.</p>
//         <ApiForm
//           path="/auth/login" submitLabel="Sign in"
//           onDone={() => api<{ data: AppUser }>('/auth/me').then((r) => router.push(nextPath() ?? (r.data.role === 'admin' ? '/admin' : r.data.role === 'school_owner' ? '/owner/dashboard' : '/account'))).catch(() => router.push('/account'))}
//         >
//           {(e) => (<>
//             <Field label="Email" name="email" errors={e}><TextInput name="email" type="email" autoComplete="username" required /></Field>
//             <Field label="Password" name="password" errors={e}><TextInput name="password" type="password" autoComplete="current-password" required /></Field>
//           </>)}
//         </ApiForm>
//         <p className="mt-5 text-center text-sm text-slate-600">New here? <Link href="/register" className="font-semibold text-brand">Create a parent account</Link></p>
//         <p className="mt-1 text-center text-sm text-slate-600">Own a school? <Link href="/owner/login" className="font-semibold text-brand">Owner sign in</Link> · <Link href="/school/register" className="font-semibold text-brand">Register your school</Link></p>
//       </div>
//     </main>
//   )
// }

































"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiForm, Field, TextInput } from "@/components/admin/FormKit";
import { api, type AppUser } from "@/lib/admin-api";

/** Where to go after signing in: only a path on this site (blocks open redirects). */
const nextPath = () => {
  const n = new URLSearchParams(window.location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : null;
};

export default function Login() {
  const router = useRouter();
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-blue-900/5">
        <Link href="/home" className="text-sm font-medium text-brand">
          ← Back to home
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-navy">Welcome back</h1>
        <p className="mb-5 text-sm text-slate-500">
          Sign in to your GurukulGateway account.
        </p>
        <ApiForm
          path="/auth/login"
          submitLabel="Sign in"
          onDone={() =>
            api<{ data: AppUser }>("/auth/me")
              .then((r) =>
                router.push(
                  nextPath() ??
                    (r.data.role === "admin" ? "/super-admin"
                    : r.data.role === "school_owner" ? "/owner/dashboard"
                    : "/account"),
                ),
              )
              .catch(() => router.push("/account"))
          }
        >
          {(e) => (
            <>
              <Field label="Email" name="email" errors={e}>
                <TextInput
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                />
              </Field>
              <Field label="Password" name="password" errors={e}>
                <TextInput
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </Field>
            </>
          )}
        </ApiForm>
        <p className="mt-5 text-center text-sm text-slate-600">
          New here?{" "}
          <Link href="/register" className="font-semibold text-brand">
            Create a parent account
          </Link>
        </p>
        <p className="mt-1 text-center text-sm text-slate-600">
          Own a school?{" "}
          <Link href="/owner/login" className="font-semibold text-brand">
            Owner sign in
          </Link>{" "}
          ·{" "}
          <Link href="/school/register" className="font-semibold text-brand">
            Register your school
          </Link>
        </p>
      </div>
    </main>
  );
}
