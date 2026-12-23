"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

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

  // Keep refresh/hard-refresh anchored at top (unless a #section hash is present) so the page never jumps to the footer.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, [pathname]);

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
      childList: true,
      subtree: true,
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
