// // // import { cache } from "react";

// // // /** What the backend returns for /api/schools/<slug>/seo: resolved metadata, or {redirect} when the slug is an old one. */
// // // export type SchoolSeo = {
// // //   readonly title?: string;
// // //   readonly description?: string;
// // //   readonly canonical?: string;
// // //   readonly noindex?: boolean;
// // //   readonly image?: string;
// // //   readonly redirect?: string;
// // // };

// // // // Browser: NEXT_PUBLIC_API_URL. Vercel server: BACKEND_URL directly (a site cannot call itself while building).
// // // export const SERVER_API_URL = (
// // //   typeof window === "undefined" && process.env.BACKEND_URL ?
// // //     `${process.env.BACKEND_URL.replace(/\/+$/, "")}/api`
// // //   : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api")).replace(
// // //   /\/+$/,
// // //   "",
// // // );

// // // /** Public website address used in canonical URLs, sitemap and robots.txt. Set NEXT_PUBLIC_SITE_URL on Vercel. */
// // // export const SITE_URL = (
// // //   process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
// // // ).replace(/\/+$/, "");

// // // /** Cached 60 s; the backend also purges it the moment an admin saves (see app/seo-revalidate). null = backend down / unknown school. */
// // // export const loadSchoolSeo = cache(
// // //   async (slugOrId: string): Promise<SchoolSeo | null> => {
// // //     try {
// // //       const res = await fetch(
// // //         `${SERVER_API_URL}/schools/${encodeURIComponent(slugOrId)}/seo`,
// // //         { next: { revalidate: 60 } },
// // //       );
// // //       if (!res.ok) return null;
// // //       const body = (await res.json()) as {
// // //         success?: boolean;
// // //         data?: SchoolSeo;
// // //       };
// // //       return body.success && body.data ? body.data : null;
// // //     } catch (error) {
// // //       console.error("Could not load SEO metadata:", error);
// // //       return null;
// // //     }
// // //   },
// // // );

// // // const text = (v: unknown): string | undefined =>
// // //   typeof v === "string" && v.trim() ? v.trim() : undefined;

// // // /** JSON-LD for a school page. Only facts that exist in the database are included; nothing is invented. */
// // // export function schoolJsonLd(
// // //   school: Record<string, unknown>,
// // //   seo: SchoolSeo,
// // // ): Record<string, unknown>[] {
// // //   const url =
// // //     seo.canonical ?? `${SITE_URL}/schools/${text(school["slug"]) ?? ""}`;
// // //   const name = text(school["name"]) ?? "";
// // //   const address = {
// // //     "@type": "PostalAddress",
// // //     ...(text(school["address"]) ?
// // //       { streetAddress: text(school["address"]) }
// // //     : {}),
// // //     ...(text(school["city"]) ? { addressLocality: text(school["city"]) } : {}),
// // //     ...(text(school["state"]) ? { addressRegion: text(school["state"]) } : {}),
// // //     addressCountry: "IN",
// // //   };
// // //   const org: Record<string, unknown> = {
// // //     "@context": "https://schema.org",
// // //     "@type": "School",
// // //     name,
// // //     url,
// // //     ...(seo.description ? { description: seo.description } : {}),
// // //     ...(seo.image ? { image: seo.image } : {}),
// // //     ...(text(school["phone"]) ? { telephone: text(school["phone"]) } : {}),
// // //     ...(text(school["email"]) ? { email: text(school["email"]) } : {}),
// // //     ...(text(school["website"]) ? { sameAs: [text(school["website"])] } : {}),
// // //     address,
// // //   };
// // //   const crumbs = {
// // //     "@context": "https://schema.org",
// // //     "@type": "BreadcrumbList",
// // //     itemListElement: [
// // //       {
// // //         "@type": "ListItem",
// // //         position: 1,
// // //         name: "Home",
// // //         item: `${SITE_URL}/home`,
// // //       },
// // //       {
// // //         "@type": "ListItem",
// // //         position: 2,
// // //         name: "Schools",
// // //         item: `${SITE_URL}/explore-schools`,
// // //       },
// // //       { "@type": "ListItem", position: 3, name, item: url },
// // //     ],
// // //   };
// // //   return [org, crumbs];
// // // }

// // // /** Safe for <script type="application/ld+json">: "<" can never close the tag or start HTML. */
// // // export const safeJsonLd = (data: unknown): string =>
// // //   JSON.stringify(data)
// // //     .replace(/</g, "\\u003c")
// // //     .replace(/\u2028/g, "\\u2028")
// // //     .replace(/\u2029/g, "\\u2029");

// // // /** Listing page policy: the plain listing is indexable; any search/filter/page combination is noindex,follow (no thin duplicate pages). */
// // // export function listingMetadata(
// // //   sp: Record<string, string | string[] | undefined>,
// // // ) {
// // //   const one = (k: string) => {
// // //     const v = sp[k];
// // //     const s = Array.isArray(v) ? v[0] : v;
// // //     return s?.trim() || undefined;
// // //   };
// // //   const type = one("type"),
// // //     city = one("city") ?? one("location"),
// // //     state = one("state"),
// // //     q = one("q");
// // //   const filtered = Object.keys(sp).some((k) => one(k));
// // //   const where = city ?? state;
// // //   const what = type ?? "Schools";
// // //   const title =
// // //     q ? `Search results for “${q}”`
// // //     : where ? `${what.replace(/ School$/i, "")} Schools in ${where}`
// // //     : type ? `${type}s`
// // //     : "Explore Schools";
// // //   const description =
// // //     where ?
// // //       `Explore ${type ? type.toLowerCase() + "s" : "schools"} in ${where} and compare their locations, boards and admission information on GurukulGateway.`
// // //     : "Explore and compare schools across India, including boarding and day schools, on GurukulGateway.";
// // //   return {
// // //     title: { absolute: `${title} | GurukulGateway` },
// // //     description,
// // //     robots:
// // //       filtered ? { index: false, follow: true } : { index: true, follow: true },
// // //     ...(filtered ?
// // //       {}
// // //     : { alternates: { canonical: `${SITE_URL}/explore-schools` } }),
// // //   };
// // // }











































// // import { cache } from "react";

// // /** What the backend returns for /api/schools/<slug>/seo: resolved metadata, or {redirect} when the slug is an old one. */
// // export type SchoolSeo = {
// //   readonly title?: string;
// //   readonly description?: string;
// //   readonly canonical?: string;
// //   readonly noindex?: boolean;
// //   readonly image?: string;
// //   readonly redirect?: string;
// // };

// // // Browser: NEXT_PUBLIC_API_URL. Vercel server: BACKEND_URL directly (a site cannot call itself while building).
// // export const SERVER_API_URL = (
// //   typeof window === "undefined" && process.env.BACKEND_URL ?
// //     `${process.env.BACKEND_URL.replace(/\/+$/, "")}/api`
// //   : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api")).replace(
// //   /\/+$/,
// //   "",
// // );

// // /** Public website address used in canonical URLs, sitemap and robots.txt. Set NEXT_PUBLIC_SITE_URL on Vercel. */
// // export const SITE_URL = (
// //   process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
// // ).replace(/\/+$/, "");

// // /** Cached 60 s; the backend also purges it the moment an admin saves (see app/seo-revalidate). null = backend down / unknown school. */
// // export const loadSchoolSeo = cache(
// //   async (slugOrId: string): Promise<SchoolSeo | null> => {
// //     try {
// //       // const res = await fetch(`${SERVER_API_URL}/schools/${encodeURIComponent(slugOrId)}/seo`, { next: { revalidate: 60 } })
// //       const res = await fetch(
// //         `${SERVER_API_URL}/schools/${encodeURIComponent(slugOrId)}/seo`,
// //         { next: { revalidate: 60, tags: ["seo", `seo:${slugOrId}`] } },
// //       );

// //       if (!res.ok) return null;
// //       const body = (await res.json()) as {
// //         success?: boolean;
// //         data?: SchoolSeo;
// //       };
// //       return body.success && body.data ? body.data : null;
// //     } catch (error) {
// //       console.error("Could not load SEO metadata:", error);
// //       return null;
// //     }
// //   },
// // );

// // const text = (v: unknown): string | undefined =>
// //   typeof v === "string" && v.trim() ? v.trim() : undefined;

// // /** JSON-LD for a school page. Only facts that exist in the database are included; nothing is invented. */
// // export function schoolJsonLd(
// //   school: Record<string, unknown>,
// //   seo: SchoolSeo,
// // ): Record<string, unknown>[] {
// //   const url =
// //     seo.canonical ?? `${SITE_URL}/schools/${text(school["slug"]) ?? ""}`;
// //   const name = text(school["name"]) ?? "";
// //   const address = {
// //     "@type": "PostalAddress",
// //     ...(text(school["address"]) ?
// //       { streetAddress: text(school["address"]) }
// //     : {}),
// //     ...(text(school["city"]) ? { addressLocality: text(school["city"]) } : {}),
// //     ...(text(school["state"]) ? { addressRegion: text(school["state"]) } : {}),
// //     addressCountry: "IN",
// //   };
// //   const org: Record<string, unknown> = {
// //     "@context": "https://schema.org",
// //     "@type": "School",
// //     name,
// //     url,
// //     ...(seo.description ? { description: seo.description } : {}),
// //     ...(seo.image ? { image: seo.image } : {}),
// //     ...(text(school["phone"]) ? { telephone: text(school["phone"]) } : {}),
// //     ...(text(school["email"]) ? { email: text(school["email"]) } : {}),
// //     ...(text(school["website"]) ? { sameAs: [text(school["website"])] } : {}),
// //     address,
// //   };
// //   const crumbs = {
// //     "@context": "https://schema.org",
// //     "@type": "BreadcrumbList",
// //     itemListElement: [
// //       {
// //         "@type": "ListItem",
// //         position: 1,
// //         name: "Home",
// //         item: `${SITE_URL}/home`,
// //       },
// //       {
// //         "@type": "ListItem",
// //         position: 2,
// //         name: "Schools",
// //         item: `${SITE_URL}/explore-schools`,
// //       },
// //       { "@type": "ListItem", position: 3, name, item: url },
// //     ],
// //   };
// //   return [org, crumbs];
// // }

// // /** Safe for <script type="application/ld+json">: "<" can never close the tag or start HTML. */
// // export const safeJsonLd = (data: unknown): string =>
// //   JSON.stringify(data)
// //     .replace(/</g, "\\u003c")
// //     .replace(/\u2028/g, "\\u2028")
// //     .replace(/\u2029/g, "\\u2029");

// // /** Listing page policy: the plain listing is indexable; any search/filter/page combination is noindex,follow (no thin duplicate pages). */
// // export function listingMetadata(
// //   sp: Record<string, string | string[] | undefined>,
// // ) {
// //   const one = (k: string) => {
// //     const v = sp[k];
// //     const s = Array.isArray(v) ? v[0] : v;
// //     return s?.trim() || undefined;
// //   };
// //   const type = one("type"),
// //     city = one("city") ?? one("location"),
// //     state = one("state"),
// //     q = one("q");
// //   const filtered = Object.keys(sp).some((k) => one(k));
// //   const where = city ?? state;
// //   const what = type ?? "Schools";
// //   const title =
// //     q ? `Search results for “${q}”`
// //     : where ? `${what.replace(/ School$/i, "")} Schools in ${where}`
// //     : type ? `${type}s`
// //     : "Explore Schools";
// //   const description =
// //     where ?
// //       `Explore ${type ? type.toLowerCase() + "s" : "schools"} in ${where} and compare their locations, boards and admission information on GurukulGateway.`
// //     : "Explore and compare schools across India, including boarding and day schools, on GurukulGateway.";
// //   return {
// //     title: { absolute: `${title} | GurukulGateway` },
// //     description,
// //     robots:
// //       filtered ? { index: false, follow: true } : { index: true, follow: true },
// //     ...(filtered ?
// //       {}
// //     : { alternates: { canonical: `${SITE_URL}/explore-schools` } }),
// //   };
// // }








































// // import { timingSafeEqual } from 'node:crypto'
// // import { revalidatePath } from 'next/cache'
// // import { NextResponse } from 'next/server'

// // /**
// //  * Called by the Django backend right after an admin saves SEO settings, so new titles/descriptions show up straight away.
// //  * Protected by SEO_REVALIDATE_SECRET (same value on Vercel and on the backend).
// //  */
// // export async function POST(request: Request) {
// //   const secret = process.env.SEO_REVALIDATE_SECRET ?? ''
// //   const given = request.headers.get('x-revalidate-secret') ?? ''
// //   const a = Buffer.from(secret)
// //   const b = Buffer.from(given)
// //   if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ ok: false }, { status: 401 })

// //   const body = (await request.json().catch(() => ({}))) as { all?: boolean; slugs?: unknown }
// //   if (body.all) {
// //     revalidatePath('/schools/[slug]', 'page')
// //   } else if (Array.isArray(body.slugs)) {
// //     for (const slug of body.slugs.slice(0, 50)) if (typeof slug === 'string') revalidatePath(`/schools/${slug}`)
// //   }
// //   revalidatePath('/sitemap.xml')
// //   return NextResponse.json({ ok: true })
// // }

// import { timingSafeEqual } from "node:crypto";
// import { revalidatePath, revalidateTag } from "next/cache";
// import { NextResponse } from "next/server";

// export async function POST(request: Request) {
//   const secret = process.env.SEO_REVALIDATE_SECRET ?? "";
//   const given = request.headers.get("x-revalidate-secret") ?? "";
//   const a = Buffer.from(secret);
//   const b = Buffer.from(given);
//   if (!secret || a.length !== b.length || !timingSafeEqual(a, b))
//     return NextResponse.json({ ok: false }, { status: 401 });

//   const body = (await request.json().catch(() => ({}))) as {
//     all?: boolean;
//     slugs?: unknown;
//   };
//   if (body.all) {
//     revalidateTag("seo", { expire: 0 });
//     revalidatePath("/schools/[slug]", "page");
//   } else if (Array.isArray(body.slugs)) {
//     for (const slug of body.slugs.slice(0, 50)) {
//       if (typeof slug !== "string") continue;
//       revalidateTag(`seo:${slug}`, { expire: 0 });
//       revalidatePath(`/schools/${slug}`);
//     }
//   }
//   revalidatePath("/sitemap.xml");
//   return NextResponse.json({ ok: true });
// }






























import { cache } from "react";

/** What the backend returns for /api/schools/<slug>/seo: resolved metadata, or {redirect} when the slug is an old one. */
export type SchoolSeo = {
  readonly title?: string;
  readonly description?: string;
  readonly canonical?: string;
  readonly noindex?: boolean;
  readonly image?: string;
  readonly redirect?: string;
};

// Browser: NEXT_PUBLIC_API_URL. Vercel server: BACKEND_URL directly (a site cannot call itself while building).
export const SERVER_API_URL = (
  typeof window === "undefined" && process.env.BACKEND_URL ?
    `${process.env.BACKEND_URL.replace(/\/+$/, "")}/api`
  : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api")).replace(
  /\/+$/,
  "",
);

/** Public website address used in canonical URLs, sitemap and robots.txt. Set NEXT_PUBLIC_SITE_URL on Vercel. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

/** Cached 60 s; the backend also purges it the moment an admin saves (see app/seo-revalidate). null = backend down / unknown school. */
export const loadSchoolSeo = cache(
  async (slugOrId: string): Promise<SchoolSeo | null> => {
    try {
      const res = await fetch(
        `${SERVER_API_URL}/schools/${encodeURIComponent(slugOrId)}/seo`,
        { next: { revalidate: 10, tags: ["seo", `seo:${slugOrId}`] } },
      );
      if (!res.ok) return null;
      const body = (await res.json()) as {
        success?: boolean;
        data?: SchoolSeo;
      };
      return body.success && body.data ? body.data : null;
    } catch (error) {
      console.error("Could not load SEO metadata:", error);
      return null;
    }
  },
);

const text = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim() : undefined;

/** JSON-LD for a school page. Only facts that exist in the database are included; nothing is invented. */
export function schoolJsonLd(
  school: Record<string, unknown>,
  seo: SchoolSeo,
): Record<string, unknown>[] {
  const url =
    seo.canonical ?? `${SITE_URL}/schools/${text(school["slug"]) ?? ""}`;
  const name = text(school["name"]) ?? "";
  const address = {
    "@type": "PostalAddress",
    ...(text(school["address"]) ?
      { streetAddress: text(school["address"]) }
    : {}),
    ...(text(school["city"]) ? { addressLocality: text(school["city"]) } : {}),
    ...(text(school["state"]) ? { addressRegion: text(school["state"]) } : {}),
    addressCountry: "IN",
  };
  const org: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "School",
    name,
    url,
    ...(seo.description ? { description: seo.description } : {}),
    ...(seo.image ? { image: seo.image } : {}),
    ...(text(school["phone"]) ? { telephone: text(school["phone"]) } : {}),
    ...(text(school["email"]) ? { email: text(school["email"]) } : {}),
    ...(text(school["website"]) ? { sameAs: [text(school["website"])] } : {}),
    address,
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}/home`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Schools",
        item: `${SITE_URL}/explore-schools`,
      },
      { "@type": "ListItem", position: 3, name, item: url },
    ],
  };
  return [org, crumbs];
}

/** Safe for <script type="application/ld+json">: "<" can never close the tag or start HTML. */
export const safeJsonLd = (data: unknown): string =>
  JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

/** Listing page policy: the plain listing is indexable; any search/filter/page combination is noindex,follow (no thin duplicate pages). */
export function listingMetadata(
  sp: Record<string, string | string[] | undefined>,
) {
  const one = (k: string) => {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    return s?.trim() || undefined;
  };
  const type = one("type"),
    city = one("city") ?? one("location"),
    state = one("state"),
    q = one("q");
  const filtered = Object.keys(sp).some((k) => one(k));
  const where = city ?? state;
  const what = type ?? "Schools";
  const title =
    q ? `Search results for “${q}”`
    : where ? `${what.replace(/ School$/i, "")} Schools in ${where}`
    : type ? `${type}s`
    : "Explore Schools";
  const description =
    where ?
      `Explore ${type ? type.toLowerCase() + "s" : "schools"} in ${where} and compare their locations, boards and admission information on GurukulGateway.`
    : "Explore and compare schools across India, including boarding and day schools, on GurukulGateway.";
  return {
    title: { absolute: `${title} | GurukulGateway` },
    description,
    robots:
      filtered ? { index: false, follow: true } : { index: true, follow: true },
    ...(filtered ?
      {}
    : { alternates: { canonical: `${SITE_URL}/explore-schools` } }),
  };
}
