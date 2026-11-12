// 'use client'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { useEffect } from 'react'
// import { Badge, btn, Card, State, useLoad } from '@/components/admin/ui'
// import { api, type AppUser, type Registration } from '@/lib/admin-api'

// const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')

// /** The signed-in user's own account, read from the database. School owners also see their registration status. */
// export default function Account() {
//   const router = useRouter()
//   const { data, error, loading } = useLoad(async () => {
//     const user = (await api<{ data: AppUser }>('/auth/me')).data
//     const regs = user.role === 'school_owner' ? (await api<{ data: Registration[] }>('/school-registrations/mine')).data : []
//     return { user, regs }
//   }, [], 15_000)

//   // Not signed in: go to the login page.
//   const signedOut = Boolean(error && /sign in/i.test(error))
//   useEffect(() => { if (signedOut) router.replace('/login') }, [signedOut, router])
//   if (signedOut) return null

//   const logout = async () => { await api('/auth/logout', 'POST').catch(() => null); router.replace('/login') }

//   return (
//     <main className="bg-(--ad-bg) text-(--ad-ink) min-h-screen p-4 md:p-8">
//       <div className="mx-auto max-w-3xl space-y-5">
//         <div className="flex items-center justify-between"><Link href="/home" className="text-sm font-medium text-brand">← Back to home</Link><button className={btn} onClick={logout}>Log out</button></div>
//         <State loading={loading && !data} error={error}>
//           {data && (<>
//             <Card title={`Hello, ${data.user.firstName}!`}>
//               <dl className="grid gap-3 text-sm sm:grid-cols-2">
//                 <div><dt className="text-slate-500">Name</dt><dd className="font-medium">{data.user.firstName} {data.user.lastName}</dd></div>
//                 <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{data.user.email}</dd></div>
//                 <div><dt className="text-slate-500">Mobile</dt><dd className="font-medium">{data.user.phone ?? '-'}</dd></div>
//                 <div><dt className="text-slate-500">Account type</dt><dd className="font-medium">{data.user.role.replace('_', ' ')}</dd></div>
//                 {data.user.classApplying && <div><dt className="text-slate-500">Class applying for</dt><dd className="font-medium">{data.user.classApplying}</dd></div>}
//                 <div><dt className="text-slate-500">Member since</dt><dd className="font-medium">{fmt(data.user.createdAt)}</dd></div>
//               </dl>
//               {data.user.role === 'parent' && <Link href="/account/applications" className="mt-4 inline-block text-sm font-semibold text-brand">My admission applications →</Link>}
//               {data.user.role === 'admin' && <Link href="/admin" className="mt-4 inline-block text-sm font-semibold text-brand">Open admin panel →</Link>}
//             </Card>
//             {data.user.role === 'school_owner' && (
//               <Card title="Your school registrations">
//                 <State loading={false} error={null} empty={data.regs.length === 0}>
//                   <ul className="space-y-3">{data.regs.map((r) => (
//                     <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-(--ad-line) p-3">
//                       <div><p className="font-medium">{r.schoolName}</p><p className="text-xs text-slate-500">Submitted {fmt(r.createdAt)} · {r.city}</p>{r.reviewNote && <p className="mt-1 text-xs text-slate-600">Note from admin: {r.reviewNote}</p>}</div>
//                       <Badge value={r.status} />
//                     </li>
//                   ))}</ul>
//                 </State>
//               </Card>
//             )}
//           </>)}
//         </State>
//       </div>
//     </main>
//   )
// }
























// 'use client'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { useEffect } from 'react'
// import { Badge, btn, Card, State, useLoad } from '@/components/admin/ui'
// import { api, type AppUser, type Registration } from '@/lib/admin-api'

// const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')

// /** The signed-in user's own account, read from the database. School owners also see their registration status. */
// export default function Account() {
//   const router = useRouter()
//   const { data, error, loading } = useLoad(async () => {
//     const user = (await api<{ data: AppUser }>('/auth/me')).data
//     const regs = user.role === 'school_owner' ? (await api<{ data: Registration[] }>('/school-registrations/mine')).data : []
//     return { user, regs }
//   }, [], 15_000)

//   // Not signed in: go to the login page.
//   const signedOut = Boolean(error && /sign in/i.test(error))
//   useEffect(() => { if (signedOut) router.replace('/login') }, [signedOut, router])
//   if (signedOut) return null

//   const logout = async () => { await api('/auth/logout', 'POST').catch(() => null); router.replace('/login') }

//   return (
//     <main className="bg-(--ad-bg) text-(--ad-ink) min-h-screen p-4 md:p-8">
//       <div className="mx-auto max-w-3xl space-y-5">
//         <div className="flex items-center justify-between"><Link href="/home" className="text-sm font-medium text-brand">← Back to home</Link><button className={btn} onClick={logout}>Log out</button></div>
//         <State loading={loading && !data} error={error}>
//           {data && (<>
//             <Card title={`Hello, ${data.user.firstName}!`}>
//               <dl className="grid gap-3 text-sm sm:grid-cols-2">
//                 <div><dt className="text-slate-500">Name</dt><dd className="font-medium">{data.user.firstName} {data.user.lastName}</dd></div>
//                 <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{data.user.email}</dd></div>
//                 <div><dt className="text-slate-500">Mobile</dt><dd className="font-medium">{data.user.phone ?? '-'}</dd></div>
//                 <div><dt className="text-slate-500">Account type</dt><dd className="font-medium">{data.user.role.replace('_', ' ')}</dd></div>
//                 {data.user.classApplying && <div><dt className="text-slate-500">Class applying for</dt><dd className="font-medium">{data.user.classApplying}</dd></div>}
//                 <div><dt className="text-slate-500">Member since</dt><dd className="font-medium">{fmt(data.user.createdAt)}</dd></div>
//               </dl>
//               {data.user.role === 'parent' && <Link href="/account/applications" className="mt-4 inline-block text-sm font-semibold text-brand">My admission applications →</Link>}
//               {data.user.role === 'admin' && <Link href="/admin" className="mt-4 inline-block text-sm font-semibold text-brand">Open admin panel →</Link>}
//             </Card>
//             {data.user.role === 'school_owner' && (
//               <Card title="Your school registrations">
//                 <State loading={false} error={null} empty={data.regs.length === 0}>
//                   <ul className="space-y-3">{data.regs.map((r) => (
//                     <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-(--ad-line) p-3">
//                       <div><p className="font-medium">{r.schoolName}</p><p className="text-xs text-slate-500">Submitted {fmt(r.createdAt)} · {r.city}</p>{r.reviewNote && <p className="mt-1 text-xs text-slate-600">Note from admin: {r.reviewNote}</p>}</div>
//                       <Badge value={r.status} />
//                     </li>
//                   ))}</ul>
//                 </State>
//               </Card>
//             )}
//           </>)}
//         </State>
//       </div>
//     </main>
//   )
// }







































"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Badge, btn, Card, State, useLoad } from "@/components/admin/ui";
import { api, type AppUser, type Registration } from "@/lib/admin-api";

const fmt = (iso?: string) =>
  iso ?
    new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  : "-";

/** The signed-in user's own account, read from the database. School owners also see their registration status. */
export default function Account() {
  const router = useRouter();
  const { data, error, loading } = useLoad(
    async () => {
      const user = (await api<{ data: AppUser | null }>("/auth/me")).data;
      if (!user) throw new Error("Please sign in to view your account.");
      const regs =
        user.role === "school_owner" ?
          (await api<{ data: Registration[] }>("/school-registrations/mine"))
            .data
        : [];
      return { user, regs };
    },
    [],
    15_000,
  );

  // Not signed in: go to the login page.
  const signedOut = Boolean(error && /sign in/i.test(error));
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);
  if (signedOut) return null;

  const logout = async () => {
    await api("/auth/logout", "POST").catch(() => null);
    router.replace("/login");
  };

  return (
    <main className="bg-(--ad-bg) text-(--ad-ink) min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/home" className="text-sm font-medium text-brand">
            ← Back to home
          </Link>
          <button className={btn} onClick={logout}>
            Log out
          </button>
        </div>
        <State loading={loading && !data} error={error}>
          {data && (
            <>
              <Card title={`Hello, ${data.user.firstName}!`}>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Name</dt>
                    <dd className="font-medium">
                      {data.user.firstName} {data.user.lastName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-medium">{data.user.email}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Mobile</dt>
                    <dd className="font-medium">{data.user.phone ?? "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Account type</dt>
                    <dd className="font-medium">
                      {data.user.role.replace("_", " ")}
                    </dd>
                  </div>
                  {data.user.classApplying && (
                    <div>
                      <dt className="text-slate-500">Class applying for</dt>
                      <dd className="font-medium">{data.user.classApplying}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-slate-500">Member since</dt>
                    <dd className="font-medium">{fmt(data.user.createdAt)}</dd>
                  </div>
                </dl>
                {data.user.role === "parent" && (
                  <Link
                    href="/account/applications"
                    className="mt-4 inline-block text-sm font-semibold text-brand"
                  >
                    My admission applications →
                  </Link>
                )}
                {data.user.role === "admin" && (
                  <Link
                    href="/super-admin"
                    className="mt-4 inline-block text-sm font-semibold text-brand"
                  >
                    Open admin panel →
                  </Link>
                )}
              </Card>
              {data.user.role === "school_owner" && (
                <Card title="Your school registrations">
                  <State
                    loading={false}
                    error={null}
                    empty={data.regs.length === 0}
                  >
                    <ul className="space-y-3">
                      {data.regs.map((r) => (
                        <li
                          key={r.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-(--ad-line) p-3"
                        >
                          <div>
                            <p className="font-medium">{r.schoolName}</p>
                            <p className="text-xs text-slate-500">
                              Submitted {fmt(r.createdAt)} · {r.city}
                            </p>
                            {r.reviewNote && (
                              <p className="mt-1 text-xs text-slate-600">
                                Note from admin: {r.reviewNote}
                              </p>
                            )}
                          </div>
                          <Badge value={r.status} />
                        </li>
                      ))}
                    </ul>
                  </State>
                </Card>
              )}
            </>
          )}
        </State>
      </div>
    </main>
  );
}
