import type { Metadata } from "next";
import HomePage from "@/components/home/page";
import {
  buildGurukulOrganizationAndWebsiteJsonLd,
  findGurukulLegacySeo,
} from "@/lib/gurukul-seo-helpers";
import { safeJsonLd, SITE_URL } from "@/lib/seo";

// Rebuild in the background so new schools and changes appear quickly without caching stale empty states.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const legacy = findGurukulLegacySeo("");
  const title =
    legacy?.seo_title ||
    "Gurukul Gateway - India’s Trusted Admission Platform | GurukulGateway.com";
  const description =
    legacy?.seo_description ||
    "Gurukul Gateway helps parents and students find the right boarding schools, day schools, and play schools in India.";
  return {
    title: { absolute: title },
    description,
    keywords: legacy?.focus_keyword || undefined,
    alternates: { canonical: `${SITE_URL.replace(/\/+$/, "")}/` },
    robots: { index: true, follow: true },
  };
}

export default function HomeRoutePage() {
  const jsonLd = safeJsonLd(buildGurukulOrganizationAndWebsiteJsonLd());
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <HomePage />
    </>
  );
}
