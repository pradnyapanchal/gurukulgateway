export interface GGGuideBullet {
  label?: string;
  text: string;
}

export interface GGGuideSection {
  title: string;
  intro?: string;
  paragraphs?: string[];
  bullets?: GGGuideBullet[];
}

export interface GGCategoryGuideConfig {
  contact_phone: string;
  show_contact: boolean;
  top_sections: GGGuideSection[];
  bottom_sections: GGGuideSection[];
}

export interface ListingGuideConfig {
  contact_phone: string;
  show_contact: boolean;
  alignment: 'left' | 'center' | 'justify';
  spacing: 'compact' | 'normal' | 'relaxed';
  pointer_style: 'disc' | 'check' | 'none';
  card_theme: 'light' | 'navy';
  categories: Record<string, GGCategoryGuideConfig>;
}

export type GGCategoryKey = 'boarding' | 'day' | 'play' | 'all';

export function resolveGGCategory(type?: string | null): GGCategoryKey {
  const t = (type || '').toLowerCase();
  if (t.includes('day')) return 'day';
  if (t.includes('play') || t.includes('pre')) return 'play';
  if (t.includes('boarding') || t.includes('residential')) return 'boarding';
  return 'all';
}

export function getGgApiOrigin(): string {
  const rawBase =
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? 'https://gurukul-backend-tgj8.onrender.com'
      : 'http://localhost:8000');
  return rawBase.replace(/\/api\/?$/, '');
}

export function getDefaultTopGuideSections(
  cat: GGCategoryKey,
  loc: string,
  phone: string,
  introOverride?: string
): GGGuideSection[] {
  const place = loc || 'India';
  const catLabel =
    cat === 'boarding'
      ? 'Boarding Schools'
      : cat === 'day'
        ? 'Day Schools'
        : cat === 'play'
          ? 'Play & Pre-Schools'
          : 'Schools';

  const phoneSentence = phone
    ? ` Need personalised shortlisting help? Call our admissions desk at ${phone}.`
    : '';

  return [
    {
      title: `Best ${catLabel} in ${place} for 2027-28 Session: Verified Fees, Boards & Admissions`,
      paragraphs: [
        introOverride ||
          `Explore verified ${catLabel.toLowerCase()} in ${place} with transparent annual/monthly fee structures, CBSE/ICSE/IB/Cambridge curriculum details, campus facilities, and parent reviews on GurukulGateway.${phoneSentence}`,
      ],
    },
    {
      title: `How to Choose the Right ${catLabel === 'Schools' ? 'School' : catLabel.slice(0, -1)} in ${place}`,
      bullets: [
        {
          label: 'Board & Academics',
          text: 'Compare CBSE, CISCE (ICSE/ISC), IB, and Cambridge IGCSE pathways based on your child’s learning style and university goals.',
        },
        {
          label: 'Fee Transparency',
          text: 'Review tuition, boarding, caution deposit, and annual charges upfront before scheduling a campus visit.',
        },
        {
          label: 'Safety & Pastoral Care',
          text: 'Check student-teacher ratio, hostel warden supervision, medical facilities, and verified parent ratings.',
        },
      ],
    },
    {
      title: '2027-28 Admission Timeline & Documents',
      bullets: [
        {
          label: 'Registration Window',
          text: 'Most residential and top day schools open 2027-28 registrations between August and January.',
        },
        {
          label: 'Required Documents',
          text: 'Birth certificate, previous 2 years academic transcripts, transfer certificate, and passport photographs.',
        },
      ],
    },
  ];
}

export function getDefaultBottomGuideSections(
  cat: GGCategoryKey,
  loc: string,
  phone: string
): GGGuideSection[] {
  const place = loc || 'India';
  const catLabel =
    cat === 'boarding'
      ? 'Boarding Schools'
      : cat === 'day'
        ? 'Day Schools'
        : cat === 'play'
          ? 'Play & Pre-Schools'
          : 'Schools';

  const phoneLine = phone
    ? ` Speak directly with our school counsellors at ${phone} for free shortlisting and campus tour scheduling.`
    : '';

  return [
    {
      title: `Complete Parent Guide to ${catLabel} in ${place} (2027-28)`,
      paragraphs: [
        `Choosing a school in ${place} involves balancing academic rigour, co-curricular exposure, pastoral care, and long-term affordability. GurukulGateway verifies fee slabs, board affiliations, and campus infrastructure so families can compare options side by side.${phoneLine}`,
      ],
    },
    {
      title: 'Understanding Fee Structure & Scholarships',
      bullets: [
        {
          label: 'Tuition & Academic Fee',
          text: 'Covers classroom instruction, labs, library access, and core co-curricular activities.',
        },
        {
          label: 'Residential & Mess Fee',
          text: 'For boarding campuses, includes dormitory accommodation, nutritious meals, laundry, and 24/7 campus care.',
        },
        {
          label: 'Merit & Sibling Waivers',
          text: 'Many institutions offer 10%–50% tuition scholarships for academic, sports, or cultural excellence.',
        },
      ],
    },
    {
      title: 'Campus Visit & Interaction Checklist',
      bullets: [
        {
          label: 'Inspect Classrooms & Hostels',
          text: 'Observe class sizes, hygiene standards, dining hall quality, and sports infrastructure.',
        },
        {
          label: 'Verify Alumni & Board Results',
          text: 'Ask about recent Class 10/12 board averages, university placements, and student counselling support.',
        },
      ],
    },
  ];
}
