// import type { Metadata } from 'next'
// import SchoolListing from '@/components/schools/SchoolListing'

// export const metadata: Metadata = { title: 'Search results | GurukulGateway' }

// type Query = Promise<Record<string, string | string[] | undefined>>

// const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)

// /** /explore-schools?type=Day%20School&state=Karnataka&city=Bangalore&q=doon */
// export default async function ExploreSchoolsPage({ searchParams }: Readonly<{ searchParams: Query }>) {
//   const sp = await searchParams
//   const type = first(sp['type'])
//   const state = first(sp['state'])
//   const location = first(sp['city']) ?? first(sp['location'])
//   const q = first(sp['q'])
//   return (
//     <SchoolListing
//       {...(type ? { initialType: type } : {})}
//       {...(state ? { initialStateName: state } : {})}
//       {...(location ? { initialLocation: location } : {})}
//       {...(q ? { initialQuery: q } : {})}
//     />
//   )
// }

import type { Metadata } from "next";
import SchoolListing from "@/components/schools/SchoolListing";
import { listingMetadata } from "@/lib/seo";

// export const metadata: Metadata = { title: "Search results | GurukulGateway" };

type Query = Promise<Record<string, string | string[] | undefined>>;

/** Unfiltered listing = indexable. Any search / filter combination = noindex,follow (see lib/seo.ts listingMetadata). */
export async function generateMetadata({
  searchParams,
}: Readonly<{ searchParams: Query }>): Promise<Metadata> {
  return listingMetadata(await searchParams);
}

const first = (v: string | string[] | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v;

/** /explore-schools?type=Day%20School&state=Karnataka&city=Bangalore&q=doon */
export default async function ExploreSchoolsPage({
  searchParams,
}: Readonly<{ searchParams: Query }>) {
  const sp = await searchParams;
  const type = first(sp["type"]);
  const state = first(sp["state"]);
  const location = first(sp["city"]) ?? first(sp["location"]);
  const q = first(sp["q"]);
  return (
    <SchoolListing
      {...(type ? { initialType: type } : {})}
      {...(state ? { initialStateName: state } : {})}
      {...(location ? { initialLocation: location } : {})}
      {...(q ? { initialQuery: q } : {})}
    />
  );
}
