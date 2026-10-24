// // import type { Metadata } from 'next'
// // import { notFound } from 'next/navigation'
// // import SchoolProfilePage from '@/components/profile/SchoolProfilePage'
// // import { findSchoolBySlug } from '@/components/schools/profile'
// // import { loadSchoolExtras, loadSchools } from '@/lib/schools.server'

// // // Profiles are rendered on request from the backend data, so schools you add or edit show up straight away.

// // type Params = Promise<{ slug: string }>

// // export async function generateMetadata({ params }: Readonly<{ params: Params }>): Promise<Metadata> {
// //   const school = findSchoolBySlug(await loadSchools(), (await params).slug)
// //   return { title: school ? `${school.name} | GurukulGateway` : 'School not found | GurukulGateway' }
// // }

// // /** /schools/welham-boys-school-dehradun */
// // export default async function SchoolProfileRoute({ params }: Readonly<{ params: Params }>) {
// //   const school = findSchoolBySlug(await loadSchools(), (await params).slug)
// //   if (!school) notFound()
// //   const extras = await loadSchoolExtras(school.slug ?? school.id)
// //   return <SchoolProfilePage school={school} extras={extras} />
// // }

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
import { findSchoolBySlug } from "@/components/schools/profile";
import { loadSchoolSeo, safeJsonLd, schoolJsonLd } from "@/lib/seo";
import { loadSchoolExtras, loadSchools } from "@/lib/schools.server";

// Profiles are rendered on request from the backend data, so schools you add or edit show up straight away.

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: Readonly<{ params: Params }>): Promise<Metadata> {
  const { slug } = await params;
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
  // Backend unreachable (or an old slug that is about to redirect): keep the old behaviour.
  const school = findSchoolBySlug(await loadSchools(), slug);
  return {
    title:
      school ?
        `${school.name} | GurukulGateway`
      : "School not found | GurukulGateway",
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
  // endpoint over it, so everything typed or imported in the admin shows on the live profile.
  const full = extras?.school ? { ...school, ...extras.school } : school;
  return (
    <>
      {seo?.title ?
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(
              schoolJsonLd(full as unknown as Record<string, unknown>, seo),
            ),
          }}
        />
      : null}
      <SchoolProfilePage school={full} extras={extras} />
    </>
  );
}
