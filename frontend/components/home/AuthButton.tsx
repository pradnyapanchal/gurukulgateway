"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type AppUser } from "@/lib/admin-api";
import { Arrow } from "./Icons";

const homeFor = (role: AppUser["role"]) =>
  role === "admin"
    ? "/super-admin"
    : role === "school_owner"
      ? "/owner/dashboard"
      : "/account";

const USER_STORAGE_KEY = "gg_user";

/**
 * Renders Login and "Get Started" (registration) buttons immediately (0ms delay),
 * without waiting for slow backend round-trips.
 *
 * Uses mounted hydration lock to guarantee 100% identical SSR & client initial render (0 hydration mismatch),
 * and wraps in a stable container div to preserve DOM tree structure.
 */
export default function AuthButton({
  mobile = false,
}: Readonly<{ mobile?: boolean }>) {
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);

  useEffect(() => {
    setMounted(true);

    // 1. Instant local cache check for returning users (0ms UI restoration)
    try {
      const cached = localStorage.getItem(USER_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as AppUser;
        if (parsed && parsed.firstName) {
          setUser(parsed);
        }
      }
    } catch {
      // localStorage unavailable or restricted
    }

    // 2. Validate session in background with backend (non-blocking)
    let active = true;
    api<{ data: AppUser | null }>("/auth/me")
      .then((r) => {
        if (!active) return;
        const liveUser = r.data ?? null;
        setUser(liveUser);
        try {
          if (liveUser) {
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(liveUser));
          } else {
            localStorage.removeItem(USER_STORAGE_KEY);
          }
        } catch {}
      })
      .catch(() => {
        if (!active) return;
        try {
          localStorage.removeItem(USER_STORAGE_KEY);
        } catch {}
      });

    return () => {
      active = false;
    };
  }, []);

  const logout = async () => {
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {}
    setUser(null);
    await api("/auth/logout", "POST").catch(() => null);
    router.refresh();
  };

  const getStarted =
    "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-linear-to-b from-[#2f63e8] to-[#1d4ed8] px-3 py-1.5 text-[0.72rem] font-semibold text-white shadow-lg shadow-blue-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/40 sm:gap-2 sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-[0.84rem] sm:font-bold";
  const base =
    "items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white text-[0.84rem] font-semibold transition duration-200 hover:border-brand hover:bg-blue-50 hover:text-brand";

  // During SSR and initial client hydration frame, render visitor state so SSR matches client 100%.
  // Once mounted, if a user session is active, it smoothly displays their profile.
  const activeUser = mounted ? user : null;

  if (mobile) {
    return activeUser ? (
      <div className="mt-3 flex gap-2 sm:hidden" suppressHydrationWarning>
        <Link
          href={homeFor(activeUser.role)}
          prefetch={true}
          className={`flex flex-1 justify-center py-3 ${base}`}
        >
          {activeUser.firstName}
        </Link>
        <button
          onClick={logout}
          className={`flex flex-1 justify-center py-3 ${base}`}
        >
          Log out
        </button>
      </div>
    ) : (
      <div className="mt-3 flex gap-2 sm:hidden" suppressHydrationWarning>
        <Link
          href="/login"
          prefetch={true}
          className={`flex flex-1 justify-center py-3 ${base}`}
        >
          Login
        </Link>
        <Link
          href="/register"
          prefetch={true}
          className={`flex flex-1 justify-center py-3 ${getStarted}`}
        >
          Get Started
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2" suppressHydrationWarning>
      {activeUser ? (
        <div className="hidden items-center gap-2 sm:flex">
          <Link
            href={homeFor(activeUser.role)}
            prefetch={true}
            className={`flex px-4 py-2.5 ${base}`}
          >
            Hi, {activeUser.firstName}
          </Link>
          <button onClick={logout} className={`flex px-4 py-2.5 ${base}`}>
            Log out
          </button>
        </div>
      ) : (
        <>
          <Link
            href="/login"
            prefetch={true}
            className={`hidden px-5 py-2.5 sm:flex ${base}`}
          >
            Login
          </Link>
          <Link
            href="/register"
            prefetch={true}
            className={getStarted}
          >
            Get Started <Arrow className="hidden h-3.5 w-3.5 sm:block" />
          </Link>
        </>
      )}
    </div>
  );
}
