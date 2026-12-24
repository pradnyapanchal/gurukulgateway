import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import SchoolListing from '@/components/schools/SchoolListing';
import PageLoader from '@/components/ui/Loading';
import {
  apiQuery,
  paramsFromRecord,
  stateFromParams,
  type FilterState,
  type SortKey,
} from '@/components/schools/filters';
import type { Scope } from '@/lib/scope';
import { browseSchools, type BrowseResult } from '@/lib/search';
import { SITE_URL } from '@/lib/seo';
import {
  buildGurukulListingJsonLd,
  findGurukulLegacySeo,
  getSchoolDirectoryContent,
} from '@/lib/gurukul-seo-helpers';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BOARD_MAP: Record<string, string> = {
  cbse: 'CBSE',
  icse: 'ICSE',
  cisce: 'CISCE',
  ib: 'IB',
  'ib-board': 'IB',
  igcse: 'IGCSE',
  cambridge: 'Cambridge',
  'state-board': 'State Board',
  state: 'State Board',
  nios: 'NIOS',
  isc: 'ISC',
};

function toTitleCase(slug: string): string {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function parseBoardLocation(boardParam: string, subslugParam: string) {
  const boardKey = decodeURIComponent(boardParam || '').trim().toLowerCase();
  if (!boardKey) return null;
  const board = BOARD_MAP[boardKey] || (boardKey.length <= 4 ? boardKey.toUpperCase() : toTitleCase(boardKey));

  const cleanSub = decodeURIComponent(subslugParam || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const m = cleanSub.match(/^boarding-schools?-(available-)?in-(.+)$/);
  if (!m) return null;

  const isState = Boolean(m[1]);
  const location = toTitleCase(m[2] ?? '');
  if (!location) return null;

  return { boardKey, board, cleanSub, isState, location };
}

type Params = Promise<{ section: string; subslug: string }>;
type Query = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  params,
}: Readonly<{ params: Params }>): Promise<Metadata> {
  const { section, subslug } = await params;
  const parsed = parseBoardLocation(section, subslug);
  if (!parsed) return { title: 'Page Not Found | GurukulGateway' };

  const fullSlug = `${parsed.boardKey}/${parsed.cleanSub}`;
  const legacy = findGurukulLegacySeo(fullSlug);

  const title =
    legacy?.seo_title ||
    `Best ${parsed.board} Boarding Schools in ${parsed.location} for 2027-28 | GurukulGateway`;
  const description =
    legacy?.seo_description ||
    `Explore top ${parsed.board} boarding schools in ${parsed.location}. Compare fees, hostel facilities, academics, and apply online on GurukulGateway.`;
  const canonical = `${SITE_URL.replace(/\/+$/, '')}/${fullSlug}`;

  return {
    title: { absolute: title },
    description,
    keywords: legacy?.focus_keyword || `${parsed.board} boarding schools in ${parsed.location}, Gurukul Gateway`,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Gurukul Gateway',
      type: 'website',
    },
  };
}

export default async function BoardLocationListingPage({
  params,
  searchParams,
}: Readonly<{ params: Params; searchParams: Query }>) {
  const { section, subslug } = await params;
  const parsed = parseBoardLocation(section, subslug);
  if (!parsed) notFound();

  const fullSlug = `${parsed.boardKey}/${parsed.cleanSub}`;
  const legacy = findGurukulLegacySeo(fullSlug);

  const lockedScope: Scope = {
    type: 'Boarding School',
    board: parsed.board,
    ...(parsed.isState ? { state: parsed.location } : { city: parsed.location }),
  };

  const sp = await searchParams;
  const spObj = paramsFromRecord(sp);
  const f = stateFromParams(spObj);
  const page = Math.max(1, Number(spObj.get('page')) || 1);

  const mergedGroups: Record<string, readonly string[]> = { ...f.groups };
  for (const [k, v] of Object.entries(lockedScope)) {
    if (v) mergedGroups[k] = [v];
  }

  const queryFilter: FilterState = {
    ...f,
    groups: mergedGroups,
    sort: (f.sort || '') as SortKey | '',
  };

  const initialKey = apiQuery(queryFilter, { page, limit: 12 });
  let initial: BrowseResult | null = null;
  try {
    initial = await browseSchools(apiQuery(queryFilter, { page, limit: 12, facets: true }));
  } catch (e) {
    console.error('BoardLocationListingPage browse error:', e);
  }

  const dirContent = getSchoolDirectoryContent('Boarding School', parsed.location);
  const pageTitle = legacy?.h1 || `Best ${parsed.board} Boarding Schools in ${parsed.location}`;
  const pageIntro = legacy?.seo_description || dirContent.intro;
  const canonicalUrl = `${SITE_URL.replace(/\/+$/, '')}/${fullSlug}`;

  const jsonLd = buildGurukulListingJsonLd({
    canonicalUrl,
    title: legacy?.seo_title || pageTitle,
    description: pageIntro,
    breadcrumbs: [
      { name: 'Home', item: `${SITE_URL.replace(/\/+$/, '')}/` },
      { name: 'Boarding Schools', item: `${SITE_URL.replace(/\/+$/, '')}/boarding-schools` },
      { name: pageTitle, item: canonicalUrl },
    ],
    schools: (initial?.schools || []) as { name?: string; slug?: string }[],
    faqs: dirContent.faqs,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Suspense fallback={<PageLoader label="Loading boarding schools" />}>
        <SchoolListing
          initial={initial}
          initialKey={initialKey}
          lockedScope={lockedScope}
          pageTitle={pageTitle}
          pageIntro={pageIntro}
          seoTitle={pageTitle}
          breadcrumbs={[
            { label: 'Home', href: '/home' },
            { label: 'Boarding Schools', href: '/boarding-schools' },
            { label: pageTitle },
          ]}
          isScoped={true}
        />
      </Suspense>
    </>
  );
}
