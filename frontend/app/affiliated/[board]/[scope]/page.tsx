import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AffiliatedDirectoryClient, {
  type AffiliatedBoardTab,
  type AffiliatedItem,
} from '@/components/affiliated/AffiliatedDirectoryClient';
import { SERVER_API_URL, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BOARD_MAP: Record<string, string> = {
  cbse: 'CBSE',
  ib: 'IB',
  'ib-board': 'IB',
  icse: 'ICSE',
  cisce: 'CISCE',
  igcse: 'IGCSE',
  cambridge: 'Cambridge',
  state: 'State Board',
  'state-board': 'State Board',
  nios: 'NIOS',
  isc: 'ISC',
};

const DEFAULT_BOARDS: AffiliatedBoardTab[] = [
  { slug: 'cbse', name: 'CBSE', count: 0 },
  { slug: 'icse', name: 'ICSE', count: 0 },
  { slug: 'cisce', name: 'CISCE', count: 0 },
  { slug: 'ib', name: 'IB', count: 0 },
  { slug: 'igcse', name: 'IGCSE', count: 0 },
  { slug: 'cambridge', name: 'Cambridge', count: 0 },
  { slug: 'state-board', name: 'State Board', count: 0 },
];

function resolveBoardLabel(boardSlug: string): string {
  const key = boardSlug.toLowerCase();
  if (BOARD_MAP[key]) return BOARD_MAP[key];
  return key
    .split('-')
    .filter(Boolean)
    .map((w) => (w.length <= 4 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

interface SummaryPayload {
  board?: string;
  total_schools?: number;
  boards?: { name: string; slug: string; count: number }[];
  states?: { name: string; slug: string; count: number; top_cities?: string[] }[];
  cities?: { name: string; state?: string; slug: string; count: number }[];
}

async function fetchAffiliatedSummary(boardLabel: string): Promise<SummaryPayload> {
  try {
    const res = await fetch(
      `${SERVER_API_URL}/boarding-schools/affiliated-summary?board=${encodeURIComponent(boardLabel)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return {};
    const body = await res.json();
    const data = body?.data && typeof body.data === 'object' ? body.data : body;
    return (data || {}) as SummaryPayload;
  } catch {
    return {};
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; scope: string }>;
}): Promise<Metadata> {
  const { board, scope } = await params;
  const boardSlug = board.toLowerCase();
  const boardLabel = resolveBoardLabel(boardSlug);
  if (scope !== 'state' && scope !== 'city') return {};
  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const title = `${scopeTitle} ${boardLabel} Boarding Schools in India 2027-28 | GurukulGateway`;
  const description = `Explore verified ${boardLabel} affiliated residential and boarding schools across India ${scope === 'state' ? 'by state' : 'by city'} with live school counts, fees, and admissions on GurukulGateway.`;
  const canonical = `${SITE_URL.replace(/\/+$/, '')}/affiliated/${boardSlug}/${scope}`;

  return {
    title: { absolute: title },
    description,
    keywords: `${boardLabel} boarding schools in India, ${scopeTitle} ${boardLabel} schools, best ${boardLabel} residential schools 2027-28, GurukulGateway`,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'GurukulGateway',
      type: 'website',
    },
  };
}

export default async function AffiliatedBoardPage({
  params,
}: {
  params: Promise<{ board: string; scope: string }>;
}) {
  const { board, scope } = await params;
  const boardSlug = board.toLowerCase();
  if (scope !== 'state' && scope !== 'city') notFound();

  const boardLabel = resolveBoardLabel(boardSlug);
  const summary = await fetchAffiliatedSummary(boardLabel);

  const apiBoards = Array.isArray(summary.boards) ? summary.boards : [];
  const mergedBoardsMap = new Map<string, AffiliatedBoardTab>();
  for (const b of apiBoards) {
    if (!b?.name || !b?.slug) continue;
    mergedBoardsMap.set(b.slug.toLowerCase(), {
      slug: b.slug.toLowerCase(),
      name: b.name,
      count: Number(b.count || 0),
    });
  }
  for (const def of DEFAULT_BOARDS) {
    if (!mergedBoardsMap.has(def.slug)) {
      mergedBoardsMap.set(def.slug, def);
    }
  }
  if (!mergedBoardsMap.has(boardSlug)) {
    mergedBoardsMap.set(boardSlug, {
      slug: boardSlug,
      name: boardLabel,
      count: Number(summary.total_schools || 0),
    });
  }

  const boards = Array.from(mergedBoardsMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );

  const items: AffiliatedItem[] =
    scope === 'state'
      ? (summary.states || []).map((s) => ({
          name: s.name,
          slug: s.slug,
          count: Number(s.count || 0),
          top_cities: Array.isArray(s.top_cities) ? s.top_cities : [],
        }))
      : (summary.cities || []).map((c) => ({
          name: c.name,
          state: c.state || '',
          slug: c.slug,
          count: Number(c.count || 0),
        }));

  const siteBase = SITE_URL.replace(/\/+$/, '');
  const canonicalUrl = `${siteBase}/affiliated/${boardSlug}/${scope}`;
  const scopeTitle = scope === 'state' ? 'State Wise' : 'City Wise';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteBase}/` },
          { '@type': 'ListItem', position: 2, name: 'Boarding Schools', item: `${siteBase}/boarding-schools` },
          { '@type': 'ListItem', position: 3, name: `${scopeTitle} ${boardLabel} Boarding Schools`, item: canonicalUrl },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: `${scopeTitle} ${boardLabel} Boarding Schools in India`,
        url: canonicalUrl,
        isPartOf: { '@type': 'WebSite', name: 'GurukulGateway', url: `${siteBase}/` },
      },
      {
        '@type': 'ItemList',
        itemListElement: items.slice(0, 50).map((it, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${boardLabel} Boarding Schools in ${it.name}`,
          url: `${siteBase}/${boardSlug === 'ib-board' ? 'ib' : boardSlug}/${scope === 'state' ? 'boarding-school-available-in' : 'boarding-school-in'}-${it.slug}`,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AffiliatedDirectoryClient
        boardSlug={boardSlug}
        boardLabel={boardLabel}
        scope={scope}
        totalSchools={Number(summary.total_schools || 0)}
        boards={boards}
        items={items}
      />
    </>
  );
}
