"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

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
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type SavedScrollState = {
  y: number;
  secId?: string;
  secOffset?: number;
};

function captureSectionScroll(): SavedScrollState {
  const y = Math.round(window.scrollY || 0);
  if (y <= 20) return { y: 0 };
  const probeY = 132;
  const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id], main article[id]"));
  let bestId = "";
  let bestOffset = 0;
  for (let i = 0; i < sections.length; i += 1) {
    const el = sections[i];
    if (!el || !el.id) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 24) continue;
    if (r.top <= probeY && r.bottom > probeY) {
      bestId = el.id;
      bestOffset = Math.round(probeY - r.top);
      break;
    }
    if (r.top <= probeY) {
      bestId = el.id;
      bestOffset = Math.round(probeY - r.top);
    }
  }
  return bestId ? { y, secId: bestId, secOffset: bestOffset } : { y };
}

function readSavedScroll(routeKey: string): SavedScrollState | null {
  try {
    const raw = sessionStorage.getItem(routeKey);
    if (!raw) return null;
    if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw) as SavedScrollState;
      return typeof parsed?.y === "number" ? parsed : null;
    }
    const y = Number(raw);
    return Number.isFinite(y) && y > 0 ? { y } : null;
  } catch {
    return null;
  }
}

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
    let saveTimer = 0;

    const writePos = () => {
      if (restoringRef.current || document.documentElement.classList.contains("gg-restoring-scroll")) return;
      try {
        sessionStorage.setItem(routeKey, JSON.stringify(captureSectionScroll()));
      } catch {}
    };

    const onVisChange = () => {
      if (document.visibilityState === "hidden") writePos();
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (saveTimer) window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(writePos, 80);
      });
    };

    const onLinkClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (href.startsWith("/") && !href.startsWith("/#")) writePos();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", writePos);
    window.addEventListener("beforeunload", writePos);
    document.addEventListener("visibilitychange", onVisChange);
    document.addEventListener("click", onLinkClick, true);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (saveTimer) window.clearTimeout(saveTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", writePos);
      window.removeEventListener("beforeunload", writePos);
      document.removeEventListener("visibilitychange", onVisChange);
      document.removeEventListener("click", onLinkClick, true);
    };
  }, [routeKey]);

  useIsoLayoutEffect(() => {
    if (typeof window === "undefined") return;
    let cancelTimer = 0;
    let settleTimer = 0;

    const instantScrollTo = (y: number) => {
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({ top: Math.max(0, y), left: 0, behavior: "auto" });
      root.style.scrollBehavior = prev;
    };

    const computeTargetY = (saved: SavedScrollState): number => {
      if (saved.secId) {
        const el = document.getElementById(saved.secId);
        if (el && el.getBoundingClientRect().height >= 24) {
          const anchorY = el.getBoundingClientRect().top + window.scrollY - 132 + (saved.secOffset || 0);
          return Math.max(0, Math.round(anchorY));
        }
      }
      return Math.max(0, saved.y);
    };

    const stopOnUserInput = () => {
      if (!restoringRef.current) return;
      restoringRef.current = false;
      if (cancelTimer) window.clearTimeout(cancelTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
    };

    const restoreSaved = () => {
      const saved = readSavedScroll(routeKey);
      if (!saved || (saved.y <= 0 && !saved.secId)) {
        document.documentElement.classList.remove("gg-restoring-scroll");
        restoringRef.current = false;
        return;
      }
      restoringRef.current = true;
      window.addEventListener("wheel", stopOnUserInput, { passive: true, once: true });
      window.addEventListener("touchstart", stopOnUserInput, { passive: true, once: true });
      window.addEventListener("keydown", stopOnUserInput, { passive: true, once: true });

      let attempts = 0;
      const tryRestore = () => {
        if (!restoringRef.current) return;
        attempts += 1;
        const isLoading = Boolean(document.querySelector('[data-gg-loading]'));
        const targetY = computeTargetY(saved);
        const maxScrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const clamped = Math.min(targetY, maxScrollable);
        if ((!isLoading && maxScrollable >= targetY - 40) || attempts >= 38) {
          if (Math.abs(window.scrollY - clamped) > 20) {
            instantScrollTo(clamped);
          }
          document.documentElement.classList.remove("gg-restoring-scroll");
          settleTimer = window.setTimeout(() => {
            if (!restoringRef.current) return;
            const settledY = computeTargetY(saved);
            const settledMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            const clampedSettled = Math.min(settledY, settledMax);
            if (Math.abs(window.scrollY - clampedSettled) > 20) {
              instantScrollTo(clampedSettled);
            }
            restoringRef.current = false;
          }, 120);
          return;
        }
        cancelTimer = window.setTimeout(tryRestore, 40);
      };

      tryRestore();
    };

    const cleanup = () => {
      restoringRef.current = false;
      if (cancelTimer) window.clearTimeout(cancelTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
      window.removeEventListener("wheel", stopOnUserInput);
      window.removeEventListener("touchstart", stopOnUserInput);
      window.removeEventListener("keydown", stopOnUserInput);
    };

    if (!didMountRef.current) {
      didMountRef.current = true;
      const navEntry = performance.getEntriesByType?.("navigation")?.[0] as PerformanceNavigationTiming | undefined;
      if (navEntry?.type === "reload" || navEntry?.type === "back_forward") {
        restoreSaved();
      } else {
        document.documentElement.classList.remove("gg-restoring-scroll");
      }
      return cleanup;
    }

    if (isPopRef.current) {
      isPopRef.current = false;
      restoreSaved();
    }
    return cleanup;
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
