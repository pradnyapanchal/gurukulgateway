"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode } from "react";

/** Pages that have their own full layout (super-admin console, owner portal, sign-in, account) do not get the public navbar and footer. */
const OWN_LAYOUT = [
  "/super-admin",
  "/admin",
  "/owner",
  "/login",
  "/register",
  "/account",
  "/school/register",
];

const GG_SCROLL_PREFIX = "gg_scroll_";

function ScrollRestorationManager() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : "";
  const routeKey = `${GG_SCROLL_PREFIX}${pathname}${search}`;
  const isPopRef = useRef(false);
  const restoringRef = useRef(false);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Prevent browser native scrollRestoration from jumping straight onto Footer while streaming skeletons mount.
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const onPop = () => {
      isPopRef.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;

    const writePos = () => {
      if (restoringRef.current) return;
      try {
        sessionStorage.setItem(routeKey, String(window.scrollY));
      } catch {}
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        writePos();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", writePos);
    window.addEventListener("beforeunload", writePos);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", writePos);
      window.removeEventListener("beforeunload", writePos);
    };
  }, [routeKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelTimer = 0;
    const restoreSaved = () => {
      if (window.location.hash) return;
      try {
        const saved = Number(sessionStorage.getItem(routeKey) || "0");
        if (saved <= 0) return;
        restoringRef.current = true;
        let attempts = 0;
        const tryRestore = () => {
          attempts += 1;
          const isLoading = Boolean(document.querySelector('[data-gg-loading]'));
          const maxScrollable = document.documentElement.scrollHeight - window.innerHeight;
          if (!isLoading && maxScrollable >= saved - 40) {
            window.scrollTo({ top: saved, left: 0, behavior: "auto" });
            restoringRef.current = false;
            return;
          }
          if (attempts < 15) {
            cancelTimer = window.setTimeout(tryRestore, 70);
          } else {
            restoringRef.current = false;
          }
        };
        cancelTimer = window.setTimeout(tryRestore, 40);
      } catch {
        restoringRef.current = false;
      }
    };

    if (!didMountRef.current) {
      didMountRef.current = true;
      const navEntry = performance.getEntriesByType?.("navigation")?.[0] as PerformanceNavigationTiming | undefined;
      if (navEntry?.type === "reload" || navEntry?.type === "back_forward") {
        restoreSaved();
      }
      return () => {
        if (cancelTimer) window.clearTimeout(cancelTimer);
      };
    }

    if (isPopRef.current) {
      isPopRef.current = false;
      restoreSaved();
    }
    return () => {
      if (cancelTimer) window.clearTimeout(cancelTimer);
    };
  }, [routeKey]);

  return null;
}

export default function SiteChrome({
  top,
  bottom,
  children,
}: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
  const pathname = usePathname();

  // Popups lock page scroll (body overflow: hidden) while open. If two popups overlap, the lock can be left behind
  // and the sticky navbar stops working. Whenever no popup is open, remove a leftover lock.
  useEffect(() => {
    const unlockIfNoPopup = () => {
      if (document.querySelector('[aria-modal="true"], [data-scroll-lock]'))
        return;
      if (document.body.style.overflow === "hidden") {
        document.body.style.removeProperty("overflow");
      }
      if (document.documentElement.style.overflow === "hidden") {
        document.documentElement.style.removeProperty("overflow");
      }
    };
    unlockIfNoPopup();
    const observer = new MutationObserver(unlockIfNoPopup);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["style"],
    });
    return () => observer.disconnect();
  }, [pathname]);

  if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return <>{children}</>;
  }

  return (
    <>
      <Suspense fallback={null}>
        <ScrollRestorationManager />
      </Suspense>
      {top}
      <main className="flex-1 min-h-[115vh]">{children}</main>
      {bottom}
    </>
  );
}
