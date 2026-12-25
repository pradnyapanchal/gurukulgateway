// import type { Metadata } from "next";
// import { permanentRedirect, redirect } from "next/navigation";
// import ScopedListing from "@/components/schools/ScopedListing";
// import {
//   buildScopedUrl,
//   CLEAN_BASE,
//   SCOPE_SORTS,
//   scopePath,
//   scopeSeo,
//   type ScopeSort,
// } from "@/lib/scope";
// import { loadScopeByPath } from "@/lib/scope.server";
// import { SITE_URL } from "@/lib/seo";

// type Params = Promise<{ parts?: string[] }>;
// type Query = Promise<Record<string, string | string[] | undefined>>;
// const first = (v: string | string[] | undefined): string | undefined =>
//   Array.isArray(v) ? v[0] : v;

// /** Clean scoped URLs:  /schools-in/maharashtra   /schools-in/pune/boarding   /schools-in/maharashtra/cbse-boarding?page=2&sort=rating */
// export async function generateMetadata({
//   params,
//   searchParams,
// }: Readonly<{ params: Params; searchParams: Query }>): Promise<Metadata> {
//   const { parts = [] } = await params;
//   if (parts.length === 0) return { title: "Explore Schools | GurukulGateway" };
//   const sp = await searchParams;
//   const info = await loadScopeByPath(parts); // 404 on unknown values
//   const seo = scopeSeo(info.scope, info.total, SITE_URL);
//   const page = Number(first(sp["page"]) ?? 1);
//   return {
//     title: { absolute: seo.title },
//     description: seo.description,
//     alternates: { canonical: seo.canonical },
//     robots:
//       seo.noindex || page > 1 || first(sp["sort"]) ?
//         { index: false, follow: true }
//       : { index: true, follow: true },
//   };
// }

// export default async function ScopedPathPage({
//   params,
//   searchParams,
// }: Readonly<{ params: Params; searchParams: Query }>) {
//   const { parts = [] } = await params;
//   if (parts.length === 0) redirect("/explore-schools");
//   const sp = await searchParams;

//   const n = Number(first(sp["page"]) ?? 1);
//   const s = first(sp["sort"]);
//   const sort: ScopeSort =
//     SCOPE_SORTS.some((o) => o.value === s) ? (s as ScopeSort) : "recommended";
//   const page = Number.isInteger(n) && n >= 1 ? n : 1;

//   const info = await loadScopeByPath(parts);

//   // One scope = one URL: wrong case, wrong word order or an alias spelling is redirected to the canonical path.
//   const canonical = scopePath(info.scope);
//   if (canonical && `${CLEAN_BASE}/${parts.join("/")}` !== canonical)
//     permanentRedirect(buildScopedUrl(info.scope, { page, sort }));

//   return (
//     <ScopedListing scope={info.scope} page={page} sort={sort} info={info} />
//   );
// }

// import type { Metadata } from 'next'
// import { notFound } from 'next/navigation'
// import SchoolProfilePage from '@/components/profile/SchoolProfilePage'
// import { findSchoolBySlug } from '@/components/schools/profile'
// import { loadSchoolExtras, loadSchools } from '@/lib/schools.server'

// // Profiles are rendered on request from the backend data, so schools you add or edit show up straight away.

// type Params = Promise<{ slug: string }>

// export async function generateMetadata({ params }: Readonly<{ params: Params }>): Promise<Metadata> {
//   const school = findSchoolBySlug(await loadSchools(), (await params).slug)
//   return { title: school ? `${school.name} | GurukulGateway` : 'School not found | GurukulGateway' }
// }

// /** /schools/welham-boys-school-dehradun */
// export default async function SchoolProfileRoute({ params }: Readonly<{ params: Params }>) {
//   const school = findSchoolBySlug(await loadSchools(), (await params).slug)
//   if (!school) notFound()
//   const extras = await loadSchoolExtras(school.slug ?? school.id)
//   return <SchoolProfilePage school={school} extras={extras} />
// }

// import type { Metadata } from "next";
// import { notFound } from "next/navigation";
// import SchoolProfilePage from "@/components/profile/SchoolProfilePage";
// import { findSchoolBySlug } from "@/components/schools/profile";
// import { loadSchoolExtras, loadSchools } from "@/lib/schools.server";

// // Profiles are rendered on request from the backend data, so schools you add or edit show up straight away.

// type Params = Promise<{ slug: string }>;

// export async function generateMetadata({
//   params,
// }: Readonly<{ params: Params }>): Promise<Metadata> {
//   const school = findSchoolBySlug(await loadSchools(), (await params).slug);
//   return {
//     title:
//       school ?
//         `${school.name} | GurukulGateway`
//       : "School not found | GurukulGateway",
//   };
// }

// /** /schools/welham-boys-school-dehradun */
// export default async function SchoolProfileRoute({
//   params,
// }: Readonly<{ params: Params }>) {
//   const school = findSchoolBySlug(await loadSchools(), (await params).slug);
//   if (!school) notFound();
//   const extras = await loadSchoolExtras(school.slug ?? school.id);
//   // DEPLOY FIX 6: the list data has no class fees / results / videos / resources. Merge the full record from the /profile
//   // endpoint over it, so everything typed or imported in the admin shows on the live profile.
//   const full = extras?.school ? { ...school, ...extras.school } : school;
//   return <SchoolProfilePage school={full} extras={extras} />;
// }

import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import SchoolProfilePage from "@/components/profile/SchoolProfilePage";
import SchoolsGate from "@/components/schools/SchoolsGate";
import { findSchoolBySlug } from "@/components/schools/profile";
import { loadSchoolSeo, safeJsonLd, schoolJsonLd } from "@/lib/seo";
import { loadSchoolExtras, loadSchools } from "@/lib/schools.server";

// Profiles are rendered on request from the backend data, so schools you add or edit show up straight away.

type Params = Promise<{ slug: string }>;

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: Readonly<{ params: Params }>): Promise<Metadata> {
  const { slug } = await params;
  const school = findSchoolBySlug(await loadSchools(), slug);
  const boardStr = school ? (school.boards?.join(', ') || 'CBSE / ICSE') : '';
  const fallbackDesc = school
    ? `${school.name} in ${school.city}, ${school.state} - Admissions open for ${school.session || '2027-28'}, classes ${school.classes || 'Nursery - 12'}, ${boardStr} board. Compare school facilities, fee structures, parent ratings and verified reviews on GurukulGateway.`
    : "Explore top verified boarding, day, and play schools across India with transparent fees and admissions on GurukulGateway.";

  // Title, description, canonical, robots and social image come from Admin > SEO Management > Dynamic Metadata.
  const seo = await loadSchoolSeo(slug);
  if (seo?.title && seo.description && seo.canonical) {
    const images = seo.image ? [seo.image] : undefined;
    return {
      title: { absolute: seo.title },
      description: seo.description,
      alternates: { canonical: seo.canonical },
      robots:
        seo.noindex ?
          { index: false, follow: true }
        : { index: true, follow: true },
      openGraph: {
        title: seo.title,
        description: seo.description,
        url: seo.canonical,
        type: "website",
        siteName: "GurukulGateway",
        ...(images ? { images } : {}),
      },
      twitter: {
        card: images ? "summary_large_image" : "summary",
        title: seo.title,
        description: seo.description,
        ...(images ? { images } : {}),
      },
    };
  }
  // Backend unreachable (or an old slug that is about to redirect): serve rich default metadata.
  return {
    title:
      school ?
        `${school.name}, ${[school.city, school.state].filter(Boolean).join(', ')} | GurukulGateway`
      : "School not found | GurukulGateway",
    description: fallbackDesc,
    alternates: school ? { canonical: `https://gurukulgateway.com/schools/${encodeURIComponent(slug)}` } : undefined,
    openGraph: {
      title: school ? `${school.name} | GurukulGateway` : "GurukulGateway",
      description: fallbackDesc,
      siteName: "GurukulGateway",
    },
    twitter: {
      card: "summary_large_image",
      title: school ? `${school.name} | GurukulGateway` : "GurukulGateway",
      description: fallbackDesc,
    },
    ...(school ? {} : { robots: { index: false, follow: false } }),
  };
}

/** /schools/welham-boys-school-dehradun */
export default async function SchoolProfileRoute({
  params,
}: Readonly<{ params: Params }>) {
  const { slug } = await params;
  const seo = await loadSchoolSeo(slug);
  // The school's slug was changed: send visitors and Google to the new address with a permanent (308) redirect.
  if (seo?.redirect) permanentRedirect(seo.redirect);
  const school = findSchoolBySlug(await loadSchools(), slug);
  if (!school) notFound();
  const extras = await loadSchoolExtras(school.slug ?? school.id);
  // DEPLOY FIX 6: the list data has no class fees / results / videos / resources. Merge the full record from the /profile
  // endpoint over it, and ensure deleted image/logo/gallery on extras.school are not overwritten by stale list cache.
  const mergedBase = extras?.school ? { ...school, ...extras.school } : school;
  if (extras?.school) {
    if (!extras.school.image) delete (mergedBase as { image?: string }).image;
    if (!extras.school.logo && school.logo) (mergedBase as { logo?: string }).logo = school.logo;
  }
  const full = mergedBase;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(
            schoolJsonLd(full as unknown as Record<string, unknown>, seo ?? {}),
          ),
        }}
      />
      <SchoolsGate>
        <SchoolProfilePage school={full} extras={extras} />
      </SchoolsGate>
    </>
  );
}
