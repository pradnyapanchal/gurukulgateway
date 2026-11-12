// // 'use client'
// // import { usePathname } from 'next/navigation'
// // import type { ReactNode } from 'react'

// // /** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
// // const OWN_LAYOUT = ['/admin', '/login', '/register', '/account', '/school/register', '/owner/login', '/owner/dashboard']

// // export default function SiteChrome({ top, bottom, children }: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
// //   const pathname = usePathname()
// //   if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return <>{children}</>
// //   return (<>{top}<main>{children}</main>{bottom}</>)
// // }
// "use client";
// import { usePathname } from "next/navigation";
// import { useEffect, type ReactNode } from "react";

// /** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
// const OWN_LAYOUT = [
//   "/admin",
//   "/login",
//   "/register",
//   "/account",
//   "/school/register",
//   "/owner/login",
//   "/owner/dashboard",
// ];

// export default function SiteChrome({
//   top,
//   bottom,
//   children,
// }: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
//   const pathname = usePathname();

//   // Popups lock page scroll (body overflow: hidden) while open. If two popups overlap, the lock can be left behind
//   // and the sticky navbar stops working. Whenever no popup is open, remove a leftover lock.
//   useEffect(() => {
//     const unlockIfNoPopup = () => {
//       if (document.body.style.overflow !== "hidden") return;
//       if (document.querySelector('[aria-modal="true"], [data-scroll-lock]'))
//         return;
//       document.body.style.removeProperty("overflow");
//     };
//     unlockIfNoPopup();
//     const observer = new MutationObserver(unlockIfNoPopup);
//     observer.observe(document.body, {
//       attributes: true,
//       attributeFilter: ["style"],
//       childList: true,
//       subtree: true,
//     });
//     return () => observer.disconnect();
//   }, [pathname]);

//   if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
//     return <>{children}</>;
//   return (
//     <>
//       {top}
//       <main>{children}</main>
//       {bottom}
//     </>
//   );
// }
























// // 'use client'
// // import { usePathname } from 'next/navigation'
// // import type { ReactNode } from 'react'

// // /** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
// // const OWN_LAYOUT = ['/admin', '/login', '/register', '/account', '/school/register', '/owner/login', '/owner/dashboard']

// // export default function SiteChrome({ top, bottom, children }: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
// //   const pathname = usePathname()
// //   if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return <>{children}</>
// //   return (<>{top}<main>{children}</main>{bottom}</>)
// // }
// "use client";
// import { usePathname } from "next/navigation";
// import { useEffect, type ReactNode } from "react";

// /** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
// const OWN_LAYOUT = [
//   "/admin",
//   "/login",
//   "/register",
//   "/account",
//   "/school/register",
//   "/owner/login",
//   "/owner/dashboard",
// ];

// export default function SiteChrome({
//   top,
//   bottom,
//   children,
// }: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
//   const pathname = usePathname();

//   // Popups lock page scroll (body overflow: hidden) while open. If two popups overlap, the lock can be left behind
//   // and the sticky navbar stops working. Whenever no popup is open, remove a leftover lock.
//   useEffect(() => {
//     const unlockIfNoPopup = () => {
//       if (document.body.style.overflow !== "hidden") return;
//       if (document.querySelector('[aria-modal="true"], [data-scroll-lock]'))
//         return;
//       document.body.style.removeProperty("overflow");
//     };
//     unlockIfNoPopup();
//     const observer = new MutationObserver(unlockIfNoPopup);
//     observer.observe(document.body, {
//       attributes: true,
//       attributeFilter: ["style"],
//       childList: true,
//       subtree: true,
//     });
//     return () => observer.disconnect();
//   }, [pathname]);

//   if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
//     return <>{children}</>;
//   return (
//     <>
//       {top}
//       <main>{children}</main>
//       {bottom}
//     </>
//   );
// }























































// 'use client'
// import { usePathname } from 'next/navigation'
// import type { ReactNode } from 'react'

// /** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
// const OWN_LAYOUT = ['/admin', '/login', '/register', '/account', '/school/register', '/owner/login', '/owner/dashboard']

// export default function SiteChrome({ top, bottom, children }: Readonly<{ top: ReactNode; bottom: ReactNode; children: ReactNode }>) {
//   const pathname = usePathname()
//   if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return <>{children}</>
//   return (<>{top}<main>{children}</main>{bottom}</>)
// }
"use client";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

/** Pages that have their own full layout (admin console, sign-in, account) do not get the public navbar and footer. */
const OWN_LAYOUT = [
  "/super-admin",
  "/login",
  "/register",
  "/account",
  "/school/register",
  "/owner/login",
  "/owner/dashboard",
];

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
      if (document.body.style.overflow !== "hidden") return;
      if (document.querySelector('[aria-modal="true"], [data-scroll-lock]'))
        return;
      document.body.style.removeProperty("overflow");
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

  if (OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
    return <>{children}</>;
  return (
    <div className="flex min-h-screen flex-col">
      {top}
      <main className="flex-1 min-h-[calc(100vh-140px)]">{children}</main>
      {bottom}
    </div>
  );
}
