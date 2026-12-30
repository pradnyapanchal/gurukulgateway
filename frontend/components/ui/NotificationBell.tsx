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
  meta?: Record<string, unknown>;
  readAt?: string;
  createdAt: string;
}

function playBellChime() {
  if (typeof window === "undefined") return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;
    const tones = [
      { freq: 880, start: 0, dur: 0.16 },
      { freq: 1174.66, start: 0.14, dur: 0.28 },
    ];
    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(t.freq, now + t.start);
      gain.gain.setValueAtTime(0.001, now + t.start);
      gain.gain.exponentialRampToValueAtTime(0.16, now + t.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }
    setTimeout(() => {
      ctx.close().catch(() => null);
    }, 600);
  } catch {
    /* ignore audio autoplay blocks */
  }
}

export function pushPanelNotification(title: string, body = "", link = "") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("gg:notify", { detail: { title, body, link } }),
  );
}

/** Bell + chime. Polls every 15s while visible and listens to instant panel change events; plays chime when new notifications arrive. */
export default function NotificationBell({ historyHref }: { historyHref?: string } = {}) {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [testing, setTesting] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    try {
      setMuted(localStorage.getItem("gurukul_bell_muted") === "true");
    } catch {}
  }, []);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("gurukul_bell_muted", String(next));
      } catch {}
      return next;
    });
  };

  const load = useCallback(async () => {
    try {
      const r = await api<{ data: Note[]; unread: number }>(`/notifications?_t=${Date.now()}`);
      const list = Array.isArray(r.data) ? r.data : [];
      setNotes((prev) => {
        const localUnread = prev.filter((x) => x._id.startsWith("local-") && !x.readAt);
        setUnread((r.unread ?? 0) + localUnread.length);
        return [...localUnread, ...list];
      });
      if (seen.current === null) {
        seen.current = new Set(list.map((n) => n._id));
        return;
      }
      const fresh = list.filter((n) => !seen.current!.has(n._id) && !n.readAt);
      fresh.forEach((n) => seen.current!.add(n._id));
      if (fresh.length) {
        if (!muted) playBellChime();
      }
    } catch {
      /* offline or signed out: keep the last list */
    }
  }, [muted]);

  useEffect(() => {
    void load();
    const check = () => {
      if (document.visibilityState === "visible") void load();
    };
    const onInstant = (ev: Event) => {
      const detail = (ev as CustomEvent<{ title: string; body?: string; link?: string }>).detail;
      if (!detail?.title) return;
      const localNote: Note = {
        _id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: "info",
        title: detail.title,
        body: detail.body || "",
        link: detail.link || "",
        createdAt: new Date().toISOString(),
      };
      setNotes((prev) => [localNote, ...prev].slice(0, 40));
      setUnread((u) => u + 1);
      if (!muted) playBellChime();
    };
    const onHistoryChange = () => {
      void load();
    };
    const t = setInterval(check, 15_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("gg:notify", onInstant);
    window.addEventListener("gg:history-updated", onHistoryChange);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("gg:notify", onInstant);
      window.removeEventListener("gg:history-updated", onHistoryChange);
    };
  }, [load, muted]);

  const go = async (n: Note) => {
    const wasUnread = !n.readAt;
    if (wasUnread) {
      const now = new Date().toISOString();
      setNotes((prev) => prev.map((x) => (x._id === n._id ? { ...x, readAt: now } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    if (!n._id.startsWith("local-")) {
      await api(`/notifications/${n._id}/read`, "POST").catch(() => null);
    }
    setOpen(false);
    void load();
    if (n.link) router.push(n.link);
  };

  const readAll = async () => {
    const now = new Date().toISOString();
    setNotes((prev) => prev.map((x) => ({ ...x, readAt: x.readAt || now })));
    setUnread(0);
    await api("/notifications/read-all", "POST").catch(() => null);
    void load();
  };

  const triggerTestBell = async () => {
    setTesting(true);
    try {
      await api("/notifications/test-bell", "POST");
      if (!muted) playBellChime();
      await load();
    } catch {
      /* ignore */
    } finally {
      setTesting(false);
    }
  };

  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [open]);

  return (
    <div ref={bellRef} className="relative">
      <button
        type="button"
        aria-label={`Notifications, ${unread} unread`}
        onClick={() => setOpen(!open)}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-(--ad-line) bg-white text-(--ad-muted) transition hover:text-(--ad-primary) cursor-pointer"
      >
        <IconBell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--ad-rose) px-1 text-[0.65rem] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-84 max-w-[92vw] rounded-2xl border border-(--ad-line) bg-white shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-(--ad-line) px-4 py-2.5">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                title={muted ? "Unmute bell sound" : "Mute bell sound"}
                className="text-xs px-1.5 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {muted ? "🔇" : "🔊"}
              </button>
              <button
                type="button"
                onClick={() => void triggerTestBell()}
                disabled={testing}
                className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer disabled:opacity-50"
              >
                {testing ? "..." : "Test Bell"}
              </button>
              {unread > 0 && (
                <button
                  type="button"
                  className="text-xs font-semibold text-(--ad-primary) cursor-pointer"
                  onClick={readAll}
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {notes.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-(--ad-muted)">
                Nothing yet. Updates appear here automatically.
              </li>
            )}
            {notes.map((n) => (
              <li key={n._id}>
                <button
                  type="button"
                  onClick={() => go(n)}
                  className={`block w-full px-4 py-2.5 text-left transition hover:bg-slate-50 cursor-pointer ${n.readAt ? "" : "bg-(--ad-primary-soft)/50"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-(--ad-ink)">
                      {n.title}
                    </p>
                    {!n.readAt && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-label="Unread" />
                    )}
                  </div>
                  <p className="text-xs text-(--ad-muted) mt-0.5">{n.body}</p>
                  {n.meta && (Boolean(n.meta["schoolName"]) || Boolean(n.meta["status"])) && (
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.68rem]">
                      {typeof n.meta["schoolName"] === "string" && n.meta["schoolName"] && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                          {n.meta["schoolName"]}
                        </span>
                      )}
                      {typeof n.meta["status"] === "string" && n.meta["status"] && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold uppercase text-blue-700">
                          {n.meta["status"].replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-[0.7rem] text-(--ad-muted)">
                    {new Date(n.createdAt).toLocaleString("en-IN")}
                  </p>
                </button>
              </li>
            ))}
          </ul>
          {historyHref && (
            <div className="border-t border-(--ad-line) px-4 py-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push(historyHref);
                }}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                View Full Notification History →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
