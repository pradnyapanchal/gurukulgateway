// 'use client'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { useEffect, useState } from 'react'
// import { api, type AppUser } from '@/lib/admin-api'
// import { Arrow } from './Icons'

// const homeFor = (role: AppUser['role']) => (role === 'admin' ? '/admin' : role === 'school_owner' ? '/owner/dashboard' : '/account')

// /** Shows Login + one "Get Started" button (it IS the register button) for visitors, and the user's name + Log out once signed in (read from the database session). */
// export default function AuthButton({ mobile = false }: Readonly<{ mobile?: boolean }>) {
//   const router = useRouter()
//   const [user, setUser] = useState<AppUser | null | undefined>(undefined)

//   useEffect(() => { api<{ data: AppUser }>('/auth/me').then((r) => setUser(r.data)).catch(() => setUser(null)) }, [])

//   const logout = async () => { await api('/auth/logout', 'POST').catch(() => null); setUser(null); router.refresh() }
//   const getStarted = 'flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] px-3 py-1.5 text-[0.72rem] font-semibold text-white shadow-lg shadow-blue-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/40 sm:gap-2 sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-[0.84rem] sm:font-bold'
//   const base = 'items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white text-[0.84rem] font-semibold transition duration-200 hover:border-brand hover:bg-blue-50 hover:text-brand'

//   if (user === undefined) return null // still checking the session
//   if (mobile) {
//     return user
//       ? <div className="mt-3 flex gap-2 sm:hidden"><Link href={homeFor(user.role)} className={`flex flex-1 justify-center py-3 ${base}`}>{user.firstName}</Link><button onClick={logout} className={`flex flex-1 justify-center py-3 ${base}`}>Log out</button></div>
//       : <div className="mt-3 flex gap-2 sm:hidden"><Link href="/login" className={`flex flex-1 justify-center py-3 ${base}`}>Login</Link></div>
//   }
//   return user ? (
//     <div className="hidden items-center gap-2 sm:flex">
//       <Link href={homeFor(user.role)} className={`flex px-4 py-2.5 ${base}`}>Hi, {user.firstName}</Link>
//       <button onClick={logout} className={`flex px-4 py-2.5 ${base}`}>Log out</button>
//     </div>
//   ) : (
//     <>
//       <Link href="/login" className={`hidden px-5 py-2.5 sm:flex ${base}`}>Login</Link>
//       <Link href="/register" className={getStarted}>Get Started <Arrow className="hidden h-3.5 w-3.5 sm:block" /></Link>
//     </>
//   )
// }























// 'use client'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { useEffect, useState } from 'react'
// import { api, type AppUser } from '@/lib/admin-api'
// import { Arrow } from './Icons'

// const homeFor = (role: AppUser['role']) => (role === 'admin' ? '/admin' : role === 'school_owner' ? '/owner/dashboard' : '/account')

// /** Shows Login + one "Get Started" button (it IS the register button) for visitors, and the user's name + Log out once signed in (read from the database session). */
// export default function AuthButton({ mobile = false }: Readonly<{ mobile?: boolean }>) {
//   const router = useRouter()
//   const [user, setUser] = useState<AppUser | null | undefined>(undefined)

//   useEffect(() => { api<{ data: AppUser }>('/auth/me').then((r) => setUser(r.data)).catch(() => setUser(null)) }, [])

//   const logout = async () => { await api('/auth/logout', 'POST').catch(() => null); setUser(null); router.refresh() }
//   const getStarted = 'flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] px-3 py-1.5 text-[0.72rem] font-semibold text-white shadow-lg shadow-blue-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/40 sm:gap-2 sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-[0.84rem] sm:font-bold'
//   const base = 'items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white text-[0.84rem] font-semibold transition duration-200 hover:border-brand hover:bg-blue-50 hover:text-brand'

//   if (user === undefined) return null // still checking the session
//   if (mobile) {
//     return user
//       ? <div className="mt-3 flex gap-2 sm:hidden"><Link href={homeFor(user.role)} className={`flex flex-1 justify-center py-3 ${base}`}>{user.firstName}</Link><button onClick={logout} className={`flex flex-1 justify-center py-3 ${base}`}>Log out</button></div>
//       : <div className="mt-3 flex gap-2 sm:hidden"><Link href="/login" className={`flex flex-1 justify-center py-3 ${base}`}>Login</Link></div>
//   }
//   return user ? (
//     <div className="hidden items-center gap-2 sm:flex">
//       <Link href={homeFor(user.role)} className={`flex px-4 py-2.5 ${base}`}>Hi, {user.firstName}</Link>
//       <button onClick={logout} className={`flex px-4 py-2.5 ${base}`}>Log out</button>
//     </div>
//   ) : (
//     <>
//       <Link href="/login" className={`hidden px-5 py-2.5 sm:flex ${base}`}>Login</Link>
//       <Link href="/register" className={getStarted}>Get Started <Arrow className="hidden h-3.5 w-3.5 sm:block" /></Link>
//     </>
//   )
// }



























"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type AppUser } from "@/lib/admin-api";
import { Arrow } from "./Icons";

const homeFor = (role: AppUser["role"]) =>
  role === "admin" ? "/super-admin"
  : role === "school_owner" ? "/owner/dashboard"
  : "/account";
/** Shows Login + one "Get Started" button (it IS the register button) for visitors, and the user's name + Log out once signed in (read from the database session). */
export default function AuthButton({
  mobile = false,
}: Readonly<{ mobile?: boolean }>) {
  const router = useRouter();
  const [user, setUser] = useState<AppUser | null | undefined>(undefined);

  useEffect(() => {
    api<{ data: AppUser | null }>("/auth/me")
      .then((r) => setUser(r.data ?? null))
      .catch(() => setUser(null));
  }, []);

  const logout = async () => {
    await api("/auth/logout", "POST").catch(() => null);
    setUser(null);
    router.refresh();
  };
  const getStarted =
    "flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] px-3 py-1.5 text-[0.72rem] font-semibold text-white shadow-lg shadow-blue-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/40 sm:gap-2 sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-[0.84rem] sm:font-bold";
  const base =
    "items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white text-[0.84rem] font-semibold transition duration-200 hover:border-brand hover:bg-blue-50 hover:text-brand";

  if (user === undefined) return null; // still checking the session
  if (mobile) {
    return user ?
        <div className="mt-3 flex gap-2 sm:hidden">
          <Link
            href={homeFor(user.role)}
            className={`flex flex-1 justify-center py-3 ${base}`}
          >
            {user.firstName}
          </Link>
          <button
            onClick={logout}
            className={`flex flex-1 justify-center py-3 ${base}`}
          >
            Log out
          </button>
        </div>
      : <div className="mt-3 flex gap-2 sm:hidden">
          <Link
            href="/login"
            className={`flex flex-1 justify-center py-3 ${base}`}
          >
            Login
          </Link>
        </div>;
  }
  return user ?
      <div className="hidden items-center gap-2 sm:flex">
        <Link href={homeFor(user.role)} className={`flex px-4 py-2.5 ${base}`}>
          Hi, {user.firstName}
        </Link>
        <button onClick={logout} className={`flex px-4 py-2.5 ${base}`}>
          Log out
        </button>
      </div>
    : <>
        <Link href="/login" className={`hidden px-5 py-2.5 sm:flex ${base}`}>
          Login
        </Link>
        <Link href="/register" className={getStarted}>
          Get Started <Arrow className="hidden h-3.5 w-3.5 sm:block" />
        </Link>
      </>;
}
