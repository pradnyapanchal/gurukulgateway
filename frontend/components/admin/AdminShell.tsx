// 'use client'
// import Link from 'next/link'
// import { usePathname, useRouter } from 'next/navigation'
// import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
// import NotificationBell from '@/components/ui/NotificationBell'
// import PageLoader from '@/components/ui/Loading'
// import { api, type AppUser, type Stats } from '@/lib/admin-api'
// import { IconBell, IconClipboard, IconDashboard, IconLogout, IconMenu, IconSchool, IconShield, IconUsers } from './icons'

// type NavItem = { href: string; label: string; Icon: ComponentType<{ className?: string }>; count?: keyof Counts }
// type Counts = { pendingRegistrations: number; pendingSubmissions: number; pendingPhotos: number; newEnquiries: number }
// const GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> = [
//   { title: 'Overview', items: [{ href: '/admin', label: 'Dashboard', Icon: IconDashboard }] },
//   { title: 'Moderation', items: [
//     { href: '/admin/school-registrations', label: 'Registration approvals', Icon: IconClipboard, count: 'pendingRegistrations' },
//     { href: '/admin/submissions', label: 'School submissions', Icon: IconSchool, count: 'pendingSubmissions' },
//     { href: '/admin/photos', label: 'Photo approvals', Icon: IconClipboard, count: 'pendingPhotos' },
//     { href: '/admin/enquiries', label: 'Parent enquiries', Icon: IconBell, count: 'newEnquiries' },
//     { href: '/admin/admissions', label: 'Admissions', Icon: IconClipboard },
//   ] },
//   { title: 'Content', items: [
//     { href: '/admin/schools', label: 'Schools', Icon: IconSchool },
//     { href: '/admin/placements', label: 'Home sections', Icon: IconDashboard },
//   ] },
//   { title: 'People', items: [
//     { href: '/admin/users', label: 'Users and parents', Icon: IconUsers },
//     { href: '/admin/owners', label: 'Owner records', Icon: IconUsers },
//   ] },
// ]
// const DJANGO_ADMIN = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api').replace(/\/api\/?$/, '') + '/admin/'

// /** Gate + layout for every /admin page. The real protection is on the server; this only avoids showing an empty shell. */
// export default function AdminShell({ children }: Readonly<{ children: ReactNode }>) {
//   const path = usePathname()
//   const router = useRouter()
//   const [admin, setAdmin] = useState<AppUser | null>(null)
//   const [counts, setCounts] = useState<Counts>({ pendingRegistrations: 0, pendingSubmissions: 0, pendingPhotos: 0, newEnquiries: 0 })
//   const pending = counts.pendingRegistrations
//   const [open, setOpen] = useState(false)
//   const isLogin = path === '/admin/login'

//   useEffect(() => {
//     if (isLogin) return
//     api<{ data: AppUser }>('/auth/me')
//       .then((r) => { if (r.data.role === 'admin') setAdmin(r.data); else router.replace('/admin/login') })
//       .catch(() => router.replace('/admin/login'))
//   }, [isLogin, router])

//   // The bell shows the real number of registrations waiting for review.
//   useEffect(() => {
//     if (!admin) return
//     api<{ data: Stats }>('/admin/stats').then((r) => setCounts({ pendingRegistrations: r.data.pendingRegistrations, pendingSubmissions: r.data.pendingSubmissions ?? 0, pendingPhotos: r.data.pendingPhotos ?? 0, newEnquiries: r.data.newEnquiries ?? 0 })).catch(() => null)
//   }, [admin, path])

//   if (isLogin) return <div className="admin-surface min-h-screen">{children}</div>
//   if (!admin) return <div className="admin-surface"><PageLoader label="Signing you in" minHeight="100vh" /></div>

//   const logout = async () => { await api('/auth/logout', 'POST').catch(() => null); router.replace('/admin/login') }

//   return (
//     <div className="admin-surface min-h-screen md:flex">
//       {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-[#0f1b3d]/40 md:hidden" onClick={() => setOpen(false)} />}
//       <aside className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col overflow-y-auto p-5 text-white transition md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
//         <div className="mb-6 flex items-center gap-3">
//           <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20"><IconSchool className="h-6 w-6" /></span>
//           <div className="leading-tight"><p className="text-lg font-bold">GurukulGateway</p><p className="text-xs text-white/60">Admin console</p></div>
//         </div>
//         <nav aria-label="Main navigation" className="flex-1 space-y-5">
//           {GROUPS.map((g) => (
//             <div key={g.title}>
//               <p className="mb-1.5 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/40">{g.title}</p>
//               <div className="space-y-0.5">
//                 {g.items.map(({ href, label, Icon, count }) => {
//                   const active = href === '/admin' ? path === href : path.startsWith(href)
//                   const n = count ? counts[count] : 0
//                   return (
//                     <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined}
//                       className={`ad-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.9rem] font-medium transition ${active ? 'bg-white/12 text-white shadow-inner' : 'text-white/70 hover:bg-white/8 hover:text-white'}`}>
//                       <Icon className="h-5 w-5" />{label}
//                       {n > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1.5 text-[0.65rem] font-bold text-white">{n}</span>}
//                     </Link>
//                   )
//                 })}
//               </div>
//             </div>
//           ))}
//         </nav>
//         <a href={DJANGO_ADMIN} target="_blank" rel="noreferrer" className="mt-6 flex items-center gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm text-white/80 ring-1 ring-white/10 transition hover:bg-white/14 hover:text-white">
//           <IconShield className="h-5 w-5" /><span className="leading-tight"><b className="block text-white">Django admin</b><span className="text-xs text-white/60">Raw data, bulk actions</span></span>
//         </a>
//       </aside>

//       <div className="min-w-0 flex-1">
//         <header className="ad-glass sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-(--ad-line) px-4 py-3 md:px-8">
//           <button className="rounded-xl border border-(--ad-line) p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><IconMenu className="h-5 w-5" /></button>
//           <p className="hidden text-sm text-(--ad-muted) md:block">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
//           <div className="flex items-center gap-3">
//             <NotificationBell />
//             <Link href="/admin/school-registrations" aria-label={`${pending} registrations waiting for review`} className="relative grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-primary)">
//               <IconBell className="h-5 w-5" />
//               {pending > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">{pending}</span>}
//             </Link>
//             <div className="flex items-center gap-2.5 rounded-2xl border border-(--ad-line) bg-white py-1.5 pl-1.5 pr-3">
//               <span className="grid h-9 w-9 place-items-center rounded-xl bg-(--ad-primary-soft) text-sm font-bold text-(--ad-primary)">{admin.firstName[0]}{admin.lastName[0]}</span>
//               <div className="hidden leading-tight sm:block"><p className="text-sm font-semibold">{admin.firstName} {admin.lastName}</p><p className="text-xs text-(--ad-muted)">Administrator</p></div>
//             </div>
//             <button onClick={logout} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-rose)"><IconLogout className="h-5 w-5" /></button>
//           </div>
//         </header>
//         <main className="ad-fade p-4 md:p-8">{children}</main>
//       </div>
//     </div>
//   )
// }

















































// 'use client'
// import Link from 'next/link'
// import { usePathname, useRouter } from 'next/navigation'
// import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
// import NotificationBell from '@/components/ui/NotificationBell'
// import PageLoader from '@/components/ui/Loading'
// import { api, type AppUser, type Stats } from '@/lib/admin-api'
// import { IconBell, IconClipboard, IconDashboard, IconLogout, IconMenu, IconSchool, IconShield, IconUsers } from './icons'

// type NavItem = { href: string; label: string; Icon: ComponentType<{ className?: string }>; count?: keyof Counts }
// type Counts = { pendingRegistrations: number; pendingSubmissions: number; pendingPhotos: number; newEnquiries: number }
// const GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> = [
//   { title: 'Overview', items: [{ href: '/admin', label: 'Dashboard', Icon: IconDashboard }] },
//   { title: 'Moderation', items: [
//     { href: '/admin/school-registrations', label: 'Registration approvals', Icon: IconClipboard, count: 'pendingRegistrations' },
//     { href: '/admin/submissions', label: 'School submissions', Icon: IconSchool, count: 'pendingSubmissions' },
//     { href: '/admin/photos', label: 'Photo approvals', Icon: IconClipboard, count: 'pendingPhotos' },
//     { href: '/admin/enquiries', label: 'Parent enquiries', Icon: IconBell, count: 'newEnquiries' },
//     { href: '/admin/admissions', label: 'Admissions', Icon: IconClipboard },
//   ] },
//   { title: 'Content', items: [
//     { href: '/admin/schools', label: 'Schools', Icon: IconSchool },
//     { href: '/admin/placements', label: 'Home sections', Icon: IconDashboard },
//   ] },
//   { title: 'People', items: [
//     { href: '/admin/users', label: 'Users and parents', Icon: IconUsers },
//     { href: '/admin/owners', label: 'Owner records', Icon: IconUsers },
//   ] },
// ]
// const DJANGO_ADMIN = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api').replace(/\/api\/?$/, '') + '/admin/'

// /** Gate + layout for every /admin page. The real protection is on the server; this only avoids showing an empty shell. */
// export default function AdminShell({ children }: Readonly<{ children: ReactNode }>) {
//   const path = usePathname()
//   const router = useRouter()
//   const [admin, setAdmin] = useState<AppUser | null>(null)
//   const [counts, setCounts] = useState<Counts>({ pendingRegistrations: 0, pendingSubmissions: 0, pendingPhotos: 0, newEnquiries: 0 })
//   const pending = counts.pendingRegistrations
//   const [open, setOpen] = useState(false)
//   const isLogin = path === '/admin/login'

//   useEffect(() => {
//     if (isLogin) return
//     api<{ data: AppUser }>('/auth/me')
//       .then((r) => { if (r.data.role === 'admin') setAdmin(r.data); else router.replace('/admin/login') })
//       .catch(() => router.replace('/admin/login'))
//   }, [isLogin, router])

//   // The bell shows the real number of registrations waiting for review.
//   useEffect(() => {
//     if (!admin) return
//     api<{ data: Stats }>('/admin/stats').then((r) => setCounts({ pendingRegistrations: r.data.pendingRegistrations, pendingSubmissions: r.data.pendingSubmissions ?? 0, pendingPhotos: r.data.pendingPhotos ?? 0, newEnquiries: r.data.newEnquiries ?? 0 })).catch(() => null)
//   }, [admin, path])

//   if (isLogin) return <div className="admin-surface min-h-screen">{children}</div>
//   if (!admin) return <div className="admin-surface"><PageLoader label="Signing you in" minHeight="100vh" /></div>

//   const logout = async () => { await api('/auth/logout', 'POST').catch(() => null); router.replace('/admin/login') }

//   return (
//     <div className="admin-surface min-h-screen md:flex">
//       {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-[#0f1b3d]/40 md:hidden" onClick={() => setOpen(false)} />}
//       <aside className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col overflow-y-auto p-5 text-white transition md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
//         <div className="mb-6 flex items-center gap-3">
//           <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20"><IconSchool className="h-6 w-6" /></span>
//           <div className="leading-tight"><p className="text-lg font-bold">GurukulGateway</p><p className="text-xs text-white/60">Admin console</p></div>
//         </div>
//         <nav aria-label="Main navigation" className="flex-1 space-y-5">
//           {GROUPS.map((g) => (
//             <div key={g.title}>
//               <p className="mb-1.5 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/40">{g.title}</p>
//               <div className="space-y-0.5">
//                 {g.items.map(({ href, label, Icon, count }) => {
//                   const active = href === '/admin' ? path === href : path.startsWith(href)
//                   const n = count ? counts[count] : 0
//                   return (
//                     <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined}
//                       className={`ad-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.9rem] font-medium transition ${active ? 'bg-white/12 text-white shadow-inner' : 'text-white/70 hover:bg-white/8 hover:text-white'}`}>
//                       <Icon className="h-5 w-5" />{label}
//                       {n > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1.5 text-[0.65rem] font-bold text-white">{n}</span>}
//                     </Link>
//                   )
//                 })}
//               </div>
//             </div>
//           ))}
//         </nav>
//         <a href={DJANGO_ADMIN} target="_blank" rel="noreferrer" className="mt-6 flex items-center gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm text-white/80 ring-1 ring-white/10 transition hover:bg-white/14 hover:text-white">
//           <IconShield className="h-5 w-5" /><span className="leading-tight"><b className="block text-white">Django admin</b><span className="text-xs text-white/60">Raw data, bulk actions</span></span>
//         </a>
//       </aside>

//       <div className="min-w-0 flex-1">
//         <header className="ad-glass sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-(--ad-line) px-4 py-3 md:px-8">
//           <button className="rounded-xl border border-(--ad-line) p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><IconMenu className="h-5 w-5" /></button>
//           <p className="hidden text-sm text-(--ad-muted) md:block">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
//           <div className="flex items-center gap-3">
//             <NotificationBell />
//             <Link href="/admin/school-registrations" aria-label={`${pending} registrations waiting for review`} className="relative grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-primary)">
//               <IconBell className="h-5 w-5" />
//               {pending > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">{pending}</span>}
//             </Link>
//             <div className="flex items-center gap-2.5 rounded-2xl border border-(--ad-line) bg-white py-1.5 pl-1.5 pr-3">
//               <span className="grid h-9 w-9 place-items-center rounded-xl bg-(--ad-primary-soft) text-sm font-bold text-(--ad-primary)">{admin.firstName[0]}{admin.lastName[0]}</span>
//               <div className="hidden leading-tight sm:block"><p className="text-sm font-semibold">{admin.firstName} {admin.lastName}</p><p className="text-xs text-(--ad-muted)">Administrator</p></div>
//             </div>
//             <button onClick={logout} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-rose)"><IconLogout className="h-5 w-5" /></button>
//           </div>
//         </header>
//         <main className="ad-fade p-4 md:p-8">{children}</main>
//       </div>
//     </div>
//   )
// }

"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import NotificationBell from "@/components/ui/NotificationBell";
import PageLoader from "@/components/ui/Loading";
import { api, type AppUser, type Stats } from "@/lib/admin-api";
import {
  IconBell,
  IconClipboard,
  IconDashboard,
  IconLogout,
  IconMenu,
  IconSchool,
  IconShield,
  IconUsers,
} from "./icons";

type NavItem = {
  href: string;
  label: string;
  Icon: ComponentType<{ className?: string }>;
  count?: keyof Counts;
};
type Counts = {
  pendingRegistrations: number;
  pendingSubmissions: number;
  pendingPhotos: number;
  newEnquiries: number;
};
const GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> =
  [
    {
      title: "Overview",
      items: [{ href: "/admin", label: "Dashboard", Icon: IconDashboard }],
    },
    {
      title: "Moderation",
      items: [
        {
          href: "/admin/school-registrations",
          label: "Registration approvals",
          Icon: IconClipboard,
          count: "pendingRegistrations",
        },
        {
          href: "/admin/submissions",
          label: "School submissions",
          Icon: IconSchool,
          count: "pendingSubmissions",
        },
        {
          href: "/admin/photos",
          label: "Photo approvals",
          Icon: IconClipboard,
          count: "pendingPhotos",
        },
        {
          href: "/admin/enquiries",
          label: "Parent enquiries",
          Icon: IconBell,
          count: "newEnquiries",
        },
        { href: "/admin/admissions", label: "Admissions", Icon: IconClipboard },
      ],
    },
    {
      title: "Content",
      items: [
        { href: "/admin/schools", label: "Schools", Icon: IconSchool },
        { href: "/admin/schools", label: "Schools", Icon: IconSchool },
        { href: "/admin/seo", label: "SEO titles", Icon: IconDashboard },

        {
          href: "/admin/placements",
          label: "Home sections",
          Icon: IconDashboard,
        },
      ],
    },
    {
      title: "People",
      items: [
        { href: "/admin/users", label: "Users and parents", Icon: IconUsers },
        { href: "/admin/owners", label: "Owner records", Icon: IconUsers },
      ],
    },
  ];
const DJANGO_ADMIN =
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api").replace(
    /\/api\/?$/,
    "",
  ) + "/admin/";

/** Gate + layout for every /admin page. The real protection is on the server; this only avoids showing an empty shell. */
export default function AdminShell({
  children,
}: Readonly<{ children: ReactNode }>) {
  const path = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AppUser | null>(null);
  const [counts, setCounts] = useState<Counts>({
    pendingRegistrations: 0,
    pendingSubmissions: 0,
    pendingPhotos: 0,
    newEnquiries: 0,
  });
  const pending = counts.pendingRegistrations;
  const [open, setOpen] = useState(false);
  const isLogin = path === "/admin/login";

  useEffect(() => {
    if (isLogin) return;
    api<{ data: AppUser }>("/auth/me")
      .then((r) => {
        if (r.data.role === "admin") setAdmin(r.data);
        else router.replace("/admin/login");
      })
      .catch(() => router.replace("/admin/login"));
  }, [isLogin, router]);

  // The bell shows the real number of registrations waiting for review.
  useEffect(() => {
    if (!admin) return;
    api<{ data: Stats }>("/admin/stats")
      .then((r) =>
        setCounts({
          pendingRegistrations: r.data.pendingRegistrations,
          pendingSubmissions: r.data.pendingSubmissions ?? 0,
          pendingPhotos: r.data.pendingPhotos ?? 0,
          newEnquiries: r.data.newEnquiries ?? 0,
        }),
      )
      .catch(() => null);
  }, [admin, path]);

  if (isLogin)
    return <div className="admin-surface min-h-screen">{children}</div>;
  if (!admin)
    return (
      <div className="admin-surface">
        <PageLoader label="Signing you in" minHeight="100vh" />
      </div>
    );

  const logout = async () => {
    await api("/auth/logout", "POST").catch(() => null);
    router.replace("/admin/login");
  };

  return (
    <div className="admin-surface min-h-screen md:flex">
      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-[#0f1b3d]/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={`ad-sidebar fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col overflow-y-auto p-4 text-white transition md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
            <IconSchool className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="text-lg font-bold">GurukulGateway</p>
            <p className="text-xs text-white/60">Admin console</p>
          </div>
        </div>
        <nav aria-label="Main navigation" className="flex-1 space-y-5">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="mb-1.5 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/40">
                {g.title}
              </p>
              <div className="space-y-0.5">
                {g.items.map(({ href, label, Icon, count }) => {
                  const active =
                    href === "/admin" ? path === href : path.startsWith(href);
                  const n = count ? counts[count] : 0;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`ad-nav-link flex items-center gap-3 rounded-lg px-3 py-2 text-[0.8125rem] font-medium transition ${active ? "bg-white/12 text-white shadow-inner" : "text-white/70 hover:bg-white/8 hover:text-white"}`}
                    >
                      <Icon className="h-5 w-5" />
                      {label}
                      {n > 0 && (
                        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1.5 text-[0.65rem] font-bold text-white">
                          {n}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <a
          href={DJANGO_ADMIN}
          target="_blank"
          rel="noreferrer"
          className="mt-6 flex items-center gap-3 rounded-xl bg-white/8 px-3.5 py-3 text-[0.8125rem] text-white/80 ring-1 ring-white/10 transition hover:bg-white/14 hover:text-white"
        >
          <IconShield className="h-5 w-5" />
          <span className="leading-tight">
            <b className="block text-white">Django admin</b>
            <span className="text-xs text-white/60">
              Raw data, bulk actions
            </span>
          </span>
        </a>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="ad-glass sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-(--ad-line) px-4 py-2.5 sm:px-6 lg:px-8">
          <button
            className="grid h-10 w-10 place-items-center rounded-lg border border-(--ad-line) bg-white md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <IconMenu className="h-5 w-5" />
          </button>
          <p className="hidden text-sm text-(--ad-muted) md:block">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link
              href="/admin/school-registrations"
              aria-label={`${pending} registrations waiting for review`}
              className="relative grid h-10 w-10 place-items-center rounded-lg border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-primary)"
            >
              <IconBell className="h-5 w-5" />
              {pending > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">
                  {pending}
                </span>
              )}
            </Link>
            <div className="flex items-center gap-2.5 rounded-xl border border-(--ad-line) bg-white py-1 pl-1 pr-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-(--ad-primary-soft) text-xs font-bold text-(--ad-primary)">
                {admin.firstName[0]}
                {admin.lastName[0]}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold">
                  {admin.firstName} {admin.lastName}
                </p>
                <p className="text-xs text-(--ad-muted)">Administrator</p>
              </div>
            </div>
            <button
              onClick={logout}
              aria-label="Log out"
              className="grid h-10 w-10 place-items-center rounded-lg border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-rose)"
            >
              <IconLogout className="h-5 w-5" />
            </button>
          </div>
        </header>
        <main className="ad-fade mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
