export interface ThemeOption {
  id: string
  name: string
  desc: string
  bg: string
  card: string
  accent: string
  accentDark: string
  accentSoft: string
  ink: string
  line: string
  side: string
  side2: string
  tag: string
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'executive-light',
    name: 'Executive Light',
    desc: 'Crisp corporate workspace with high-contrast slate surfaces and royal sapphire accents.',
    bg: '#f4f6fa',
    card: '#ffffff',
    accent: '#2563eb',
    accentDark: '#1d4ed8',
    accentSoft: '#eff6ff',
    ink: '#0f172a',
    line: '#cbd5e1',
    side: '#0f172a',
    side2: '#1e293b',
    tag: 'Default Corporate',
  },
  {
    id: 'cool-sky-slate',
    name: 'Cool Sky Slate',
    desc: 'Airy cool-sky porcelain atmosphere with oceanic cerulean accents and crystal contrast.',
    bg: '#e6eff8',
    card: '#ffffff',
    accent: '#0284c7',
    accentDark: '#0369a1',
    accentSoft: '#e0f2fe',
    ink: '#082f49',
    line: '#bae6fd',
    side: '#0c223d',
    side2: '#143763',
    tag: 'Sky Modern',
  },
  {
    id: 'warm-ivory',
    name: 'Warm Heritage Ivory',
    desc: 'Noticeably warm parchment cream background with amber gold and bronze accents.',
    bg: '#fef7e8',
    card: '#ffffff',
    accent: '#d97706',
    accentDark: '#b45309',
    accentSoft: '#fef3c7',
    ink: '#451a03',
    line: '#fde68a',
    side: '#271708',
    side2: '#3d250d',
    tag: 'Warm Ivory',
  },
  {
    id: 'royal-lavender',
    name: 'Royal Lavender & Lilac',
    desc: 'Delicate soft lavender pearl background with vibrant royal amethyst purple highlights.',
    bg: '#f5eeff',
    card: '#ffffff',
    accent: '#7c3aed',
    accentDark: '#6d28d9',
    accentSoft: '#f3e8ff',
    ink: '#2e1065',
    line: '#e9d5ff',
    side: '#1e0d36',
    side2: '#32155c',
    tag: 'Lavender Bloom',
  },
  {
    id: 'sage-mint',
    name: 'Fresh Sage & Emerald',
    desc: 'Crisp botanical mint atmosphere with deep emerald green typography and accents.',
    bg: '#eaf7ef',
    card: '#ffffff',
    accent: '#059669',
    accentDark: '#047857',
    accentSoft: '#ecfdf5',
    ink: '#022c22',
    line: '#a7f3d0',
    side: '#09261c',
    side2: '#133e2f',
    tag: 'Clean Sage',
  },
  {
    id: 'peach-coral',
    name: 'Peach Coral & Rose',
    desc: 'Lively warm peach-rose porcelain with vibrant coral highlights.',
    bg: '#fff1f2',
    card: '#ffffff',
    accent: '#f43f5e',
    accentDark: '#e11d48',
    accentSoft: '#ffe4e6',
    ink: '#4c0519',
    line: '#fecdd3',
    side: '#2d0711',
    side2: '#4a0e1e',
    tag: 'Peach Coral',
  },
  {
    id: 'tuscan-sandalwood',
    name: 'Tuscan Sandalwood & Earth',
    desc: 'Rich earthy sandalwood and warm terracotta cream with amber-brown accents.',
    bg: '#faf0ea',
    card: '#ffffff',
    accent: '#c2410c',
    accentDark: '#9a3412',
    accentSoft: '#ffedd5',
    ink: '#431407',
    line: '#fed7aa',
    side: '#2b0e06',
    side2: '#46190c',
    tag: 'Tuscan Earth',
  },
  {
    id: 'midnight-navy',
    name: 'Midnight Navy Studio',
    desc: 'Deep midnight navy console workspace with electric sapphire accents.',
    bg: '#080f21',
    card: '#101c38',
    accent: '#38bdf8',
    accentDark: '#0ea5e9',
    accentSoft: '#0f2942',
    ink: '#f8fafc',
    line: '#1e3056',
    side: '#050a16',
    side2: '#0b1429',
    tag: 'Dark Executive',
  },
  {
    id: 'imperial-burgundy',
    name: 'Imperial Burgundy & Velvet',
    desc: 'Rich burgundy crimson velvet background with royal rose highlights.',
    bg: '#fdf2f4',
    card: '#ffffff',
    accent: '#be123c',
    accentDark: '#9f1239',
    accentSoft: '#ffe4e6',
    ink: '#4c0519',
    line: '#fecdd3',
    side: '#2d0612',
    side2: '#4c0b20',
    tag: 'Royal Velvet',
  },
  {
    id: 'sunset-tangerine',
    name: 'Sunset Amber & Tangerine',
    desc: 'Dynamic warm sunset amber parchment with energetic tangerine accents.',
    bg: '#fff7ed',
    card: '#ffffff',
    accent: '#ea580c',
    accentDark: '#c2410c',
    accentSoft: '#ffedd5',
    ink: '#431407',
    line: '#fed7aa',
    side: '#270e06',
    side2: '#431a0e',
    tag: 'Warm Energy',
  },
  {
    id: 'forest-pine',
    name: 'Forest Pine & Sandstone',
    desc: 'Prestigious academic evergreen tone with clean sandstone surfaces.',
    bg: '#f2f7f4',
    card: '#ffffff',
    accent: '#15803d',
    accentDark: '#166534',
    accentSoft: '#dcfce7',
    ink: '#052e16',
    line: '#bbf7d0',
    side: '#072412',
    side2: '#123d21',
    tag: 'Academic Forest',
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frost & Steel',
    desc: 'Cool Scandinavian frost white atmosphere with arctic blue accents.',
    bg: '#f0f4f8',
    card: '#ffffff',
    accent: '#0369a1',
    accentDark: '#075985',
    accentSoft: '#e0f2fe',
    ink: '#0f172a',
    line: '#cbd5e1',
    side: '#0f172a',
    side2: '#1e293b',
    tag: 'Nordic Clean',
  },
  {
    id: 'luxury-champagne',
    name: 'Luxury Champagne & Gold',
    desc: 'High-end champagne silk surface with warm polished gold accents.',
    bg: '#fbf8f3',
    card: '#ffffff',
    accent: '#b45309',
    accentDark: '#92400e',
    accentSoft: '#fef3c7',
    ink: '#291b0f',
    line: '#e7dfd5',
    side: '#23180f',
    side2: '#38281b',
    tag: 'Luxury Gold',
  },
  {
    id: 'cyber-neon',
    name: 'Cyberpunk Charcoal & Cyan',
    desc: 'High-tech dark charcoal onyx surface with vivid electric cyan highlights.',
    bg: '#18181b',
    card: '#27272a',
    accent: '#06b6d4',
    accentDark: '#0891b2',
    accentSoft: '#164e63',
    ink: '#f4f4f5',
    line: '#3f3f46',
    side: '#09090b',
    side2: '#18181b',
    tag: 'Dark Cyber',
  },
  {
    id: 'royal-plum',
    name: 'Royal Plum & Amethyst Night',
    desc: 'Deep imperial plum dark abyss with electric lilac neon highlights.',
    bg: '#1a0f2e',
    card: '#251545',
    accent: '#c084fc',
    accentDark: '#a855f7',
    accentSoft: '#3b1c6e',
    ink: '#faf5ff',
    line: '#3b206b',
    side: '#0f071d',
    side2: '#1d0f36',
    tag: 'Imperial Dark',
  },
  {
    id: 'oxford-blue',
    name: 'Oxford Blue & University Gold',
    desc: 'Prestigious classical Oxford blue with university amber gold accents.',
    bg: '#f4f7fb',
    card: '#ffffff',
    accent: '#1e3a8a',
    accentDark: '#172554',
    accentSoft: '#dbeafe',
    ink: '#0f172a',
    line: '#bfdbfe',
    side: '#0b1636',
    side2: '#172554',
    tag: 'Oxford Heritage',
  },
  {
    id: 'espresso-caramel',
    name: 'Roasted Espresso & Caramel',
    desc: 'Warm comforting roasted coffee cream with rich caramel bronze highlights.',
    bg: '#fbf5ef',
    card: '#ffffff',
    accent: '#854d0e',
    accentDark: '#713f12',
    accentSoft: '#fef9c3',
    ink: '#382314',
    line: '#f3e8dc',
    side: '#26150b',
    side2: '#3d2414',
    tag: 'Espresso Warmth',
  },
  {
    id: 'rose-quartz',
    name: 'Rose Quartz & Blush',
    desc: 'Delicate rose quartz porcelain with magenta rose accents.',
    bg: '#fff5f7',
    card: '#ffffff',
    accent: '#e11d48',
    accentDark: '#be123c',
    accentSoft: '#ffe4e6',
    ink: '#3f0c1c',
    line: '#fecdd3',
    side: '#2d0612',
    side2: '#4a0e22',
    tag: 'Rose Porcelain',
  },
  {
    id: 'minimal-zinc',
    name: 'Minimalist Zinc & Indigo',
    desc: 'Pure modern monochromatic zinc background with vivid electric indigo highlights.',
    bg: '#fafafa',
    card: '#ffffff',
    accent: '#4f46e5',
    accentDark: '#4338ca',
    accentSoft: '#e0e7ff',
    ink: '#18181b',
    line: '#e4e4e7',
    side: '#18181b',
    side2: '#27272a',
    tag: 'Modern Minimal',
  },
  {
    id: 'emerald-twilight',
    name: 'Emerald Twilight Night',
    desc: 'Deep pine dark night workspace with vibrant glowing mint green highlights.',
    bg: '#061a14',
    card: '#0d2820',
    accent: '#34d399',
    accentDark: '#10b981',
    accentSoft: '#064e3b',
    ink: '#ecfdf5',
    line: '#134e3f',
    side: '#030f0c',
    side2: '#081f18',
    tag: 'Emerald Dark',
  },
]

export function getThemeById(id: string): ThemeOption {
  // Aliases for backwards compatibility with earlier IDs
  const aliasMap: Record<string, string> = {
    'slate-charcoal': 'cool-sky-slate',
    'slate-obsidian': 'cool-sky-slate',
    'warm-indigo': 'warm-ivory',
    'royal-navy': 'warm-ivory',
    'plum-amethyst': 'royal-lavender',
    'forest-slate': 'sage-mint',
    'emerald-twilight': 'sage-mint',
    'navy-coral': 'peach-coral',
    'executive-navy': 'peach-coral',
    'tuscan-brown': 'tuscan-sandalwood',
    'executive-dark': 'midnight-navy',
  }
  const resolved = aliasMap[id] || id
  return THEME_OPTIONS.find((t) => t.id === resolved) ?? THEME_OPTIONS[0]!
}

export function applyThemeToDom(
  theme: ThemeOption,
  overrides?: {
    bg?: string | undefined
    card?: string | undefined
    ink?: string | undefined
    line?: string | undefined
    primary?: string | undefined
  }
) {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  root.style.setProperty('--ad-bg', overrides?.bg || theme.bg)
  root.style.setProperty('--ad-card', overrides?.card || theme.card)
  root.style.setProperty('--ad-ink', overrides?.ink || theme.ink)
  root.style.setProperty('--ad-line', overrides?.line || theme.line)
  root.style.setProperty('--ad-primary', overrides?.primary || theme.accent)
  root.style.setProperty('--ad-primary-dark', overrides?.primary || theme.accentDark)
  root.style.setProperty('--ad-primary-soft', theme.accentSoft)
  root.style.setProperty('--ad-side', theme.side)
  root.style.setProperty('--ad-side-2', theme.side2)

  root.setAttribute('data-admin-theme', theme.id)
  document.querySelectorAll('[data-admin-theme]').forEach((el) => el.setAttribute('data-admin-theme', theme.id))
}
