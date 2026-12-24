"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { SECTION_SLUGS } from "@/lib/sections";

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

export default function SiteChrome({
  top,
  bottom,
  children,
}: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
  const pathname = usePathname();

  // Keep refresh/hard-refresh anchored at top on initial mount only (never on JumpBar replaceState pathname updates).
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const slug = (pathname || "").replace(/^\/+|\/+$/g, "");
    if (!window.location.hash && !(SECTION_SLUGS as readonly string[]).includes(slug)) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, []);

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
      {top}
      <main className="flex-1 min-h-screen">{children}</main>
      {bottom}
    </>
  );
}
