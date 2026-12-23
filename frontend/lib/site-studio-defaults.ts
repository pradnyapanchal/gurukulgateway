export interface ThemeConfig {
  preset: string
  primary: string
  accent: string
  heroBg: string
  topbarBg: string
  topbarText: string
  headerBg: string
  headerText: string
  pageBg: string
  cardBg: string
  headingText: string
  bodyText: string
  footerBg: string
  footerText: string
  headingFont: string
  bodyFont: string
  btnRadius: string
}

export const DEFAULT_THEME: ThemeConfig = {
  preset: 'royal-blue',
  primary: '#1a43b8',
  accent: '#f5c542',
  heroBg: '#0d2152',
  topbarBg: '#0a1940',
  topbarText: '#f8fafc',
  headerBg: '#ffffff',
  headerText: '#334155',
  pageBg: '#ffffff',
  cardBg: '#ffffff',
  headingText: '#0f172a',
  bodyText: '#475569',
  footerBg: '#0a1d52',
  footerText: '#ffffff',
  headingFont: 'Plus Jakarta Sans',
  bodyFont: 'Inter',
  btnRadius: '10px',
}

export const THEME_PRESETS: Record<string, { label: string; theme: ThemeConfig }> = {
  'royal-blue': {
    label: 'Royal Blue (Default)',
    theme: { ...DEFAULT_THEME },
  },
  'super-light-purple': {
    label: 'Super Light Purple',
    theme: {
      ...DEFAULT_THEME,
      preset: 'super-light-purple',
      primary: '#7c3aed',
      accent: '#ec4899',
      heroBg: '#3b0764',
      topbarBg: '#2e1065',
      headerBg: '#f5f3ff',
      headerText: '#3b0764',
      pageBg: '#faf5ff',
      cardBg: '#ffffff',
      headingText: '#2e1065',
      bodyText: '#4c1d95',
      footerBg: '#2e1065',
    },
  },
  'royal-navy': {
    label: 'Royal Navy',
    theme: {
      ...DEFAULT_THEME,
      preset: 'royal-navy',
      primary: '#1e3a8a',
      accent: '#f59e0b',
      heroBg: '#0a192f',
      topbarBg: '#061022',
      headerBg: '#0f172a',
      headerText: '#f8fafc',
      pageBg: '#f1f5f9',
      cardBg: '#ffffff',
      headingText: '#0f172a',
      bodyText: '#334155',
      footerBg: '#0a192f',
    },
  },
  'forest-green': {
    label: 'Forest Green',
    theme: {
      ...DEFAULT_THEME,
      preset: 'forest-green',
      primary: '#15803d',
      accent: '#eab308',
      heroBg: '#064e3b',
      topbarBg: '#022c22',
      footerBg: '#064e3b',
    },
  },
  'royal-maroon': {
    label: 'Royal Maroon',
    theme: {
      ...DEFAULT_THEME,
      preset: 'royal-maroon',
      primary: '#9f1239',
      accent: '#fbbf24',
      heroBg: '#4c0519',
      topbarBg: '#3b0712',
      footerBg: '#4c0519',
    },
  },
  'slate-indigo': {
    label: 'Slate Indigo',
    theme: {
      ...DEFAULT_THEME,
      preset: 'slate-indigo',
      primary: '#4338ca',
      accent: '#38bdf8',
      heroBg: '#1e1b4b',
      topbarBg: '#0f172a',
      footerBg: '#1e1b4b',
    },
  },
  'ocean-teal': {
    label: 'Ocean Teal',
    theme: {
      ...DEFAULT_THEME,
      preset: 'ocean-teal',
      primary: '#0f766e',
      accent: '#f59e0b',
      heroBg: '#042f2e',
      topbarBg: '#042f2e',
      footerBg: '#134e4a',
    },
  },
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = (hex || '').replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

function luminance(rgb: [number, number, number]): number {
  const vals = rgb.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  const r = vals[0] ?? 0
  const g = vals[1] ?? 0
  const b = vals[2] ?? 0
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const fg = hexToRgb(fgHex)
  const bg = hexToRgb(bgHex)
  if (!fg || !bg) return 21
  const l1 = luminance(fg)
  const l2 = luminance(bg)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
}

export interface SectionConfig {
  enabled: boolean
  eyebrow?: string
  title: string
  subtitle: string
  bannerUrl?: string
  items?: { title: string; description: string; imageUrl?: string; badge?: string; tags?: string[] }[]
  whyStatsMode?: 'auto' | 'manual'
  whyStats?: { value: string; label: string }[]
}

export const SECTION_META: { id: string; label: string }[] = [
  { id: 'categories', label: 'Categories (Explore School Type)' },
  { id: 'boards', label: 'Boards' },
  { id: 'featured', label: 'Featured Schools' },
  { id: 'recommended', label: 'Recommended Schools' },
  { id: 'why_us', label: 'Why Us' },
  { id: 'budget', label: 'Budget' },
  { id: 'rankings', label: 'Rankings' },
  { id: 'counselling', label: 'Counselling' },
  { id: 'blogs', label: 'Blogs' },
  { id: 'faq', label: 'FAQ' },
]

export const DEFAULT_SECTIONS: Record<string, SectionConfig> = {
  categories: {
    enabled: true,
    title: 'Explore School Type',
    subtitle: 'Pick a type, choose your state, and compare verified institutions.',
    items: [
      { title: 'Boarding School', badge: 'Residential · 24×7 Care', description: 'Hostel life, 24×7 care, residential campuses', tags: ['CBSE · ICSE · IB', 'Hostel & Sports', 'Verified Fees'], imageUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80' },
      { title: 'Day School', badge: 'Nursery – Class 12', description: 'Nursery to Class 12, close to home', tags: ['Close to Home', 'CBSE · ICSE · State', 'Parent Reviews'], imageUrl: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1000&q=80' },
      { title: 'Play School', badge: 'Early Learning', description: 'Playgroup, nursery and KG for early learners', tags: ['Montessori & Playway', 'Safe Campus', 'Age 2–6 yrs'], imageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80' },
    ],
  },
  boards: {
    enabled: true,
    title: 'Explore by Education Board',
    subtitle: 'Compare schools by CBSE, ICSE, IB, IGCSE and State boards.',
    items: [
      { title: 'CBSE', description: 'Central Board of Secondary Education across India.' },
      { title: 'ICSE / ISC', description: 'Strong English, analytical depth & balanced curriculum.' },
      { title: 'IB / Cambridge', description: 'International Baccalaureate & IGCSE global programmes.' },
    ],
  },
  featured: {
    enabled: true,
    title: 'Featured Schools',
    subtitle: 'Handpicked verified campuses with active admissions.',
  },
  recommended: {
    enabled: true,
    title: 'Recommended for You',
    subtitle: 'Popular parent choices based on facilities, reviews & outcomes.',
  },
  why_us: {
    enabled: true,
    title: 'Why Parents Trust Gurukul Gateway',
    subtitle: 'Transparent data, zero spam, and direct school access.',
    items: [
      { title: 'Verified Fee Breakdown', description: 'Clear annual, one-time, and boarding fee structures.' },
      { title: 'Genuine Parent Reviews', description: 'Moderated feedback from verified families.' },
      { title: 'Free Admission Guidance', description: 'Talk directly to experienced school counsellors.' },
    ],
  },
  why_us_videos: {
    enabled: true,
    title: 'Campus tours & student life',
    subtitle: 'Virtual campus walkthroughs and student life videos across Boarding, Day, and Play schools.',
  },
  budget: {
    enabled: true,
    title: 'Search by Annual Budget',
    subtitle: 'Find schools that fit your family budget cleanly.',
    items: [
      { title: 'Under ₹1 Lakh / yr', description: 'Affordable quality day & play schools' },
      { title: '₹1L – ₹3L / yr', description: 'Mid-range CBSE, ICSE & residential options' },
      { title: '₹3L – ₹6L / yr', description: 'Premium boarding & international campuses' },
      { title: 'Above ₹6L / yr', description: 'Heritage & IB global boarding schools' },
    ],
  },
  rankings: {
    enabled: true,
    title: 'Top Ranked Schools',
    subtitle: 'Curated rankings by city, board, and academic excellence.',
  },
  counselling: {
    enabled: true,
    title: 'Talk to a School Counsellor — Free',
    subtitle: 'Share your preferences and get a personalised shortlist within 24 hours.',
  },
  blogs: {
    enabled: true,
    title: 'Admission Guides & Articles',
    subtitle: 'Practical advice on boards, entrance tests, and school visits.',
  },
  faq: {
    enabled: true,
    title: 'Frequently Asked Questions',
    subtitle: 'Quick answers for parents comparing schools.',
  },
}
