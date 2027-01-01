import { resolveClientApiUrl } from './api-origin';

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

export interface GGPageGuideOverride {
  path: string;
  label?: string;
  contact_phone?: string;
  show_contact?: boolean;
  category_label?: string;
  session?: string;
  top_sections?: GGGuideSection[];
  bottom_sections?: GGGuideSection[];
}

export interface ListingGuideConfig {
  contact_phone: string;
  show_contact: boolean;
  session?: string;
  alignment: 'left' | 'center' | 'justify';
  spacing: 'compact' | 'normal' | 'relaxed';
  pointer_style: 'disc' | 'check' | 'none';
  card_theme: 'light' | 'navy';
  categories: Record<string, GGCategoryGuideConfig>;
  page_overrides?: Record<string, GGPageGuideOverride>;
}

export type GGCategoryKey = 'boarding' | 'day' | 'play' | 'all';

export interface GuideTemplateVars {
  category: string;
  city: string;
  state: string;
  location: string;
  phone: string;
  session: string;
}

export function resolveGGCategory(type?: string | null): GGCategoryKey {
  const t = (type || '').toLowerCase();
  if (t.includes('day')) return 'day';
  if (t.includes('play') || t.includes('pre')) return 'play';
  if (t.includes('boarding') || t.includes('residential')) return 'boarding';
  return 'all';
}

const _guideConfigInFlight = new Map<boolean, Promise<ListingGuideConfig | null>>();
const _contactInFlight = new Map<string, Promise<unknown>>();

export function invalidateListingGuideCache(): void {
  _guideConfigInFlight.clear();
  _contactInFlight.clear();
}

export async function fetchListingGuideConfig(bust = false): Promise<ListingGuideConfig | null> {
  if (typeof window === 'undefined') return null;
  if (bust) _guideConfigInFlight.delete(false);
  const existing = !bust ? _guideConfigInFlight.get(false) : undefined;
  if (existing) return existing;
  const url = `${getGgApiOrigin()}/api/listing-guide-config${bust ? `?_t=${Date.now()}` : ''}`;
  const job = fetch(url, bust ? { cache: 'no-store' } : undefined)
    .then((r) => (r.ok ? r.json() : null))
    .then((raw) => {
      const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw;
      return d && typeof d === 'object' ? (d as ListingGuideConfig) : null;
    })
    .catch(() => null);
  if (!bust) _guideConfigInFlight.set(false, job);
  return job;
}

export async function fetchCategoryContactCached<T>(
  category: string,
  state: string,
  city: string,
  placement: string,
  bust = false,
): Promise<T | null> {
  if (typeof window === 'undefined') return null;
  const key = `${category}|${state}|${city}|${placement}`;
  if (bust) _contactInFlight.delete(key);
  const existing = !bust ? _contactInFlight.get(key) : undefined;
  if (existing) return existing as Promise<T | null>;
  const qs = new URLSearchParams({ category, state, city, placement });
  if (bust) qs.set('_t', String(Date.now()));
  const job = fetch(`${getGgApiOrigin()}/api/contact?${qs.toString()}`, bust ? { cache: 'no-store' } : undefined)
    .then((r) => (r.ok ? r.json() : null))
    .then((raw) => {
      const d = raw?.data && typeof raw.data === 'object' ? raw.data : raw;
      return d && typeof d === 'object' ? (d as T) : null;
    })
    .catch(() => null);
  if (!bust) _contactInFlight.set(key, job);
  return job;
}

export function getGgApiOrigin(): string {
  const apiUrl = resolveClientApiUrl();
  if (apiUrl === '/api') return '';
  return apiUrl.replace(/\/api\/?$/, '');
}

export function categoryLabelForKey(cat: GGCategoryKey): string {
  if (cat === 'boarding') return 'Boarding Schools';
  if (cat === 'day') return 'Day Schools';
  if (cat === 'play') return 'Play Schools';
  return 'Schools';
}

export function formatGuideText(raw: string, vars: GuideTemplateVars): string {
  if (!raw) return '';
  const safePhone = vars.phone || '';
  return raw
    .replace(/\{category\}/gi, vars.category)
    .replace(/\{city\}/gi, vars.city)
    .replace(/\{location\}/gi, vars.location)
    .replace(/\{state\}/gi, vars.state)
    .replace(/\{session\}/gi, vars.session)
    .replace(/\{phone\}|\{contact_number\}/gi, safePhone);
}

export function applyGuideSectionVars(
  sections: GGGuideSection[],
  vars: GuideTemplateVars,
): GGGuideSection[] {
  return (sections || []).map((sec) => ({
    title: formatGuideText(sec.title || '', vars),
    ...(sec.intro ? { intro: formatGuideText(sec.intro, vars) } : {}),
    ...(Array.isArray(sec.paragraphs)
      ? { paragraphs: sec.paragraphs.map((p) => formatGuideText(p, vars)).filter(Boolean) }
      : {}),
    ...(Array.isArray(sec.bullets)
      ? {
          bullets: sec.bullets.map((b) => ({
            ...(b.label ? { label: formatGuideText(b.label, vars) } : {}),
            text: formatGuideText(b.text || '', vars),
          })),
        }
      : {}),
  }));
}

export function normalizeOverridePath(rawPath?: string | null): string {
  if (!rawPath) return '';
  const cleaned = rawPath.trim().split('?')[0]!.replace(/\/+$/, '');
  return cleaned ? (cleaned.startsWith('/') ? cleaned.toLowerCase() : `/${cleaned.toLowerCase()}`) : '';
}

export function resolveEffectiveGuideConfig(
  cfg: ListingGuideConfig | null,
  cat: GGCategoryKey,
  pathname?: string | null,
  defaultCity?: string,
  defaultState?: string,
) {
  const normPath = normalizeOverridePath(pathname);
  const pageOverride =
    normPath && cfg?.page_overrides
      ? cfg.page_overrides[normPath] || cfg.page_overrides[normPath.replace(/^\//, '')]
      : undefined;
  const catCfg = cfg?.categories?.[cat] || cfg?.categories?.all;
  const showPhone = pageOverride?.show_contact !== undefined
    ? pageOverride.show_contact
    : cfg
      ? cfg.show_contact !== false && catCfg?.show_contact !== false
      : true;
  const rawPhone =
    pageOverride?.contact_phone?.trim() ||
    catCfg?.contact_phone?.trim() ||
    cfg?.contact_phone?.trim() ||
    '';
  const phone = showPhone ? rawPhone : '';
  const vars: GuideTemplateVars = {
    category: pageOverride?.category_label?.trim() || categoryLabelForKey(cat),
    city: (defaultCity || defaultState || 'India').trim() || 'India',
    state: (defaultState || defaultCity || 'India').trim() || 'India',
    location:
      defaultCity && defaultState && defaultCity.toLowerCase() !== defaultState.toLowerCase()
        ? `${defaultCity}, ${defaultState}`
        : defaultCity || defaultState || 'India',
    phone,
    session: pageOverride?.session?.trim() || cfg?.session?.trim() || '2026-27',
  };
  return {
    vars,
    showPhone,
    phone,
    pageOverride,
    catCfg,
  };
}

export function getDefaultTopGuideSections(
  cat: GGCategoryKey,
  loc: string,
  phone: string,
  introOverride?: string,
  state?: string,
  session = '2026-27',
): GGGuideSection[] {
  const place = loc || state || 'India';
  const region = state || place;
  const catLabel = categoryLabelForKey(cat);
  const isPlay = cat === 'play';
  const isDay = cat === 'day';

  const phoneSentence = phone
    ? ` For direct shortlisting & verified admission support in ${place}, connect with our counsellors at ${phone}.`
    : '';

  return [
    {
      title: `${catLabel} in ${place} for ${session} Session — A Real, Unfiltered Guide for Parents Who Are Actually Thinking About It`,
      intro: 'Let’s not pretend this is easy.',
      paragraphs: [
        introOverride ||
          `You don’t casually search for ${catLabel} in ${place} for ${session} Session.${phoneSentence}`,
        `You reach this point after conversations that stretch late into the night. After noticing your child needs structure, discipline, confidence, or the right peer group. Sometimes it’s about academics. Sometimes it’s about the overall environment. Sometimes… it’s both.`,
        `And somewhere in between scrolling through lists of the Top ${catLabel} in ${place}${region !== place ? ` (${region})` : ''} and comparing fee charts, one question keeps returning: “Will this truly be good for my child?” Let’s walk through this properly. No marketing tone. No glossy exaggeration. Just clarity.`,
      ],
    },
    {
      title: `Why Families Are Seriously Considering ${catLabel} in ${place} for ${session} Session`,
      paragraphs: [
        `Let’s be honest — families don’t randomly decide to explore ${catLabel} in ${place} for ${session} Session. This usually comes after months of careful thinking about academic focus, daily routine, and all-round development.`,
        `The faith families place in verified campuses across ${place}${region !== place ? ` and ${region}` : ''} wasn’t built by flashy campaigns — it was built by steady results, strong mentorship, and students carrying confidence and character well beyond school.`,
        `When parents review ${catLabel} in ${place} for ${session} Session, their expectations narrow down to honest questions: Will learning remain consistent? Will my child grow emotionally stronger? Inside structured campuses, growth happens step by step through daily rhythm, guided study, and supportive faculty.`,
      ],
    },
    {
      title: `What Actually Makes the Top ${catLabel} in ${place} Different?`,
      paragraphs: [
        `If you visit ten school websites in one day, they all start sounding identical — “Excellence,” “Holistic growth,” “Future leaders.” When you spend time observing the Top ${catLabel} in ${place}, the difference shows up in daily routine rather than slogans.`,
      ],
      bullets: isPlay
        ? [
            {
              label: 'Trained Early-Years Educators',
              text: 'Dedicated facilitators stay closely engaged throughout activity blocks, playway learning, and emotional development.',
            },
            {
              label: 'Safe, Hygenic & Child-First Spaces',
              text: 'Verified CCTV coverage, soft-edge furniture, age-appropriate toys, and structured sensory stations.',
            },
            {
              label: 'Clear Daily Rhythm',
              text: 'Balanced circle time, motor-skill games, storytelling, and joyful social interaction build natural readiness.',
            },
          ]
        : [
            {
              label: 'Present Faculty & Mentorship',
              text: isDay
                ? 'Strong teacher involvement both inside classrooms and during co-curricular hours creates accountability.'
                : 'Many faculty members live on campus, mentoring students beyond regular class bells.',
            },
            {
              label: 'Supervised Study & Academic Rhythm',
              text: 'Consistent study periods, timely doubt clearing, and measurable assessments replace last-minute exam cramming.',
            },
            {
              label: 'Structured Sports & Discipline',
              text: 'Proper coaching drills, house competitions, and transparent expectations help students build real self-management.',
            },
          ],
    },
    {
      title: `Understanding Academic Options Inside ${catLabel} in ${place} for ${session} Session`,
      paragraphs: [
        `Before shortlisting campus facilities, choosing the right educational framework matters deeply. Inside ${catLabel} in ${place} for ${session} Session, the board or learning model shapes how your child approaches concepts and exams.`,
        `• CBSE ${catLabel} in ${place}: Structured, nationally aligned curriculum ideal for students targeting national competitive pathways.`,
        `• ICSE / CISCE & IB / Cambridge Programmes: Depth-oriented analytical writing, inquiry projects, and global university readiness — several Best ${catLabel} in ${place} let students align their stream with natural learning style rather than rigid templates.`,
      ],
    },
  ];
}

export function getDefaultBottomGuideSections(
  cat: GGCategoryKey,
  loc: string,
  phone: string,
  state?: string,
  session = '2026-27',
): GGGuideSection[] {
  const place = loc || state || 'India';
  const region = state || place;
  const catLabel = categoryLabelForKey(cat);
  const helplineText = phone
    ? `Call Verified Admissions Desk: ${phone}`
    : 'Connect via Free Counselling';

  return [
    {
      title: `${catLabel} in ${place} for ${session} Session : Fees, Admission, Reviews & Contact No (${helplineText})`,
      intro: 'Safety & Everyday Care Comes First.',
      paragraphs: [
        `Academics matter, but parents rightly check day-to-day safety, supervision, and emotional comfort first. Inside well-managed ${catLabel} in ${place}${region !== place ? `, ${region}` : ''}, routines run like well-organized communities with clear timings, house/grade coordinators, medical tie-ups, and verified parent reviews.${phone ? ` Admissions Helpline: ${phone}.` : ''}`,
      ],
      bullets: [
        { label: 'Morning Routine & Assemblies', text: 'Calm, punctual start that prepares students mentally for learning.' },
        { label: 'Core Academics & Labs', text: 'Interactive classrooms, science & robotics labs, and steady teacher feedback.' },
        { label: 'Afternoon Sports & Prep', text: 'Physical athletics, clubs, and supervised evening/afternoon revision hours.' },
      ],
    },
    {
      title: `${catLabel} Fees in ${place}: The Part No One Skips`,
      paragraphs: [
        `When reviewing ${catLabel} in ${place} for ${session} Session, transparent fee planning prevents unexpected surprises. Pricing varies by board (CBSE vs. IB/IGCSE), residential/daycare inclusions, campus scale, and sports infrastructure.`,
      ],
      bullets: [
        { label: 'Fee Inclusions Check', text: 'Always confirm whether caution deposit, examination registration, uniforms, meals, medical care, or transport/laundry are bundled or billed separately.' },
        { label: 'Value Over Tagline', text: 'The goal is never simply the costliest or cheapest fee slab — it is clear visibility into what supports your child’s growth.' },
      ],
    },
    {
      title: `Admissions for ${catLabel} in ${place} for ${session} Session: Why Timing Matters More Than You Think`,
      paragraphs: [
        `Admissions windows for ${catLabel} in ${place} typically open between August and January, and popular transition grades fill early. The typical path includes online registration, readiness assessment or parent-student interaction, document verification, and seat confirmation.`,
        `Starting early keeps campus and curriculum options open instead of rushing into limited leftovers.${phone ? ` Need seat availability updates for ${place}? Call ${phone}.` : ''}`,
      ],
    },
    {
      title: `The Real Benefits of the Best ${catLabel} in ${place}`,
      bullets: [
        { label: 'Time Management & Independence', text: 'Students learn to organize study schedules, co-curricular commitments, and personal responsibility.' },
        { label: 'Emotional & Social Maturity', text: 'Debates, sports leagues, cultural clubs, and teamwork nurture confident communication.' },
      ],
    },
    {
      title: `Co-Educational or Single-Gender? Choosing Within Top ${catLabel} in ${place}`,
      paragraphs: [
        `${catLabel} in ${place} for ${session} Session include Co-ed campuses as well as dedicated Boys’ and Girls’ institutions. Neither choice is universally right — pick the learning environment where your child stays confident, curious, and supported.`,
      ],
    },
    {
      title: `Campus Visits & Common Mistakes to Avoid in ${place}`,
      bullets: [
        { label: 'Visit on a Regular Working Day', text: 'Observe how faculty speak with students, inspect classrooms/dorms/play areas cleanly, and notice real student energy.' },
        { label: 'Mistakes to Skip', text: 'Avoid chasing hype alone, delaying transition-grade forms, ignoring daily culture, or comparing fees without checking inclusions.' },
      ],
    },
    {
      title: `Emotional Readiness & Final Thoughts on ${catLabel} in ${place} for ${session} Session`,
      paragraphs: [
        `Choosing among the Best ${catLabel} in ${place} affects the whole family. Talk openly with your child, visit shortlisted campuses together, verify official fee schedules and parent reviews on GurukulGateway, and verify documents calmly.`,
        `No brochure guarantees outcomes — the right environment builds lasting habits, and habits build futures.${phone ? ` Speak with our counsellors at ${phone} whenever you’re ready.` : ''}`,
      ],
    },
  ];
}
