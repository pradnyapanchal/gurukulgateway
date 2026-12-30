import legacySeoData from './gurukul-legacy-seo.json';
import { SITE_URL, safeJsonLd } from './seo';

export type LegacySeoRecord = {
  category: string;
  slug: string;
  seo_title: string;
  seo_description: string;
  focus_keyword: string;
  h1: string;
  canonical_url: string;
};

const BY_SLUG = new Map<string, LegacySeoRecord>();
for (const item of legacySeoData as LegacySeoRecord[]) {
  const key = (item.slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!BY_SLUG.has(key)) {
    BY_SLUG.set(key, item);
  }
}

export function findGurukulLegacySeo(slug: string): LegacySeoRecord | null {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  return BY_SLUG.get(clean) || null;
}

export function getAllLegacyListingSlugs(): string[] {
  const out: string[] = [];
  for (const item of legacySeoData as LegacySeoRecord[]) {
    if (
      item.category === 'main_school_directories' ||
      item.category === 'states_boarding_schools' ||
      item.category === 'cities_boarding_schools' ||
      item.category === 'cities_engineering_colleges' ||
      item.category === 'cities_management_colleges' ||
      item.category === 'states_engineering_colleges' ||
      item.category === 'states_management_colleges' ||
      item.category.startsWith('board_')
    ) {
      if (item.slug && !item.slug.includes('/')) out.push(item.slug);
    }
  }
  return out;
}

export function getSchoolDirectoryContent(
  kind: 'Boarding School' | 'Day School' | 'Play School',
  location = 'India',
) {
  if (kind === 'Day School') {
    return {
      h1: `Best Day Schools in ${location}`,
      intro:
        `Explore verified CBSE, ICSE, IB, IGCSE, and State Board day schools in ${location} on Gurukul Gateway. ` +
        `Compare annual tuition fees, student-teacher ratios, campus safety, transport, academics, and 2027-28 admission dates.`,
      faqs: [
        {
          q: `How do I choose the best day school in ${location}?`,
          a: `Compare curriculum (CBSE, ICSE, IB, IGCSE, State Board), distance & school transport, annual fee structure, faculty ratio, and co-curricular facilities on Gurukul Gateway.`,
        },
        {
          q: `When do day school admissions open in ${location}?`,
          a: `Most day schools open admissions between October and March for the April academic session. Check individual school profiles for exact dates and required documents.`,
        },
      ],
    };
  }
  if (kind === 'Play School') {
    return {
      h1: `Best Play Schools & Preschools in ${location}`,
      intro:
        `Discover trusted play schools, nurseries, and kindergarten centres in ${location} on Gurukul Gateway. ` +
        `Compare early-learning pedagogy (Montessori, Play-way, Reggio Emilia), safety & CCTV standards, age criteria, fees, and timings.`,
      faqs: [
        {
          q: `What is the right age for play school admission in ${location}?`,
          a: `Playgroup admissions typically start at 1.8 to 2.5 years, Nursery at 3+ years, LKG at 4+ years, and UKG at 5+ years as per NEP guidelines.`,
        },
        {
          q: `What safety features should parents check in a play school?`,
          a: `Look for CCTV monitoring, verified female staff, child-safe furniture, medical/first-aid readiness, hygienic washrooms, and controlled campus entry.`,
        },
      ],
    };
  }
  return {
    h1: `Best Boarding Schools in ${location}`,
    intro:
      `Find verified residential and day-cum-boarding schools in ${location} on Gurukul Gateway. ` +
      `Compare CBSE, ICSE, IB, IGCSE, and State Board schools by annual boarding fees, hostel facilities, sports infrastructure, academics, and 2027-28 admissions.`,
    faqs: [
      {
        q: `What is the average annual fee of boarding schools in ${location}?`,
        a: `Boarding school fees in ${location} range from Rs. 1.5 Lakh to Rs. 10+ Lakh per year depending on the board (CBSE, ICSE, IB, IGCSE), room type, and campus facilities.`,
      },
      {
        q: `Which boards are available in boarding schools in ${location}?`,
        a: `Top residential schools in ${location} offer CBSE, ICSE/ISC, IB, Cambridge IGCSE, and State Board curricula.`,
      },
    ],
  };
}

export function buildGurukulOrganizationAndWebsiteJsonLd() {
  const base = SITE_URL.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'EducationalOrganization'],
        '@id': `${base}/#organization`,
        name: 'Gurukul Gateway',
        alternateName: 'GurukulGateway.com',
        url: `${base}/`,
        description:
          'Gurukul Gateway helps parents and students find verified boarding schools, day schools, and play schools across India.',
        logo: {
          '@type': 'ImageObject',
          url: `${base}/gurukullogo.png`,
          contentUrl: `${base}/gurukullogo.png`,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        name: 'Gurukul Gateway',
        url: `${base}/`,
        publisher: { '@id': `${base}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${base}/explore-schools?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export type JsonLdSchoolInput = {
  name?: string;
  slug?: string;
  city?: string;
  state?: string;
  image?: string;
  rating?: number;
  reviews?: number;
  type?: string;
};

export function buildGurukulListingJsonLd({
  canonicalUrl,
  title,
  description,
  breadcrumbs,
  schools = [],
  faqs = [],
}: {
  canonicalUrl: string;
  title: string;
  description?: string;
  breadcrumbs: { name: string; item?: string }[];
  schools?: JsonLdSchoolInput[];
  faqs?: { q: string; a: string }[];
}) {
  const base = SITE_URL.replace(/\/+$/, '');
  const graph: Record<string, unknown>[] = [
    ...buildGurukulOrganizationAndWebsiteJsonLd()['@graph'],
    {
      '@type': ['WebPage', 'CollectionPage'],
      '@id': `${canonicalUrl}#webpage`,
      name: title,
      ...(description ? { description } : {}),
      url: canonicalUrl,
      isPartOf: { '@id': `${base}/#website` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((b, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: b.name,
        ...(b.item ? { item: b.item } : { item: canonicalUrl }),
      })),
    },
  ];

  const validSchools = schools.filter((s) => s.name && s.slug).slice(0, 25);
  if (validSchools.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: title,
      url: canonicalUrl,
      numberOfItems: validSchools.length,
      itemListElement: validSchools.map((s, idx) => {
        const sUrl = `${base}/schools/${encodeURIComponent(s.slug!)}`;
        const ratingVal = Number(s.rating || 0);
        const revVal = Number(s.reviews || 0);
        const imgAbs =
          s.image && s.image.startsWith('http')
            ? s.image
            : s.image && s.image.startsWith('/')
              ? `${base}${s.image}`
              : undefined;
        return {
          '@type': 'ListItem',
          position: idx + 1,
          url: sUrl,
          item: {
            '@type': 'School',
            name: s.name,
            url: sUrl,
            ...(imgAbs ? { image: imgAbs } : {}),
            ...(s.city || s.state
              ? {
                  address: {
                    '@type': 'PostalAddress',
                    ...(s.city ? { addressLocality: s.city } : {}),
                    ...(s.state ? { addressRegion: s.state } : {}),
                    addressCountry: 'IN',
                  },
                }
              : {}),
            ...(ratingVal > 0 && revVal > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: Number(ratingVal.toFixed(1)),
                    reviewCount: Math.max(1, Math.round(revVal)),
                    bestRating: 5,
                    worstRating: 1,
                  },
                }
              : {}),
          },
        };
      }),
    });
  }

  const validFaqs = faqs.filter((f) => f.q?.trim() && f.a?.trim());
  if (validFaqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: validFaqs.map((f) => ({
        '@type': 'Question',
        name: f.q.trim(),
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a.trim(),
        },
      })),
    });
  }

  return safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

export function buildGurukulCategoriesJsonLd(section: string) {
  const base = SITE_URL.replace(/\/+$/, '');
  const url = `${base}/${encodeURIComponent(section)}`;
  const categories = [
    {
      name: 'Boarding Schools in India',
      url: `${base}/boarding-schools-in-india`,
      description: 'Compare residential and day-cum-boarding schools across India with verified fees and reviews.',
    },
    {
      name: 'Day Schools in India',
      url: `${base}/day-schools-in-india`,
      description: 'Explore top CBSE, ICSE, IB, IGCSE, and State Board day schools by state and city.',
    },
    {
      name: 'Play Schools & Preschools in India',
      url: `${base}/play-schools-in-india`,
      description: 'Find trusted preschools, Montessori, and playway early learning centres near you.',
    },
  ];
  return safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      ...buildGurukulOrganizationAndWebsiteJsonLd()['@graph'],
      {
        '@type': ['WebPage', 'CollectionPage'],
        '@id': `${url}#webpage`,
        name: 'Explore School Categories in India | Gurukul Gateway',
        description:
          'Browse Boarding Schools, Day Schools, and Play Schools across Indian states and cities on Gurukul Gateway.',
        url,
        isPartOf: { '@id': `${base}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/home` },
          { '@type': 'ListItem', position: 2, name: section === 'categories' ? 'School Categories' : section, item: url },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'School Categories on Gurukul Gateway',
        numberOfItems: categories.length,
        itemListElement: categories.map((c, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: c.url,
          name: c.name,
          description: c.description,
        })),
      },
    ],
  });
}
