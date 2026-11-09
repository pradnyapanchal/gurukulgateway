// import { notFound } from 'next/navigation'
// import HomePage from '@/components/home/page'
// import ScrollToSection from '@/components/home/ScrollToSection'
// import { SECTION_SLUGS, type SectionSlug } from '@/lib/sections'

// // Only the slugs in lib/sections.ts exist; anything else is a 404.
// export const dynamicParams = false

// export function generateStaticParams() {
//   return SECTION_SLUGS.map((section) => ({ section }))
// }

// export default async function SectionPage({ params }: Readonly<{ params: Promise<{ section: string }> }>) {
//   const { section } = await params
//   if (!(SECTION_SLUGS as readonly string[]).includes(section)) notFound()
//   return (
//     <>
//       <HomePage />
//       <ScrollToSection id={section as SectionSlug} />
//     </>
//   )
// }
























import { notFound } from "next/navigation";
import HomePage from "@/components/home/page";
import ScrollToSection from "@/components/home/ScrollToSection";
import { SECTION_SLUGS, type SectionSlug } from "@/lib/sections";

// Only the slugs in lib/sections.ts exist; anything else is a 404.
export const dynamicParams = false;
export const revalidate = 60;

export function generateStaticParams() {
  return SECTION_SLUGS.map((section) => ({ section }));
}

export default async function SectionPage({
  params,
}: Readonly<{ params: Promise<{ section: string }> }>) {
  const { section } = await params;
  if (!(SECTION_SLUGS as readonly string[]).includes(section)) notFound();
  return (
    <>
      <HomePage />
      <ScrollToSection id={section as SectionSlug} />
    </>
  );
}
