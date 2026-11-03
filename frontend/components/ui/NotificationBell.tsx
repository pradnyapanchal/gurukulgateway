// 'use client'
// import { useRouter } from 'next/navigation'
// import { useCallback, useEffect, useRef, useState } from 'react'
// import { api } from '@/lib/admin-api'
// import { IconBell } from '@/components/admin/icons'

// interface Note { _id: string; type: string; title: string; body: string; link?: string; readAt?: string; createdAt: string }

// /** Bell + pop-up. Polls every 10 s; any notification that arrives while the page is open slides in as a pop-up. */
// export default function NotificationBell() {
//   const router = useRouter()
//   const [notes, setNotes] = useState<Note[]>([]); const [unread, setUnread] = useState(0)
//   const [open, setOpen] = useState(false); const [popups, setPopups] = useState<Note[]>([])
//   const seen = useRef<Set<string> | null>(null)

//   const load = useCallback(async () => {
//     try {
//       const r = await api<{ data: Note[]; unread: number }>('/notifications')
//       setNotes(r.data); setUnread(r.unread)
//       if (seen.current === null) { seen.current = new Set(r.data.map((n) => n._id)); return } // first load: no pop-ups for old items
//       const fresh = r.data.filter((n) => !seen.current!.has(n._id) && !n.readAt)
//       fresh.forEach((n) => seen.current!.add(n._id))
//       if (fresh.length) { setPopups((p) => [...fresh, ...p].slice(0, 3)); fresh.forEach((n) => setTimeout(() => setPopups((p) => p.filter((x) => x._id !== n._id)), 7000)) }
//     } catch { /* offline or signed out: keep the last list */ }
//   }, [])
//   useEffect(() => { void load(); const t = setInterval(load, 10_000); return () => clearInterval(t) }, [load])

//   const go = async (n: Note) => { await api(`/notifications/${n._id}/read`, 'POST').catch(() => null); setOpen(false); setPopups((p) => p.filter((x) => x._id !== n._id)); void load(); if (n.link) router.push(n.link) }
//   const readAll = async () => { await api('/notifications/read-all', 'POST').catch(() => null); void load() }

//   return (
//     <div className="relative">
//       <button aria-label={`Notifications, ${unread} unread`} onClick={() => setOpen(!open)} className="relative grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-primary)">
//         <IconBell className="h-5 w-5" />
//         {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">{unread}</span>}
//       </button>
//       {open && (
//         <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-2xl border border-(--ad-line) bg-white shadow-xl">
//           <div className="flex items-center justify-between border-b border-(--ad-line) px-4 py-2.5"><p className="text-sm font-semibold">Notifications</p>{unread > 0 && <button className="text-xs font-semibold text-(--ad-primary)" onClick={readAll}>Mark all read</button>}</div>
//           <ul className="max-h-80 overflow-y-auto">
//             {notes.length === 0 && <li className="px-4 py-6 text-center text-sm text-(--ad-muted)">Nothing yet. Updates about your schools appear here.</li>}
//             {notes.map((n) => (
//               <li key={n._id}><button onClick={() => go(n)} className={`block w-full px-4 py-2.5 text-left transition hover:bg-slate-50 ${n.readAt ? '' : 'bg-(--ad-primary-soft)/50'}`}>
//                 <p className="text-sm font-semibold text-(--ad-ink)">{n.title}</p><p className="text-xs text-(--ad-muted)">{n.body}</p><p className="mt-0.5 text-[0.7rem] text-(--ad-muted)">{new Date(n.createdAt).toLocaleString('en-IN')}</p></button></li>))}
//           </ul>
//         </div>)}
//       <div className="pointer-events-none fixed right-4 top-20 z-[60] flex w-80 max-w-[90vw] flex-col gap-2" aria-live="polite">
//         {popups.map((n) => (
//           <button key={n._id} onClick={() => go(n)} className="pointer-events-auto rounded-2xl border border-(--ad-line) border-l-4 border-l-(--ad-primary) bg-white p-3 text-left shadow-xl">
//             <p className="text-sm font-semibold text-(--ad-ink)">{n.title}</p><p className="text-xs text-(--ad-muted)">{n.body}</p></button>))}
//       </div>
//     </div>
//   )
// }

"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/admin-api";
import { IconBell } from "@/components/admin/icons";

interface Note {
  _id: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  readAt?: string;
  createdAt: string;
}

/** Bell + pop-up. Checks once a minute while the tab is visible (and as soon as you come back to the tab); any notification that arrives while the page is open slides in as a pop-up. */
export default function NotificationBell() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [popups, setPopups] = useState<Note[]>([]);
  const seen = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await api<{ data: Note[]; unread: number }>("/notifications");
      setNotes(r.data);
      setUnread(r.unread);
      if (seen.current === null) {
        seen.current = new Set(r.data.map((n) => n._id));
        return;
      } // first load: no pop-ups for old items
      const fresh = r.data.filter(
        (n) => !seen.current!.has(n._id) && !n.readAt,
      );
      fresh.forEach((n) => seen.current!.add(n._id));
      if (fresh.length) {
        setPopups((p) => [...fresh, ...p].slice(0, 3));
        fresh.forEach((n) =>
          setTimeout(
            () => setPopups((p) => p.filter((x) => x._id !== n._id)),
            7000,
          ),
        );
      }
    } catch {
      /* offline or signed out: keep the last list */
    }
  }, []);
  useEffect(() => {
    void load();
    const check = () => {
      if (document.visibilityState === "visible") void load();
    };
    const t = setInterval(check, 60_000); // was every 10 s: too much load on the free Render server
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }, [load]);

  const go = async (n: Note) => {
    await api(`/notifications/${n._id}/read`, "POST").catch(() => null);
    setOpen(false);
    setPopups((p) => p.filter((x) => x._id !== n._id));
    void load();
    if (n.link) router.push(n.link);
  };
  const readAll = async () => {
    await api("/notifications/read-all", "POST").catch(() => null);
    void load();
  };

  return (
    <div className="relative">
      <button
        aria-label={`Notifications, ${unread} unread`}
        onClick={() => setOpen(!open)}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-primary)"
      >
        <IconBell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-2xl border border-(--ad-line) bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-(--ad-line) px-4 py-2.5">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 && (
              <button
                className="text-xs font-semibold text-(--ad-primary)"
                onClick={readAll}
              >
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {notes.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-(--ad-muted)">
                Nothing yet. Updates about your schools appear here.
              </li>
            )}
            {notes.map((n) => (
              <li key={n._id}>
                <button
                  onClick={() => go(n)}
                  className={`block w-full px-4 py-2.5 text-left transition hover:bg-slate-50 ${n.readAt ? "" : "bg-(--ad-primary-soft)/50"}`}
                >
                  <p className="text-sm font-semibold text-(--ad-ink)">
                    {n.title}
                  </p>
                  <p className="text-xs text-(--ad-muted)">{n.body}</p>
                  <p className="mt-0.5 text-[0.7rem] text-(--ad-muted)">
                    {new Date(n.createdAt).toLocaleString("en-IN")}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div
        className="pointer-events-none fixed right-4 top-20 z-[60] flex w-80 max-w-[90vw] flex-col gap-2"
        aria-live="polite"
      >
        {popups.map((n) => (
          <button
            key={n._id}
            onClick={() => go(n)}
            className="pointer-events-auto rounded-2xl border border-(--ad-line) border-l-4 border-l-(--ad-primary) bg-white p-3 text-left shadow-xl"
          >
            <p className="text-sm font-semibold text-(--ad-ink)">{n.title}</p>
            <p className="text-xs text-(--ad-muted)">{n.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

