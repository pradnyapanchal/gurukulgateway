// // import { notFound } from 'next/navigation'
// // import { Suspense } from 'react'
// // import CollectionPage, { COLLECTIONS, type CollectionKey } from '@/components/home/CollectionPage'

// // export const dynamicParams = false
// // export const generateStaticParams = () => (Object.keys(COLLECTIONS) as CollectionKey[]).map((collection) => ({ collection }))

// // export default async function BrowseRoute({ params }: Readonly<{ params: Promise<{ collection: string }> }>) {
// //   const { collection } = await params
// //   if (!(collection in COLLECTIONS)) notFound()
// //   return (
// //     <Suspense fallback={<PageLoader label="Loading collection" />}>
// //       <CollectionPage collection={collection as CollectionKey} />
// //     </Suspense>
// //   )
// // }

// import { notFound } from "next/navigation";
// import { Suspense } from "react";
// import SchoolsGate from "@/components/schools/SchoolsGate";
// import CollectionPage, {
//   COLLECTIONS,
//   type CollectionKey,
// } from "@/components/home/CollectionPage";

// export const dynamicParams = false;
// export const generateStaticParams = () =>
//   (Object.keys(COLLECTIONS) as CollectionKey[]).map((collection) => ({
//     collection,
//   }));

// export default async function BrowseRoute({
//   params,
// }: Readonly<{ params: Promise<{ collection: string }> }>) {
//   const { collection } = await params;
//   if (!(collection in COLLECTIONS)) notFound();
//   return (
//     <Suspense fallback={<PageLoader label="Loading collection" />}>
//       <SchoolsGate>
//         <CollectionPage collection={collection as CollectionKey} />
//       </SchoolsGate>
//     </Suspense>
//   );
// }

import { notFound } from "next/navigation";
import { Suspense } from "react";
import SchoolsGate from "@/components/schools/SchoolsGate";
import CollectionPage from "@/components/home/CollectionPage";
import { COLLECTIONS, type CollectionKey } from "@/components/home/collections";
import PageLoader from "@/components/ui/Loading";

export const dynamicParams = false;
export const generateStaticParams = () =>
  (Object.keys(COLLECTIONS) as CollectionKey[]).map((collection) => ({
    collection,
  }));

export default async function BrowseRoute({
  params,
}: Readonly<{ params: Promise<{ collection: string }> }>) {
  const { collection } = await params;
  if (!(collection in COLLECTIONS)) notFound();
  return (
    <Suspense fallback={<PageLoader label="Loading collection" />}>
      <SchoolsGate>
        <CollectionPage collection={collection as CollectionKey} />
      </SchoolsGate>
    </Suspense>
  );
}