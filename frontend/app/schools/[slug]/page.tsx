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

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SchoolProfilePage from "@/components/profile/SchoolProfilePage";
import { findSchoolBySlug } from "@/components/schools/profile";
import { loadSchoolExtras, loadSchools } from "@/lib/schools.server";

// Profiles are rendered on request from the backend data, so schools you add or edit show up straight away.

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: Readonly<{ params: Params }>): Promise<Metadata> {
  const school = findSchoolBySlug(await loadSchools(), (await params).slug);
  return {
    title:
      school ?
        `${school.name} | GurukulGateway`
      : "School not found | GurukulGateway",
  };
}

/** /schools/welham-boys-school-dehradun */
export default async function SchoolProfileRoute({
  params,
}: Readonly<{ params: Params }>) {
  const school = findSchoolBySlug(await loadSchools(), (await params).slug);
  if (!school) notFound();
  const extras = await loadSchoolExtras(school.slug ?? school.id);
  // DEPLOY FIX 6: the list data has no class fees / results / videos / resources. Merge the full record from the /profile
  // endpoint over it, so everything typed or imported in the admin shows on the live profile.
  const full = extras?.school ? { ...school, ...extras.school } : school;
  return <SchoolProfilePage school={full} extras={extras} />;
}
